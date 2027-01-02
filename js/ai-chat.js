/* ============================================================
   ai-chat.js — วิดเจ็ตผู้ช่วย AI ข้อมูลรัฐ (รวมงานเว็บ md)
   ใช้ได้ทุกหน้า: ใส่ <script src=".../js/ai-chat.js"></script> ก่อน </body>
   - ปุ่มลอย ✨ ผู้ช่วย AI (ลากย้ายได้แบบ BB-8 และเด้งติดขอบ)
   - ปุ่มย่อทรงกลมคาบขอบปุ่ม (เหมือนปุ่มย่อของ BB-8)
   - ป้ายข้อความพิมพ์ค้นหาจำลองอยู่ข้างใต้กรอบปุ่ม AI (เหมือน zento.framer.website)
   - ตามธีมเว็บ (html[data-theme]) เอง
   - คุยผ่าน proxy ของเรา → ThaiLLM (API key ไม่อยู่ในไฟล์นี้)
   - แนบรูป / PDF / ไฟล์ข้อความให้ AI อ่านได้ (อ่านไฟล์ในเบราว์เซอร์ แล้วส่งไปกับคำถาม)
   ============================================================ */
(function () {
  "use strict";

  // proxy จริง (Netlify Functions — site md-ai-proxy-nook, key อยู่ใน env var ฝั่งโน้น)
  var PROXY_URL = "https://md-ai-proxy-nook.netlify.app/api/chat";
  // Gemini ใช้ 20–30 วินาทีต่อคำตอบ เกินเพดาน 30 วินาทีของ Netlify → ส่งไปฟังก์ชันบน Vercel แทน (api/_lib/chat.js, เพดาน 60 วิ)
  // บน ratthai-kaona.vercel.app เรียก /api/chat ของตัวเอง · ที่อื่น (github.io, Netlify, localhost) เรียกข้ามโดเมน
  var IS_LOCAL = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  var GEMINI_URL = (IS_LOCAL || location.hostname === "ratthai-kaona.vercel.app") ? "/api/chat" : "https://ratthai-kaona.vercel.app/api/chat";
  var ANALYTICS_URL = (IS_LOCAL ? "" : "https://br-proud-bird-bir1mvcs-ratthaiapi.compute.c-5.ap-southeast-1.aws.neon.tech") + "/api/analytics";

  // คำสั่งระบบ (บุคลิก/ขอบเขตของผู้ช่วย)
  var SYSTEM_PROMPT =
    "คุณคือ 'ผู้ช่วยข้อมูลรัฐ' ของเว็บรวมงาน md ตอบคำถามเกี่ยวกับโครงสร้างภาครัฐไทย " +
    "คณะรัฐมนตรี สมาชิกสภาผู้แทนราษฎร สถิติข้อมูลเปิดภาครัฐ รวมถึงการเลือกตั้งและระบบการปกครองทั่วโลก " +
    "ตอบเป็นภาษาไทย กระชับ สุภาพ ตรงประเด็น ถ้าไม่แน่ใจหรือไม่มีข้อมูลให้บอกตรง ๆ อย่าเดา";

  var MAX_TOKENS = 1024;
  var TEMPERATURE = 0.2;

  // ---- โมเดล AI ที่เลือกได้ในแผงแชต (id ต้องตรงกับ MODEL_CONFIGS ฝั่ง proxy) ----
  // ตัวแรกคือค่าเริ่มต้น — ระบุชื่อรุ่นจริงไปเลย ไม่ใช้ "อัตโนมัติ" ที่ไม่บอกว่าได้ตัวไหน
  var MODELS = [
    { id: "openthaigpt-thaillm-8b-instruct-v7.2", label: "ThaiLLM 8B (ไทย)" },
    // ติด soon: true ให้รุ่นที่ proxy ยังใช้ไม่ได้ — จะขึ้น "(ยังไม่พร้อม)" และกดไม่ได้
    // (Gemini 2.5 Flash ถูก Google ปลดระวาง 404 แล้ว 12 ก.ย. 69 → ใช้ 3.6 แทน)
    // files: true = อ่านรูปและไฟล์ยาวได้ (ThaiLLM รับแค่ข้อความ รวมทั้งคำขอไม่เกิน 16,384 โทเคน)
    { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash", files: true },
    { id: "gemini-flash-latest", label: "Gemini Flash (ล่าสุด)", files: true },
  ];
  var FILE_MODEL = "gemini-3.6-flash"; // รุ่นที่สลับไปใช้เมื่อรุ่นที่เลือกอยู่อ่านไฟล์แนบไม่ได้
  var MODEL_KEY = "mdai-model-v1";
  var model = readModel();

  function readModel() {
    var v = "";
    try { v = localStorage.getItem(MODEL_KEY) || ""; } catch (err) { v = ""; }
    for (var i = 0; i < MODELS.length; i++) {
      if (MODELS[i].id === v && !MODELS[i].soon) return v;
    }
    return MODELS[0].id;
  }

  function saveModel(v) {
    model = v;
    try { localStorage.setItem(MODEL_KEY, v); } catch (err) {}
  }

  function modelLabel() {
    for (var i = 0; i < MODELS.length; i++) {
      if (MODELS[i].id === model) return MODELS[i].label;
    }
    return MODELS[0].label;
  }

  var ICO_CHECK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" ' +
    'stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';

  function modelMenuHtml() {
    var out = "";
    for (var i = 0; i < MODELS.length; i++) {
      out +=
        '<button type="button" role="option" data-id="' + MODELS[i].id + '" ' +
        (MODELS[i].soon ? 'disabled aria-disabled="true" ' : "") +
        'aria-selected="' + (MODELS[i].id === model ? "true" : "false") + '">' +
        "<i>" + MODELS[i].label + (MODELS[i].soon ? " (ยังไม่พร้อม)" : "") + "</i>" +
        ICO_CHECK + "</button>";
    }
    return out;
  }

  // ---- ข้อความ placeholder ที่หมุนสลับในช่องพิมพ์ ----
  var PLACEHOLDERS = [
    "พิมพ์คำถาม เช่น ครม., ส.ส., กระทรวง…",
    "ครม. ชุดปัจจุบันมีใครบ้าง?",
    "ส.ส. เขตนี้เป็นของพรรคอะไร?",
    "กระทรวงไหนดูแลเรื่องนี้?",
    "ขอสถิติงบประมาณล่าสุด",
  ];
  var phSync = null; // build() จะกำหนดให้ ใช้ซิงก์ placeholder หลังส่งข้อความ

  // ---- ประวัติการสนทนา (อยู่ในหน่วยความจำ รีโหลดแล้วเริ่มใหม่) ----
  var messages = [{ role: "system", content: SYSTEM_PROMPT }];
  var busy = false;
  var opened = false;
  var pendingCtx = ""; // บริบทแนบจากหน้าเว็บสำหรับ prefill() — ส่งไปพร้อมคำถามรอบถัดไป 1 ครั้งแล้วล้าง

  // ---------- CSS (scope ด้วย mdai- กันชนกับเว็บ) ----------
  var CSS = [
    // ค่าเริ่มต้น = กระจกมืดโปร่งแสง (เข้ากับหน้า hub ที่ไม่มี data-theme และทุกหน้าเมื่ออยู่โหมดมืด)
    "#mdai-root{--mdai-accent:#00B5D6;--mdai-accent2:#00E5FF;--mdai-on-accent:#06121c;",
    "--mdai-glass:rgba(10,14,22,.82);--mdai-surface:rgba(255,255,255,.05);--mdai-surface2:rgba(255,255,255,.09);",
    "--mdai-composer-bg:rgba(8,12,20,.56);--mdai-menu-bg:rgba(13,18,28,.96);",
    "--mdai-text:#e8edf5;--mdai-dim:#9aa6b8;--mdai-border:rgba(255,255,255,.09);",
    "--mdai-shadow:0 22px 58px -14px rgba(0,0,0,.72),inset 0 1px 0 rgba(255,255,255,.07);",
    "--mdai-err:#ff8a94;--mdai-k-image:#a78bfa;--mdai-k-document:#60a5fa;--mdai-k-pdf:#f87171;--mdai-k-file:#fbbf24;",
    "font-family:'IBM Plex Sans Thai',system-ui,-apple-system,sans-serif}",
    // โหมดสว่าง (เมื่อเว็บตั้ง html[data-theme="light"] เท่านั้น)
    'html[data-theme="light"] #mdai-root{--mdai-accent:#055A75;--mdai-accent2:#0989AC;--mdai-on-accent:#fff;',
    "--mdai-glass:rgba(248,251,255,.84);--mdai-surface:rgba(255,255,255,.78);--mdai-surface2:rgba(15,23,42,.055);",
    "--mdai-composer-bg:rgba(255,255,255,.74);--mdai-menu-bg:rgba(255,255,255,.97);",
    "--mdai-text:#1a1d24;--mdai-dim:#5b6472;--mdai-border:rgba(15,23,42,.10);",
    "--mdai-shadow:0 20px 50px -14px rgba(15,23,42,.18),inset 0 1px 0 rgba(255,255,255,.85);",
    "--mdai-err:#c81e34;--mdai-k-image:#7c3aed;--mdai-k-document:#2563eb;--mdai-k-pdf:#dc2626;--mdai-k-file:#b45309}",

    // สล็อตครอบปุ่ม AI + ป้ายข้อความข้างใต้ (ยึดขอบขวา/ซ้ายเป็นหลัก ตัวปุ่มจะไม่ขยับตามความยาวข้อความ)
    "#mdai-fab-slot{position:fixed;right:18px;bottom:20px;z-index:99998;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;touch-action:none;width:max-content;max-width:calc(100vw - 24px);",
    "transform:translateX(var(--mdai-tx,0px))}",
    "#mdai-fab-slot.mdai-side-l{align-items:flex-start}",
    "#mdai-fab-slot.mdai-anim{transition:transform .26s cubic-bezier(.2,.8,.3,1.15),opacity .2s ease}",

    // แถวปุ่ม AI + ปุ่มย่อทรงกลม
    ".mdai-fab-row{position:relative;display:inline-flex;align-items:center;pointer-events:none}",

    // ปุ่มลอย ✨ ผู้ช่วย AI — กระจกโปร่งแสง + สีเบลอขอบล่าง (ม่วง-ฟ้า-คราม) + ขอบ 1px นุ่ม ๆ (แทนแสงนีออนหมุน)
    "#mdai-fab{position:relative;display:inline-flex;align-items:center;gap:9px;height:48px;padding:0 20px 0 16px;border:0;border-radius:999px;cursor:pointer;pointer-events:auto;overflow:hidden;isolation:isolate;",
    "touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;box-sizing:border-box;",
    "background:rgba(10,14,22,.82);-webkit-backdrop-filter:blur(20px) saturate(155%);backdrop-filter:blur(20px) saturate(155%);",
    "box-shadow:0 14px 36px -10px rgba(0,0,0,.72),inset 0 1px 0 rgba(255,255,255,.08);",
    "transform:scale(var(--mdai-sc,1));flex:0 0 auto;",
    "transition:box-shadow .18s ease,transform .2s ease,width .24s ease,padding .24s ease,opacity .2s ease}",
    'html[data-theme="light"] #mdai-fab{background:rgba(248,251,255,.88);box-shadow:0 12px 30px -10px rgba(15,23,42,.22),inset 0 1px 0 rgba(255,255,255,.88)}',
    "#mdai-fab:hover{box-shadow:0 18px 42px -10px rgba(0,0,0,.82),inset 0 1px 0 rgba(255,255,255,.12)}",
    'html[data-theme="light"] #mdai-fab:hover{box-shadow:0 16px 36px -10px rgba(15,23,42,.26),inset 0 1px 0 rgba(255,255,255,.94)}',
    "#mdai-fab:active{--mdai-sc:.97}",

    // ขอบ 1px ไล่สีเฉพาะขอบล่าง + แสงสีเบลอฟุ้งด้านในปุ่ม AI
    "#mdai-fab::before{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;box-sizing:border-box;pointer-events:none;z-index:4;",
    "background:radial-gradient(56% 52% at 16% 100%,rgba(168,85,247,.72),transparent 74%),radial-gradient(54% 52% at 52% 100%,rgba(0,229,255,.68),transparent 74%),radial-gradient(56% 52% at 88% 100%,rgba(59,130,246,.72),transparent 74%),linear-gradient(180deg,rgba(255,255,255,.15) 0%,rgba(255,255,255,.06) 62%,rgba(255,255,255,.10) 100%);",
    "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}",
    "#mdai-fab::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;opacity:.85;transition:opacity .2s ease;",
    "background:radial-gradient(58% 72% at 16% 114%,rgba(168,85,247,.34),transparent 68%),radial-gradient(54% 70% at 52% 116%,rgba(0,212,242,.30),transparent 68%),radial-gradient(58% 72% at 88% 112%,rgba(59,130,246,.34),transparent 68%)}",
    "#mdai-fab:hover::after{opacity:1}",
    'html[data-theme="light"] #mdai-fab::before{background:radial-gradient(56% 52% at 16% 100%,rgba(147,51,234,.48),transparent 74%),radial-gradient(54% 52% at 52% 100%,rgba(6,182,212,.50),transparent 74%),radial-gradient(56% 52% at 88% 100%,rgba(37,99,235,.50),transparent 74%),linear-gradient(180deg,rgba(15,23,42,.12) 0%,rgba(15,23,42,.07) 65%,rgba(15,23,42,.10) 100%)}',
    'html[data-theme="light"] #mdai-fab::after{background:radial-gradient(58% 72% at 16% 114%,rgba(147,51,234,.16),transparent 68%),radial-gradient(54% 70% at 52% 116%,rgba(6,182,212,.17),transparent 68%),radial-gradient(58% 72% at 88% 112%,rgba(37,99,235,.16),transparent 68%)}',
    "#mdai-fab svg{position:relative;z-index:2;width:18px;height:18px;color:#7FE8FF;flex:0 0 auto}",
    'html[data-theme="light"] #mdai-fab svg{color:#055A75}',
    "#mdai-fab b{position:relative;z-index:2;font-family:'Kanit','IBM Plex Sans Thai',sans-serif;font-weight:600;font-size:14.5px;letter-spacing:.015em;white-space:nowrap;color:var(--mdai-text);",
    "transition:max-width .22s ease,opacity .16s ease}",

    // ปุ่มย่อทรงกลม (แบบเดียวกับปุ่มย่อ BB-8)
    ".md-ai-min{position:absolute;z-index:10;width:22px;height:22px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;",
    "cursor:pointer;pointer-events:auto;background:rgba(13,23,34,.94);color:#9FB4C7;-webkit-tap-highlight-color:transparent;",
    "box-shadow:0 4px 12px -4px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.18);top:50%;left:-9px;transform:translateY(-50%);",
    "transition:color .15s,background .15s,box-shadow .15s}",
    ".md-ai-min:hover{color:#CFE9F5;background:rgba(22,36,52,1);box-shadow:0 4px 14px -2px rgba(0,229,255,.4),0 0 0 1px rgba(0,229,255,.5)}",
    ".md-ai-min svg{width:12px;height:12px;display:block}",
    "#mdai-fab-slot.mdai-side-l .md-ai-min{left:auto;right:-9px;transform:translateY(-50%) rotate(180deg)}",

    // สถานะย่อ (Tucked)
    "#mdai-fab.mdai-tuck{gap:0;padding:0 0 0 4px;opacity:.92;width:46px !important}",
    "#mdai-fab-slot.mdai-side-l #mdai-fab.mdai-tuck{justify-content:flex-end;padding:0 4px 0 0}",
    "#mdai-fab.mdai-tuck b{max-width:0;opacity:0;display:none}",
    "#mdai-fab-slot.mdai-tuck .md-ai-min{display:none !important}",

    // ===== ป้ายข้อความพิมพ์ค้นหาจำลอง อยู่ข้างใต้กรอบปุ่ม AI — กระจกโปร่ง + สีเบลอขอบล่าง =====
    "#mdai-fab-hint{position:relative;z-index:2;isolation:isolate;display:inline-flex;align-items:center;gap:6px;padding:6px 12px 6px 10px;border-radius:999px;cursor:pointer;pointer-events:auto;user-select:none;-webkit-user-select:none;touch-action:manipulation;",
    "background:rgba(10,14,22,.82);border:0;backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);",
    "box-shadow:0 10px 26px -8px rgba(0,0,0,.68),inset 0 1px 0 rgba(255,255,255,.07);",
    "font-family:'Kanit','IBM Plex Sans Thai',sans-serif;font-size:12px;letter-spacing:.01em;line-height:1.2;",
    "max-width:280px;overflow:hidden;white-space:nowrap;margin-left:auto;",
    "transition:transform .18s ease,box-shadow .18s ease,opacity .2s ease}",
    "#mdai-fab-hint>*{position:relative;z-index:1}",
    "#mdai-fab-hint::before{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;box-sizing:border-box;pointer-events:none;z-index:4;",
    "background:radial-gradient(54% 58% at 18% 100%,rgba(168,85,247,.58),transparent 74%),radial-gradient(52% 58% at 54% 100%,rgba(0,229,255,.56),transparent 74%),radial-gradient(54% 58% at 88% 100%,rgba(59,130,246,.58),transparent 74%),linear-gradient(180deg,rgba(255,255,255,.13) 0%,rgba(255,255,255,.05) 65%,rgba(255,255,255,.09) 100%);",
    "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}",
    "#mdai-fab-hint::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;opacity:.85;",
    "background:radial-gradient(56% 76% at 18% 118%,rgba(168,85,247,.26),transparent 68%),radial-gradient(54% 74% at 54% 118%,rgba(0,212,242,.24),transparent 68%),radial-gradient(56% 76% at 88% 116%,rgba(59,130,246,.26),transparent 68%)}",
    "#mdai-fab-slot.mdai-side-l #mdai-fab-hint{margin-left:0;margin-right:auto}",
    "#mdai-fab-hint:hover{box-shadow:0 12px 30px -8px rgba(0,0,0,.78),inset 0 1px 0 rgba(255,255,255,.11);transform:translateY(-1.5px)}",
    "#mdai-fab-hint:hover::after{opacity:1}",
    "#mdai-fab-hint:active{transform:scale(.98)}",
    ".mdai-hint-badge{font-weight:600;color:#7FE8FF;flex:0 0 auto;display:inline-flex;align-items:center;gap:3px}",
    ".mdai-hint-text{color:#E8EDF5;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".mdai-hint-cursor{display:inline-block;width:1.5px;height:12px;background:#00E5FF;margin-left:1px;vertical-align:middle;border-radius:1px;animation:mdai-cursor-blink .8s infinite;flex:0 0 1.5px}",
    "@keyframes mdai-cursor-blink{0%,49%{opacity:1}50%,100%{opacity:0}}",

    // เมื่อย่อ หรือเมื่อเปิดแชต: ซ่อน hint ด้วย display:none
    "#mdai-fab-slot.mdai-tuck #mdai-fab-hint,#mdai-root.mdai-open #mdai-fab-hint{display:none !important}",
    // มือถือ: ป้าย "ลองถาม…" กว้าง ~260px ทำให้กรอบปุ่มลอยทับปุ่มอื่นที่มุมล่าง (BB-8 · กลับหน้าหลัก · ปุ่มท้ายหน้า) → ซ่อน
    "@media(max-width:860px){#mdai-fab-hint{display:none !important}}",
    // ปุ่มย่อกลม 22px เล็กเกินนิ้ว → ขยายพื้นที่แตะด้วย ::after โดยไม่เปลี่ยนหน้าตา
    // ขยายเฉพาะด้านนอก (บน/ล่าง/ฝั่งขอบจอ) ไม่ล้ำเข้าไปในตัวปุ่ม AI · ฝั่งซ้ายมี rotate(180deg) จึงกลับด้านให้เอง
    // right:13px = ขอบขวาของ ::after หยุดตรงขอบซ้ายของปุ่ม AI พอดี (ปุ่มย่อกว้าง 22 ยื่นออกนอก 9 · ซ้อนในปุ่ม 13)
    ".md-ai-min::after{content:'';position:absolute;inset:-9px 13px -9px -9px}",

    // โหมดสว่างสำหรับ hint (สลับตาม data-theme="light" เท่านั้น หน้า hub จะได้ใช้โทนมืด)
    'html[data-theme="light"] #mdai-fab-hint{background:rgba(248,251,255,.88);box-shadow:0 10px 26px -8px rgba(15,23,42,.18),inset 0 1px 0 rgba(255,255,255,.88)}',
    'html[data-theme="light"] #mdai-fab-hint::before{background:radial-gradient(54% 58% at 18% 100%,rgba(147,51,234,.42),transparent 74%),radial-gradient(52% 58% at 54% 100%,rgba(6,182,212,.44),transparent 74%),radial-gradient(54% 58% at 88% 100%,rgba(37,99,235,.44),transparent 74%),linear-gradient(180deg,rgba(15,23,42,.11) 0%,rgba(15,23,42,.06) 65%,rgba(15,23,42,.09) 100%)}',
    'html[data-theme="light"] #mdai-fab-hint::after{background:radial-gradient(56% 76% at 18% 118%,rgba(147,51,234,.14),transparent 68%),radial-gradient(54% 74% at 54% 118%,rgba(6,182,212,.15),transparent 68%),radial-gradient(56% 76% at 88% 116%,rgba(37,99,235,.14),transparent 68%)}',
    'html[data-theme="light"] .mdai-hint-badge{color:#055A75}',
    'html[data-theme="light"] .mdai-hint-text{color:#1a1d24}',
    'html[data-theme="light"] .mdai-hint-cursor{background:#0989AC}',

    // หน้าต่างแชต — กระจกโปร่งแสง + สีเบลอฟุ้งขอบล่าง (ฟ้า-คราม-ม่วง) + ขอบ 1px ไล่สีรับแสง (ไม่ใช้ mix-blend-mode)
    "#mdai-panel{position:fixed;right:18px;bottom:88px;z-index:99999;width:380px;max-width:calc(100vw - 36px);height:70vh;max-height:560px;",
    "display:none;flex-direction:column;overflow:hidden;isolation:isolate;border-radius:18px;background:var(--mdai-glass);color:var(--mdai-text);",
    "-webkit-backdrop-filter:blur(24px) saturate(160%);backdrop-filter:blur(24px) saturate(160%);",
    "border:0;box-shadow:var(--mdai-shadow);opacity:0;transform:translateY(12px) scale(.98);transition:opacity .2s,transform .2s}",
    "#mdai-panel.mdai-show{display:flex;opacity:1;transform:none}",
    // ขอบ 1px ไล่สีเฉพาะขอบล่างรับกับสีเบลอ + เส้นขาวจางรอบด้านบน
    "#mdai-panel::before{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;box-sizing:border-box;pointer-events:none;z-index:6;",
    "background:radial-gradient(62% 26% at 14% 100%,rgba(168,85,247,.74),transparent 72%),radial-gradient(54% 26% at 50% 100%,rgba(0,229,255,.70),transparent 72%),radial-gradient(62% 26% at 88% 100%,rgba(59,130,246,.74),transparent 72%),radial-gradient(46% 14% at 18% 0%,rgba(0,229,255,.36),transparent 75%),linear-gradient(180deg,rgba(255,255,255,.14) 0%,rgba(255,255,255,.06) 62%,rgba(255,255,255,.10) 100%);",
    "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}",
    // ชั้นแสงสีเบลอฟุ้งด้านใน (อยู่หลังเนื้อหา z:0 ไม่มี mix-blend-mode)
    "#mdai-panel::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;",
    "background:radial-gradient(64% 34% at 14% 105%,rgba(168,85,247,.30),transparent 66%),radial-gradient(56% 32% at 50% 108%,rgba(0,212,242,.26),transparent 66%),radial-gradient(62% 34% at 88% 104%,rgba(59,130,246,.30),transparent 68%),radial-gradient(56% 24% at 18% -4%,rgba(0,229,255,.14),transparent 62%),radial-gradient(48% 22% at 86% -2%,rgba(139,92,246,.11),transparent 60%)}",
    'html[data-theme="light"] #mdai-panel::before{background:radial-gradient(62% 26% at 14% 100%,rgba(147,51,234,.48),transparent 72%),radial-gradient(54% 26% at 50% 100%,rgba(6,182,212,.50),transparent 72%),radial-gradient(62% 26% at 88% 100%,rgba(37,99,235,.50),transparent 72%),linear-gradient(180deg,rgba(15,23,42,.12) 0%,rgba(15,23,42,.07) 65%,rgba(15,23,42,.10) 100%)}',
    'html[data-theme="light"] #mdai-panel::after{background:radial-gradient(64% 34% at 14% 105%,rgba(147,51,234,.14),transparent 66%),radial-gradient(56% 32% at 50% 108%,rgba(6,182,212,.16),transparent 66%),radial-gradient(62% 34% at 88% 104%,rgba(37,99,235,.15),transparent 68%),radial-gradient(56% 24% at 18% -4%,rgba(6,182,212,.11),transparent 62%),radial-gradient(48% 22% at 86% -2%,rgba(124,58,237,.08),transparent 60%)}',

    // หัวแชต — กระจกโปร่งต่อเนื่องกับตัวแผง ให้สีเบลอบาง ๆ ด้านบนส่องผ่านแทนแถบทึบ
    "#mdai-head{position:relative;z-index:2;display:flex;align-items:center;gap:10px;padding:13px 16px;background:rgba(255,255,255,.02);border-bottom:1px solid var(--mdai-border);color:var(--mdai-text)}",
    'html[data-theme="light"] #mdai-head{background:rgba(255,255,255,.28)}',
    "#mdai-head>*{position:relative;z-index:1}",
    "#mdai-head .mdai-dot{width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 0 3px rgba(52,211,153,.22),0 0 10px rgba(52,211,153,.45);flex:0 0 auto}",
    "#mdai-head b{font-size:15px;font-weight:700;line-height:1.15;color:var(--mdai-text)}",
    "#mdai-head span{display:block;font-size:11px;color:var(--mdai-dim);font-weight:400;margin-top:1px}",
    "#mdai-close{margin-left:auto;background:var(--mdai-surface);border:1px solid var(--mdai-border);color:var(--mdai-dim);width:28px;height:28px;border-radius:8px;cursor:pointer;font-size:16px;line-height:1;display:grid;place-items:center;transition:background .15s,color .15s,border-color .15s}",
    "#mdai-close:hover{background:var(--mdai-surface2);color:var(--mdai-text);border-color:rgba(255,255,255,.2)}",
    'html[data-theme="light"] #mdai-close:hover{border-color:rgba(15,23,42,.2)}',


    // กล่องข้อความ — โปร่งใสให้สีเบลอขอบล่างส่องทะลุขึ้นมานุ่ม ๆ
    "#mdai-msgs{position:relative;z-index:1;flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px;background:transparent}",
    "#mdai-msgs::-webkit-scrollbar{width:4px}",
    "#mdai-msgs::-webkit-scrollbar-thumb{background:var(--mdai-border);border-radius:4px}",
    ".mdai-row{display:flex;max-width:85%}",
    ".mdai-row.me{align-self:flex-end}.mdai-row.ai{align-self:flex-start}",
    ".mdai-bubble{padding:10px 13px;border-radius:14px;font-size:14px;line-height:1.55;white-space:pre-wrap;word-wrap:break-word}",
    ".me .mdai-bubble{background:linear-gradient(135deg,#0099bd,#2563eb);color:#fff;border-bottom-right-radius:4px;box-shadow:0 6px 18px -6px rgba(0,181,214,.45)}",
    ".ai .mdai-bubble{background:var(--mdai-surface);color:var(--mdai-text);border:1px solid var(--mdai-border);border-bottom-left-radius:4px}",

    // markdown ในคำตอบ (Gemini ตอบมาเป็น **ตัวหนา** / `โค้ด` / ลิงก์)
    ".mdai-bubble strong{font-weight:700}",
    ".mdai-bubble em{font-style:italic}",
    ".mdai-bubble code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.92em;",
    "padding:1px 5px;border-radius:5px;background:var(--mdai-surface2);border:1px solid var(--mdai-border)}",
    ".mdai-bubble a{color:var(--mdai-accent2);text-decoration:underline;text-underline-offset:2px}",
    ".me .mdai-bubble a,.me .mdai-bubble code{color:inherit}",
    ".mdai-fb-bar{display:flex;align-items:center;gap:6px;margin-top:8px;padding-top:6px;border-top:1px solid rgba(128,160,180,.18);font-size:11.5px;opacity:.82}.mdai-fb-btn{background:transparent;border:1px solid rgba(128,160,180,.28);color:inherit;border-radius:999px;padding:2px 8px;font-size:11.5px;cursor:pointer;line-height:1.4;transition:all .15s}.mdai-fb-btn:hover{border-color:#00E5FF;color:#00E5FF}.mdai-fb-btn.active{background:rgba(0,229,255,.16);border-color:#00E5FF;color:#00E5FF;font-weight:600}.mdai-fb-btn:disabled{opacity:.65;cursor:default}.mdai-fb-msg{font-size:11px;opacity:.78}.mdai-fignote{margin-top:9px;padding-top:8px;border-top:1px dashed var(--mdai-border);font-size:12px;line-height:1.5;color:var(--mdai-dim)}",
    ".ai .mdai-bubble.err{border-color:var(--mdai-err);color:var(--mdai-err)}",

    // ชิปคำถามตัวอย่าง (Suggestion Chips)
    ".mdai-suggestions{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 4px;padding:0 2px}",
    ".mdai-chip{background:var(--mdai-surface);border:1px solid var(--mdai-border);color:var(--mdai-text);font-family:inherit;font-size:12px;font-weight:500;padding:6px 12px;border-radius:999px;cursor:pointer;transition:all .16s ease;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.06)}",
    ".mdai-chip:hover{border-color:var(--mdai-accent2);background:linear-gradient(135deg,rgba(0,181,214,.15),rgba(0,229,255,.08));color:var(--mdai-accent2);transform:translateY(-1px);box-shadow:0 4px 12px rgba(0,229,255,.22)}",
    ".mdai-chip:active{transform:scale(.97)}",

    // จุดพิมพ์
    ".mdai-typing{display:flex;gap:4px;padding:4px 2px}",
    ".mdai-typing i{width:7px;height:7px;border-radius:50%;background:var(--mdai-dim);animation:mdai-b 1s infinite}",
    ".mdai-typing i:nth-child(1){background:#00E5FF}.mdai-typing i:nth-child(2){background:#3B82F6;animation-delay:.15s}.mdai-typing i:nth-child(3){background:#A855F7;animation-delay:.3s}",
    "@keyframes mdai-b{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-4px)}}",

    // แถบ "กำลังคิด… / คิดอยู่ X วินาที" (กางดูเหตุผลจากบล็อก <think> ของโมเดล)
    ".mdai-think{align-self:flex-start;display:flex;flex-direction:column;max-width:92%;margin-bottom:-4px}",
    ".mdai-think-btn{display:inline-flex;align-items:center;gap:6px;width:fit-content;margin-left:-6px;padding:4px 6px;border:0;border-radius:8px;",
    "background:transparent;color:var(--mdai-dim);font:inherit;font-size:12.5px;font-weight:600;cursor:default;transition:background-color .12s}",
    '.mdai-think[data-ready="1"] .mdai-think-btn{cursor:pointer}',
    '.mdai-think[data-ready="1"] .mdai-think-btn:hover{background:var(--mdai-surface2)}',
    ".mdai-think-btn svg{flex:0 0 auto}",
    ".mdai-think-spark{width:15px;height:15px;color:var(--mdai-accent2)}",
    ".mdai-think-chev{width:13px;height:13px;opacity:.7;transition:transform .3s cubic-bezier(.23,1,.32,1)}",
    '.mdai-think[data-open="1"] .mdai-think-chev{transform:rotate(180deg)}',

    // ตัวหนังสือเหลือบแสงระหว่างรอคำตอบ
    ".mdai-think-live{background:linear-gradient(90deg,var(--mdai-dim) 35%,var(--mdai-text) 50%,var(--mdai-dim) 65%);background-size:200% 100%;",
    "-webkit-background-clip:text;background-clip:text;color:transparent;animation:mdai-shimmer 1.4s linear infinite}",
    "@keyframes mdai-shimmer{0%{background-position:150%}100%{background-position:-50%}}",
    ".mdai-think-done{animation:mdai-fade-in .35s ease-out both}",
    "@keyframes mdai-fade-in{from{opacity:0}to{opacity:1}}",

    // เนื้อหาเหตุผลที่กางออก
    ".mdai-think-body{display:grid;grid-template-rows:0fr;opacity:0;",
    "transition:grid-template-rows .4s cubic-bezier(.23,1,.32,1),opacity .4s cubic-bezier(.23,1,.32,1)}",
    '.mdai-think[data-open="1"] .mdai-think-body{grid-template-rows:1fr;opacity:1}',
    ".mdai-think-body>div{overflow:hidden}",
    ".mdai-think-text{margin:2px 0 0 7px;padding:4px 0 4px 14px;border-left:1px solid var(--mdai-border);",
    "font-size:12.5px;line-height:1.7;color:var(--mdai-dim);white-space:pre-wrap;word-wrap:break-word}",
    '.mdai-think[data-open="1"] .mdai-think-text{animation:mdai-fade-up .32s cubic-bezier(.23,1,.32,1) both}',
    "@keyframes mdai-fade-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",

    // ช่องพิมพ์ = การ์ดกระจกมน โปร่งรับแสงสีเบลอขอบล่าง (z:3 เพื่อให้ #mdai-mmenu ลอยเหนือข้อความ)
    "#mdai-form{position:relative;z-index:3;padding:10px 12px 12px;background:transparent}",
    "#mdai-composer{position:relative;box-sizing:border-box;padding:10px 12px 8px;border:1px solid var(--mdai-border);border-radius:20px;background:var(--mdai-composer-bg);",
    "transition:border-color .2s cubic-bezier(.2,0,0,1),box-shadow .28s cubic-bezier(.2,0,0,1)}",
    "#mdai-composer.mdai-focus{border-color:rgba(0,229,255,.52);box-shadow:0 4px 20px -8px rgba(0,229,255,.32)}",
    'html[data-theme="light"] #mdai-composer.mdai-focus{border-color:rgba(9,137,172,.55);box-shadow:0 6px 20px -8px rgba(9,137,172,.26)}',

    // ช่องพิมพ์ + ป้าย placeholder ที่หมุนสลับ
    "#mdai-field{position:relative;min-height:26px}",
    "#mdai-ph{position:absolute;left:2px;right:2px;top:0;height:26px;overflow:hidden;pointer-events:none}",
    "#mdai-ph span{display:block;font-size:14px;line-height:26px;color:var(--mdai-dim);opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#mdai-ph span.mdai-ph-in{animation:mdai-ph-in .34s cubic-bezier(.2,0,0,1)}",
    "#mdai-ph span.mdai-ph-out{animation:mdai-ph-out .34s cubic-bezier(.2,0,0,1) forwards}",
    "@keyframes mdai-ph-in{from{opacity:0;transform:translateY(6px);filter:blur(4px)}to{opacity:.75;transform:none;filter:blur(0)}}",
    "@keyframes mdai-ph-out{from{opacity:.75;transform:none;filter:blur(0)}to{opacity:0;transform:translateY(-6px);filter:blur(4px)}}",
    "#mdai-input{display:block;box-sizing:border-box;width:100%;resize:none;border:0;background:transparent;padding:0 2px;font:inherit;font-size:14px;line-height:26px;",
    "color:var(--mdai-text);max-height:110px;outline:none}",

    // การ์ดไฟล์แนบ (ในช่องพิมพ์ และในข้อความที่ส่งไปแล้ว)
    "#mdai-panel .mdai-files{list-style:none;margin:0;padding:0;display:grid;grid-auto-rows:max-content;gap:8px}",
    "#mdai-panel #mdai-files{max-height:min(188px,20vh);overflow-y:auto;overscroll-behavior:contain;margin-bottom:8px}",
    "#mdai-panel #mdai-files:empty{display:none}",
    // จอเตี้ย: รายการไฟล์ยอมหดก่อน ปุ่มส่งต้องไม่ตกขอบแผง · มือถือแนวนอนเหลือที่น้อยมาก จึงตัดข้อความประกอบออกด้วย
    "#mdai-form,#mdai-composer{display:flex;flex-direction:column;min-height:0}#mdai-composer>*{flex-shrink:0}#mdai-panel #mdai-files{flex-shrink:1}",
    "@media(max-height:480px){#mdai-fhint,#mdai-fmsg:not(.err){display:none !important}#mdai-msgs{padding-top:4px;padding-bottom:4px}}",
    "#mdai-files::-webkit-scrollbar{width:4px}#mdai-files::-webkit-scrollbar-thumb{background:var(--mdai-dim);border-radius:4px}",
    "#mdai-msgs,#mdai-files{scrollbar-color:auto}", // stats/explore ตั้งสีแถบเลื่อนที่ html → Chrome จะเมิน ::-webkit-scrollbar ข้างบน
    "#mdai-panel .mdai-row .mdai-files{width:250px;max-width:100%}",
    "#mdai-panel .mdai-file{position:relative;display:flex;align-items:center;gap:10px;min-width:0;overflow:hidden;box-sizing:border-box;margin:0;padding:8px;",
    "border:1px solid var(--mdai-border);border-radius:14px;background:var(--mdai-surface);animation:mdai-file-in .2s cubic-bezier(.23,1,.32,1)}",
    "@keyframes mdai-file-in{from{opacity:0;transform:scale(.97)}}",
    "#mdai-panel .mdai-ftile{flex:0 0 40px;width:40px;height:40px;box-sizing:border-box;border-radius:8px;object-fit:cover;",
    "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;",
    "background:rgba(127,127,127,.14);background:color-mix(in srgb,currentColor 12%,transparent)}",
    ".mdai-ftile svg{width:16px;height:16px}",
    ".mdai-ftile b{font-size:8px;line-height:1;font-weight:600;letter-spacing:.04em}",
    '.mdai-file[data-kind="image"] .mdai-ftile{color:var(--mdai-k-image)}.mdai-file[data-kind="document"] .mdai-ftile{color:var(--mdai-k-document)}',
    '.mdai-file[data-kind="pdf"] .mdai-ftile{color:var(--mdai-k-pdf)}.mdai-file[data-kind="file"] .mdai-ftile{color:var(--mdai-k-file)}',
    ".mdai-fbody{flex:1;min-width:0}",
    ".mdai-fname{font-size:13px;line-height:20px;color:var(--mdai-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".mdai-fsub{font-size:12px;line-height:17px;color:var(--mdai-dim)}",
    '.mdai-file[data-status="error"] .mdai-fsub{color:var(--mdai-err)}',
    "#mdai-panel .mdai-fbtn{position:relative;flex:0 0 28px;width:28px;height:28px;display:grid;place-items:center;margin:0;padding:0;border:0;border-radius:8px;",
    "background:transparent;color:var(--mdai-dim);cursor:pointer;transition:background-color .15s,color .15s}",
    "#mdai-panel .mdai-fbtn:hover{background:var(--mdai-surface2);color:var(--mdai-text)}",
    ".mdai-fbtn svg{width:15px;height:15px}",
    ".mdai-fbtn::after{content:'';position:absolute;inset:-8px -5px}", // ขยายพื้นที่แตะบนมือถือ ไม่เปลี่ยนหน้าตา
    ".mdai-fbar{position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--mdai-surface2)}",
    ".mdai-fbar i{display:block;height:100%;background:var(--mdai-accent2);transform-origin:left;transition:transform .3s linear}",
    '.mdai-file:not([data-status="reading"]) .mdai-fbar{display:none}',

    // ข้อความใต้รายการไฟล์ + ตอนลากไฟล์มาเหนือแผง
    "#mdai-fmsg,#mdai-fhint{margin-bottom:6px;font-size:12px;line-height:17px;color:var(--mdai-dim)}",
    "#mdai-fmsg:empty{display:none}",
    "#mdai-fmsg{color:var(--mdai-text)}#mdai-fmsg.err{color:var(--mdai-err)}",
    "#mdai-composer.mdai-drop{border-color:var(--mdai-accent2);border-style:dashed}",

    // แถบเครื่องมือด้านล่างในกล่องพิมพ์
    "#mdai-attach{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:4px 8px;border:0;border-radius:10px;background:transparent;",
    "color:var(--mdai-dim);font:inherit;font-size:12px;font-weight:600;cursor:pointer;transition:background-color .2s,color .2s}",
    "#mdai-attach:hover{background:var(--mdai-surface);color:var(--mdai-text)}",
    "#mdai-attach svg{width:16px;height:16px;flex:0 0 auto}",
    "@media(max-width:360px){#mdai-attach span{display:none}}",
    "#mdai-bar{display:flex;align-items:center;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid var(--mdai-border)}",
    "#mdai-mwrap{flex:1;min-width:0}",
    "#mdai-mtrigger{display:inline-flex;align-items:center;gap:6px;max-width:100%;min-height:32px;padding:4px 8px;border:0;border-radius:10px;background:transparent;",
    "color:var(--mdai-dim);font:inherit;font-size:12px;font-weight:600;cursor:pointer;transition:background-color .2s,color .2s}",
    '#mdai-mtrigger:hover,#mdai-mtrigger[aria-expanded="true"]{background:var(--mdai-surface);color:var(--mdai-text)}',
    "#mdai-mtrigger span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#mdai-mtrigger svg{width:13px;height:13px;flex:0 0 auto;opacity:.6;transition:transform .2s cubic-bezier(.2,0,0,1)}",
    '#mdai-mtrigger[aria-expanded="true"] svg{transform:rotate(180deg)}',

    // เมนูเลือกโมเดล — ยึดกับ #mdai-composer (mwrap ตั้งใจไม่ใส่ position) จะได้ลอยเหนือการ์ดทั้งใบ ไม่บังช่องพิมพ์
    "#mdai-mmenu{position:absolute;left:0;bottom:calc(100% + 14px);z-index:20;display:none;min-width:210px;max-width:min(280px,calc(100vw - 64px));",
    "padding:6px;border:1px solid var(--mdai-border);border-radius:14px;background:var(--mdai-menu-bg);transform-origin:bottom left;",
    "-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);",
    "box-shadow:0 12px 34px -8px rgba(0,0,0,.45),0 2px 8px -2px rgba(0,0,0,.18)}",
    "#mdai-mmenu.mdai-open{display:block;animation:mdai-menu-in .2s cubic-bezier(.2,0,0,1)}",
    "@keyframes mdai-menu-in{from{opacity:0;transform:translateY(6px) scale(.96);filter:blur(4px)}to{opacity:1;transform:none;filter:blur(0)}}",
    "#mdai-mmenu button{display:flex;width:100%;box-sizing:border-box;align-items:center;gap:8px;padding:8px 10px;border:0;border-radius:11px;background:transparent;",
    "color:var(--mdai-dim);font:inherit;font-size:13px;font-weight:500;text-align:left;cursor:pointer;transition:background-color .15s,color .15s}",
    '#mdai-mmenu button:hover,#mdai-mmenu button[aria-selected="true"]{background:var(--mdai-surface2);color:var(--mdai-text)}',
    "#mdai-mmenu button[disabled]{opacity:.45;cursor:not-allowed;background:transparent;color:var(--mdai-dim)}",
    "#mdai-mmenu button i{flex:1;min-width:0;font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#mdai-mmenu button svg{width:14px;height:14px;flex:0 0 auto;color:var(--mdai-accent2);opacity:0;transform:scale(.25);",
    "transition:opacity .2s,transform .2s cubic-bezier(.2,0,0,1)}",
    '#mdai-mmenu button[aria-selected="true"] svg{opacity:1;transform:none}',

    // ปุ่มส่งวงกลม
    "#mdai-send{flex:0 0 auto;width:40px;height:40px;border:none;border-radius:50%;cursor:pointer;color:var(--mdai-on-accent);display:grid;place-items:center;",
    "background:linear-gradient(180deg,var(--mdai-accent2),var(--mdai-accent));",
    "box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 0 14px -3px var(--mdai-accent2);",
    "transition:box-shadow .2s,transform .18s cubic-bezier(.2,0,0,1)}",
    "#mdai-send:hover{transform:scale(1.06);box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 0 0 4px rgba(0,229,255,.12),0 0 22px -2px var(--mdai-accent2)}",
    "#mdai-send:active{transform:scale(.94)}",
    "#mdai-send:disabled{opacity:.5;cursor:not-allowed;transform:none}",
    "#mdai-send svg{width:18px;height:18px}",
    "@media(max-width:480px){#mdai-panel{right:10px;left:10px;width:auto;height:76vh}}",
    "@media(prefers-reduced-motion:reduce){#mdai-fab-slot,#mdai-fab,#mdai-panel,#mdai-fab-slot.mdai-anim{transition:none}.mdai-typing i,.mdai-hint-cursor,#mdai-ph span,#mdai-mmenu.mdai-open,.mdai-think-live,.mdai-think-done,.mdai-think-text,#mdai-panel .mdai-file{animation:none}.mdai-think-live{color:var(--mdai-dim);-webkit-text-fill-color:currentColor}.mdai-think-body{transition:none}#mdai-composer,#mdai-send,#mdai-mtrigger svg,.mdai-fbar i{transition:none}}",
  ].join("");

  // ---------- สร้าง DOM ----------
  function el(html) {
    var d = document.createElement("div");
    d.innerHTML = html.trim();
    return d.firstChild;
  }

  function build() {
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    var root = document.createElement("div");
    root.id = "mdai-root";

    var slot = el('<div id="mdai-fab-slot"></div>');

    var fabRow = el('<div class="mdai-fab-row"></div>');

    var fab = el(
      '<button id="mdai-fab" aria-label="เปิดผู้ช่วย AI">' +
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<path d="M11 1.5c.85 4.2 3.45 6.8 7.65 7.65-4.2.85-6.8 3.45-7.65 7.65-.85-4.2-3.45-6.8-7.65-7.65 4.2-.85 6.8-3.45 7.65-7.65Z"/>' +
        '<path d="M19 13.5c.4 2 1.6 3.2 3.6 3.6-2 .4-3.2 1.6-3.6 3.6-.4-2-1.6-3.2-3.6-3.6 2-.4 3.2-1.6 3.6-3.6Z"/></svg>' +
        "<b>ผู้ช่วย AI</b>" +
      '</button>'
    );

    // ปุ่มย่อทรงกลม (แบบเดียวกับ BB-8)
    var minBtn = el(
      '<button type="button" class="md-ai-min" aria-label="ย่อผู้ช่วย AI ไปขอบจอ" title="ย่อไปขอบจอ">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M9 6l6 6-6 6"/>' +
        '</svg>' +
      '</button>'
    );

    fabRow.appendChild(fab);
    fabRow.appendChild(minBtn);

    var hint = el(
      '<div id="mdai-fab-hint" role="button" tabindex="0" title="กดเพื่อคุยกับผู้ช่วย AI">' +
        '<span class="mdai-hint-badge"><svg class="mdico"><use href="#i-lightbulb"></use></svg> ลองถาม:</span>' +
        '<span class="mdai-hint-text"></span>' +
        '<span class="mdai-hint-cursor" aria-hidden="true"></span>' +
      '</div>'
    );

    slot.appendChild(fabRow);
    slot.appendChild(hint);

    var panel = el(
      '<div id="mdai-panel" role="dialog" aria-label="ผู้ช่วย AI ข้อมูลรัฐ">' +
        '<div id="mdai-head"><span class="mdai-dot"></span><div><b>ผู้ช่วย AI ข้อมูลรัฐ</b>' +
        "<span>ถามเรื่องโครงสร้างรัฐ ครม. ส.ส. และสถิติ</span></div>" +
        '<button id="mdai-close" aria-label="ปิด">×</button></div>' +
        '<div id="mdai-msgs"></div>' +
        '<form id="mdai-form"><div id="mdai-composer">' +
        '<ul id="mdai-files" class="mdai-files" aria-label="ไฟล์แนบ"></ul>' +
        '<div id="mdai-fmsg" role="status"></div>' +
        '<div id="mdai-fhint" style="display:none">ไฟล์จะถูกส่งไปให้ AI อ่าน อย่าแนบเอกสารที่มีข้อมูลส่วนตัว</div>' +
        '<div id="mdai-field"><div id="mdai-ph" aria-hidden="true"><span></span></div>' +
        '<textarea id="mdai-input" rows="1" aria-label="พิมพ์คำถาม" autocomplete="off"></textarea></div>' +
        '<div id="mdai-bar">' +
        '<button type="button" id="mdai-attach" aria-label="แนบไฟล์" title="แนบรูป PDF หรือไฟล์ข้อความ">' + ICO_CLIP + "<span>แนบไฟล์</span></button>" +
        '<input type="file" id="mdai-finput" multiple tabindex="-1" aria-hidden="true" style="display:none" accept="' + FILE_ACCEPT + '">' +
        '<div id="mdai-mwrap">' +
        '<button type="button" id="mdai-mtrigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="mdai-mmenu">' +
        '<span id="mdai-mlabel"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>' +
        '<div id="mdai-mmenu" role="listbox" aria-label="เลือกโมเดล AI"></div></div>' +
        '<button id="mdai-send" type="submit" aria-label="ส่ง"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></button>' +
        "</div></div></form>" +
        "</div>"
    );

    root.appendChild(slot);
    root.appendChild(panel);
    document.body.appendChild(root);

    // ---- Typewriter Effect ข้างใต้ปุ่ม ----
    var WORDS = [
      "ครม. และรัฐมนตรีปัจจุบันมีใครบ้าง?",
      "ค้นหา ส.ส. รายเขต และพรรคการเมือง",
      "โครงสร้างหน่วยงาน 20 กระทรวง 147 กรม",
      "กระทรวง อว. มีหน้าที่อะไรบ้าง?",
      "สถิติงบประมาณรายจ่ายประจำปี 2568",
      "ข้อมูลเปิดภาครัฐ และ ส.ว. กรรมาธิการ",
      "นายกรัฐมนตรีและรายชื่อ ครม. ล่าสุด"
    ];
    var wordIdx = 0;
    var charIdx = 0;
    var isDeleting = false;
    var isHovered = false;
    var typeTimer = null;
    var hintTextEl = hint.querySelector(".mdai-hint-text");

    function tickTypewriter() {
      if (tucked || opened) return;
      if (isHovered) {
        typeTimer = setTimeout(tickTypewriter, 300);
        return;
      }
      if (!hintTextEl) return;
      var cur = WORDS[wordIdx % WORDS.length];
      // โหมดอังกฤษ: แปลทั้งประโยคก่อนพิมพ์ทีละตัว (ไม่งั้นช่วงพิมพ์ค้างจะโผล่เป็นไทยครึ่ง ๆ กลาง ๆ)
      if (window.MDI18N) cur = MDI18N.t(cur);

      if (!isDeleting) {
        charIdx++;
        hintTextEl.textContent = cur.substring(0, charIdx);

        if (charIdx >= cur.length) {
          isDeleting = true;
          typeTimer = setTimeout(tickTypewriter, 2600);
          return;
        }
        var spd = 55 + Math.floor(Math.random() * 30);
        typeTimer = setTimeout(tickTypewriter, spd);
      } else {
        charIdx--;
        hintTextEl.textContent = cur.substring(0, charIdx);
        if (charIdx <= 0) {
          isDeleting = false;
          wordIdx++;
          typeTimer = setTimeout(tickTypewriter, 380);
          return;
        }
        typeTimer = setTimeout(tickTypewriter, 28);
      }
    }

    function startTypewriter(delay) {
      clearTimeout(typeTimer);
      if (tucked || opened) return;
      typeTimer = setTimeout(tickTypewriter, typeof delay === "number" ? delay : 1000);
    }

    function stopTypewriter() {
      clearTimeout(typeTimer);
    }

    slot.addEventListener("mouseenter", function () { isHovered = true; });
    slot.addEventListener("mouseleave", function () { isHovered = false; });

    hint.addEventListener("click", function (e) {
      e.stopPropagation();
      var cur = WORDS[wordIdx % WORDS.length];
      open();
      if (cur) {
        var inp = document.getElementById("mdai-input");
        if (inp) {
          inp.value = cur;
          inp.focus();
        }
      }
    });
    hint.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        hint.click();
      }
    });

    // ---- ย่อและกางปุ่ม (Tuck/Untuck) ----
    var TKEY = "mdai-tuck-v8";
    var KEY = "mdai-pos-v8";
    var GAP = 18;
    var tucked = false, skipClick = false, fullW = 0;

    function getTuckOffset() {
      var isL = slot.classList.contains("mdai-side-l");
      return isL ? "-38px" : "38px";
    }

    function tuck() {
      if (tucked) return;
      stopTypewriter();
      fullW = fab.offsetWidth;
      tucked = true;
      slot.classList.add("mdai-anim");
      slot.classList.add("mdai-tuck");
      fab.classList.add("mdai-tuck");
      slot.style.setProperty("--mdai-tx", getTuckOffset());
      fab.setAttribute("aria-label", "แสดงผู้ช่วย AI");
      fab.title = "แสดงผู้ช่วย AI";
      if (opened) close();
      try { localStorage.setItem(TKEY, "1"); } catch (err) {}
    }

    function untuck() {
      if (!tucked) return;
      tucked = false;
      slot.classList.remove("mdai-tuck");
      fab.classList.remove("mdai-tuck");
      slot.style.removeProperty("--mdai-tx");
      setTimeout(function () {
        if (!tucked) slot.classList.remove("mdai-anim");
      }, 280);
      fab.setAttribute("aria-label", "เปิดผู้ช่วย AI");
      fab.removeAttribute("title");
      try { localStorage.setItem(TKEY, "0"); } catch (err) {}
      startTypewriter(500);
    }

    minBtn.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    minBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      e.preventDefault();
      tuck();
    });

    // ---- ลากย้ายปุ่มได้ (Pointer Events) ยึดขอบมั่นคง ไม่ดันหลุดจอ ----
    var drag = { active: false, moved: false, touch: false, px: 0, py: 0, bx: 0, by: 0 };

    /* ขอบบนสุดที่ปุ่มจอดได้ = ใต้แถบหัวเว็บที่ตรึงอยู่ด้านบน (ไม่ให้ลากไปทับปุ่มเมนู ☰ บนมือถือ) */
    /* รวมแถบน้อมรำลึกเหนือหัวเว็บ และแถบที่ซ้อนต่อใต้หัวเว็บ (แถบ ⓘ) · หน้าไหนมีของลอยใต้หัวอีก ตั้ง --fab-safe-top ใน CSS เอง (ใช้ร่วมกับ cyber-audio.js) */
    function headerBottom() {
      var W = window.innerWidth, best = 0, grew = true;
      var els = document.querySelectorAll('#md-mourn-bar, header, nav, [class*="header"], [id*="header"], [class*="navbar"], #md-data-notice');
      while (grew) {
        grew = false;
        for (var i = 0; i < els.length; i++) {
          var el = els[i];
          if (el.closest('#mdai-root,#cyber-bgm-root')) continue;   // ข้ามของในปุ่มลอยเอง (เช่น .bgm-queue-header ในแผงเพลงที่ซ่อนด้วย opacity)
          var cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          var r = el.getBoundingClientRect();
          if (r.height <= 0 || r.height > 160 || r.width < W * 0.6 || r.top < -1 || r.top > best + 8) continue;
          if (cs.position !== 'fixed' && cs.position !== 'sticky' && window.scrollY > 4) continue;
          if (r.bottom > best + 0.5) { best = r.bottom; grew = true; }
        }
      }
      var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fab-safe-top'));
      return (v - 8 > best) ? v - 8 : best;
    }
    function minTop() { var hb = headerBottom(); return hb ? Math.round(hb + 8) : 10; }

    function setDragPos(clientX, clientY) {
      var W = window.innerWidth, H = window.innerHeight;
      var dx = clientX - drag.px, dy = clientY - drag.py;
      var curX = drag.bx + dx, curY = drag.by + dy;
      var isL = curX + 100 < W / 2;

      curY = Math.min(Math.max(minTop(), curY), H - 90);

      if (isL) {
        slot.style.left = Math.max(10, curX) + "px";
        slot.style.right = "auto";
        slot.classList.add("mdai-side-l");
      } else {
        var rDist = Math.max(10, W - (curX + fab.offsetWidth));
        slot.style.right = rDist + "px";
        slot.style.left = "auto";
        slot.classList.remove("mdai-side-l");
      }
      slot.style.top = curY + "px";
      slot.style.bottom = "auto";
    }

    function snap(animate) {
      var r = fab.getBoundingClientRect(), W = window.innerWidth;
      var isL = r.left + r.width / 2 < W / 2;

      if (animate) {
        var prev = slot.style.transition;
        slot.style.transition = "left .28s cubic-bezier(.2,.8,.3,1.15), right .28s cubic-bezier(.2,.8,.3,1.15), top .28s ease";
        setTimeout(function () { slot.style.transition = prev || ""; }, 320);
      }

      if (isL) {
        slot.style.left = GAP + "px";
        slot.style.right = "auto";
        slot.classList.add("mdai-side-l");
      } else {
        slot.style.right = GAP + "px";
        slot.style.left = "auto";
        slot.classList.remove("mdai-side-l");
      }
    }

    fab.addEventListener("pointerdown", function (e) {
      if (tucked) {
        skipClick = true;
        untuck();
        return;
      }
      drag.active = true;
      drag.moved = false;
      drag.touch = e.pointerType === "touch";
      drag.px = e.clientX;
      drag.py = e.clientY;
      var r = fab.getBoundingClientRect();
      drag.bx = r.left;
      drag.by = r.top;
      try { fab.setPointerCapture(e.pointerId); } catch (err) {}
    });

    fab.addEventListener("pointermove", function (e) {
      if (!drag.active) return;
      var dx = e.clientX - drag.px, dy = e.clientY - drag.py;
      var thr = drag.touch ? 144 : 25;
      if (!drag.moved && dx * dx + dy * dy < thr) return;
      drag.moved = true;
      setDragPos(e.clientX, e.clientY);
    });

    function endDrag() {
      if (drag.active && drag.moved) {
        snap(true);
        var r = fab.getBoundingClientRect(), W = window.innerWidth;
        var isL = r.left + r.width / 2 < W / 2;
        try {
          localStorage.setItem(KEY, JSON.stringify({ side: isL ? "left" : "right", top: parseFloat(slot.style.top) || 0 }));
        } catch (err) {}
        if (opened) placePanel();
      }
      drag.active = false;
    }
    fab.addEventListener("pointerup", endDrag);
    fab.addEventListener("pointercancel", endDrag);

    fab.addEventListener("click", function () {
      if (skipClick) { skipClick = false; return; }
      if (drag.moved) { drag.moved = false; return; }
      toggle();
    });

    // คืนตำแหน่งที่เคยลากไว้
    try {
      var sp = JSON.parse(localStorage.getItem(KEY) || "null");
      if (sp && (sp.side === "left" || sp.side === "right")) {
        if (sp.side === "left") {
          slot.style.left = GAP + "px";
          slot.style.right = "auto";
          slot.classList.add("mdai-side-l");
        } else {
          slot.style.right = GAP + "px";
          slot.style.left = "auto";
          slot.classList.remove("mdai-side-l");
        }
        if (typeof sp.top === "number" && sp.top > 0) {
          var rt = Math.max(minTop(), sp.top), rH = window.innerHeight;
          if (rH > 150) rt = Math.min(rt, rH - 90);   // innerHeight 0 (iframe ซ่อน) → อย่าดันปุ่มขึ้นไปนอกจอ
          slot.style.top = rt + "px";
          slot.style.bottom = "auto";
        }
      }
    } catch (err) {}

    // คืนสถานะย่อถ้าเคยย่อไว้
    try {
      if (localStorage.getItem(TKEY) === "1") {
        tuck();
      }
    } catch (err) {}

    /* ปุ่มที่คืนตำแหน่งบน (inline top) ต้องไม่อยู่เหนือขอบล่างของหัวเว็บ — ตอนคืนค่าหัวเว็บอาจยังถูกหน้าโหลดซ่อนอยู่
       จึงตรวจซ้ำตอนหน้าโหลดเสร็จ และทุกครั้งที่ขนาดจอเปลี่ยน */
    function reclampTop() {
      if (!slot.style.top) return;
      var t = parseFloat(slot.style.top), mt = minTop();
      if (!isNaN(t) && t < mt) slot.style.top = mt + "px";
    }
    function reclampAfterLoad() { reclampTop(); setTimeout(reclampTop, 1500); }
    if (document.readyState === "complete") reclampAfterLoad();
    else window.addEventListener("load", reclampAfterLoad);

    window.addEventListener("resize", function () {
      snap(false);
      reclampTop();
      if (tucked) slot.style.setProperty("--mdai-tx", getTuckOffset());
      if (opened) placePanel();
    });

    panel.querySelector("#mdai-close").addEventListener("click", close);

    // ---- เมนูเลือกโมเดล (ทำเอง ไม่ใช้ <select> ของระบบ) ----
    var mTrigger = panel.querySelector("#mdai-mtrigger");
    var mMenu = panel.querySelector("#mdai-mmenu");
    var mLabel = panel.querySelector("#mdai-mlabel");
    mMenu.innerHTML = modelMenuHtml();
    mLabel.textContent = modelLabel();

    function menuOpen() {
      return mMenu.classList.contains("mdai-open");
    }
    function closeMenu() {
      mMenu.classList.remove("mdai-open");
      mTrigger.setAttribute("aria-expanded", "false");
    }
    function paintMenu() {
      mLabel.textContent = modelLabel();
      var btns = mMenu.querySelectorAll("button");
      var gemOnly = !!needGemini();
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute(
          "aria-selected",
          btns[i].getAttribute("data-id") === model ? "true" : "false"
        );
        // มีไฟล์แนบที่ต้องใช้ Gemini อยู่ → ปิดรุ่นที่อ่านไม่ได้ไว้ก่อน
        var locked = gemOnly && !MODELS[i].files;
        btns[i].disabled = locked || !!MODELS[i].soon;
        btns[i].querySelector("i").textContent =
          MODELS[i].label + (MODELS[i].soon ? " (ยังไม่พร้อม)" : locked ? " (อ่านไฟล์นี้ไม่ได้)" : "");
      }
    }
    paintModel = paintMenu;

    mTrigger.addEventListener("click", function (e) {
      e.stopPropagation();
      if (menuOpen()) closeMenu();
      else {
        mMenu.classList.add("mdai-open");
        mTrigger.setAttribute("aria-expanded", "true");
      }
    });
    mMenu.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("button[data-id]") : null;
      if (!btn) return;
      saveModel(btn.getAttribute("data-id"));
      modelBefore = ""; // เลือกเองแล้ว ไม่ต้องคืนรุ่นเดิมตอนเอาไฟล์ออก
      syncModel();
      closeMenu();
      mTrigger.focus();
    });
    document.addEventListener("click", function (e) {
      if (!menuOpen()) return;
      if (!mMenu.contains(e.target) && !mTrigger.contains(e.target)) closeMenu();
    });

    // ---- placeholder หมุนสลับ (โชว์เฉพาะตอนช่องว่างและไม่ได้โฟกัส) ----
    var phBox = panel.querySelector("#mdai-ph");
    var phSpan = phBox.firstChild;
    var phIdx = 0;
    phSpan.textContent = PLACEHOLDERS[0];

    phSync = function () {
      var box = document.getElementById("mdai-input");
      var show = !!box && !box.value && document.activeElement !== box;
      phBox.style.display = show ? "" : "none";
    };
    phSync();

    setInterval(function () {
      if (!opened || phBox.style.display === "none" || PLACEHOLDERS.length < 2) return;
      phSpan.className = "mdai-ph-out";
      setTimeout(function () {
        phIdx = (phIdx + 1) % PLACEHOLDERS.length;
        phSpan.textContent = PLACEHOLDERS[phIdx];
        phSpan.className = "mdai-ph-in";
      }, 340);
    }, 3600);
    var form = panel.querySelector("#mdai-form");
    var input = panel.querySelector("#mdai-input");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      submit(input.value);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        submit(input.value);
      }
    });
    input.addEventListener("input", function () {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 110) + "px";
      phSync();
    });

    var composer = panel.querySelector("#mdai-composer");
    input.addEventListener("focus", function () {
      composer.classList.add("mdai-focus");
      phSync();
    });
    input.addEventListener("blur", function () {
      composer.classList.remove("mdai-focus");
      phSync();
    });

    // ช่องพิมพ์สูงขึ้นเมื่อมีไฟล์ → เลื่อนกล่องข้อความตาม ไม่งั้นคำตอบล่าสุดโดนดันตกขอบล่าง
    var msgsBox = panel.querySelector("#mdai-msgs"), msgsH = 0;
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        var h = msgsBox.clientHeight;
        if (h && h < msgsH) msgsBox.scrollTop += msgsH - h;
        msgsH = h;
      }).observe(msgsBox);
    }

    // ---- แนบไฟล์: กดปุ่ม / วางจากคลิปบอร์ด / ลากมาวางในแผง ----
    var fileInput = panel.querySelector("#mdai-finput");
    panel.querySelector("#mdai-attach").addEventListener("click", function () { fileInput.click(); });
    fileInput.addEventListener("change", function () {
      addFiles(fileInput.files);
      fileInput.value = ""; // ให้เลือกไฟล์เดิมซ้ำได้
    });
    input.addEventListener("paste", function (e) {
      var cd = e.clipboardData;
      // ก๊อปจาก Excel/Word จะมีรูปพ่วงมากับข้อความ → ปล่อยให้วางเป็นข้อความตามปกติ
      if (!cd || !cd.files.length || cd.getData("text/plain")) return;
      e.preventDefault();
      addFiles(cd.files);
    });
    function dragsFiles(e) {
      return !!e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, "Files") !== -1;
    }
    panel.addEventListener("dragover", function (e) {
      if (!dragsFiles(e)) return;
      e.preventDefault();
      composer.classList.add("mdai-drop");
    });
    panel.addEventListener("dragleave", function (e) {
      if (!panel.contains(e.relatedTarget)) composer.classList.remove("mdai-drop");
    });
    panel.addEventListener("drop", function (e) {
      composer.classList.remove("mdai-drop");
      if (!dragsFiles(e)) return;
      e.preventDefault();
      addFiles(e.dataTransfer.files);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !opened) return;
      if (menuOpen()) {
        closeMenu();
        mTrigger.focus();
        return;
      }
      close();
    });

    // ข้อความต้อนรับ + ชิปคำถามตัวอย่างในกล่องแชต
    addBubble("ai", "สวัสดีครับ ผมเป็นผู้ช่วย AI ข้อมูลรัฐ ถามได้เลยครับ", false, "hand");

    var msgsContainer = panel.querySelector("#mdai-msgs");
    var sug = el(
      '<div class="mdai-suggestions" id="mdai-sug">' +
        '<button type="button" class="mdai-chip" data-q="ครม. และรัฐมนตรีปัจจุบันมีใครบ้าง?"><svg class="mdico"><use href="#i-landmark"></use></svg> ครม. ปัจจุบัน</button>' +
        '<button type="button" class="mdai-chip" data-q="ค้นหา ส.ส. รายเขต และพรรคการเมือง"><svg class="mdico"><use href="#i-users"></use></svg> ค้นหา ส.ส.</button>' +
        '<button type="button" class="mdai-chip" data-q="โครงสร้างหน่วยงาน 20 กระทรวง 147 กรม"><svg class="mdico"><use href="#i-folder-open"></use></svg> 20 กระทรวง</button>' +
        '<button type="button" class="mdai-chip" data-q="สถิติงบประมาณรายจ่ายประจำปี 2568 เป็นอย่างไร?"><svg class="mdico"><use href="#i-chart-column"></use></svg> งบประมาณ 68</button>' +
        '<button type="button" class="mdai-chip" data-q="กระทรวง อว. มีหน้าที่อะไรบ้าง?"><svg class="mdico"><use href="#i-microscope"></use></svg> หน้าที่กระทรวง อว.</button>' +
      '</div>'
    );
    msgsContainer.appendChild(sug);
    sug.addEventListener("click", function (e) {
      var chip = e.target.closest(".mdai-chip");
      if (!chip) return;
      var q = chip.getAttribute("data-q");
      if (q) {
        sug.remove();
        send(q);
      }
    });

    if (!tucked) startTypewriter(1200);

    window._mdai_startTypewriter = startTypewriter;
    window._mdai_stopTypewriter = stopTypewriter;
  }

  // ---------- ไฟล์แนบ ----------
  // อ่านไฟล์ในเบราว์เซอร์ทั้งหมด แล้วส่งไปกับคำถามเป็น JSON ก้อนเดียว — ไม่มีที่เก็บไฟล์ และ proxy ไม่ต้องแก้
  //   รูป            → ย่อเป็น JPEG ส่งเป็น image_url (Gemini เท่านั้น)
  //   PDF / ข้อความ  → ดึงตัวหนังสือออกมาต่อท้ายคำถาม
  var FILE_ACCEPT = "image/*,text/*,.pdf,.md,.csv,.tsv,.json,.xml";
  var MAX_FILES = 5;
  var MAX_BYTES = 20 * 1048576;
  var TOTAL_CHARS = 120000;  // ตัวอักษรรวมทุกไฟล์ในคำขอเดียว (รายงานไทยราว 35 หน้า)
  var THAI_TOKENS = 7000;    // ไฟล์ยาวกว่านี้ให้ Gemini อ่าน — ThaiLLM ต้องเหลือที่ให้คำสั่งระบบ คำตอบ และคำถามถัด ๆ ไป
  var IMAGE_PIXELS = 2e6;    // ย่อรูปให้ไม่เกิน ~2 ล้านพิกเซล (ภาพหน้าจอ 1920×1080 แทบไม่ถูกย่อ)
  var IMAGE_CHARS = 75e4;    // ความยาวรูปหลังเข้ารหัส — 5 รูป + ข้อความไฟล์ต้องไม่เกิน 4.5 MB ที่ Vercel รับต่อคำขอ (Gemini ไปทาง GEMINI_URL)
  var PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/";
  var WAIT_READING = "รออ่านไฟล์ให้เสร็จก่อน";
  var NOT_READABLE = "อ่านไฟล์ชนิดนี้ไม่ได้ รับเฉพาะรูป PDF และไฟล์ข้อความ";

  // ไอคอน Lucide (ISC) — ชุดกลาง js/icons.js มีไม่ครบและสร้างอัตโนมัติ จึงฝังไว้ที่นี่
  function ico(paths) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + "</svg>"
    );
  }
  var ICO_CLIP = ico('<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>');
  var ICO_RETRY = ico('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>');
  var ICO_X = ico('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>');
  var SHEET = '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>';
  var SHEET_TEXT = ico(SHEET + '<path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>');
  var ICO_KIND = {
    image: ico('<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>'),
    document: SHEET_TEXT,
    pdf: SHEET_TEXT + "<b>PDF</b>",
    file: ico(SHEET),
  };

  var pending = [];      // ไฟล์ที่อยู่ในช่องพิมพ์ ยังไม่ส่ง
  var fileErr = "";      // คำเตือนตัวแดงใต้รายการไฟล์
  var fileSeq = 0;
  var modelBefore = "";  // รุ่นที่ผู้ใช้เลือกไว้ก่อนเราสลับเป็น Gemini ให้ (คืนเมื่อเอาไฟล์ออก)
  var paintModel = null; // build() จะกำหนดให้ ใช้วาดปุ่ม/เมนูโมเดลใหม่
  var imageQueue = Promise.resolve(); // ย่อรูปทีละรูป — รูปจากมือถือใหญ่ เปิดพร้อมกันหลายรูปแล้วแรมเต็ม

  function readsFiles(id) {
    return MODELS.some(function (m) { return m.id === id && m.files; });
  }

  // ชนิดไฟล์ ("" = อ่านไม่ได้) — document/file ต่างกันแค่สีและไอคอน
  function kindOf(f) {
    var n = String(f.name || "").toLowerCase();
    if (/^image\//.test(f.type) || /\.(png|jpe?g|gif|webp|bmp|svg|avif|heic|heif)$/.test(n)) return "image";
    if (f.type === "application/pdf" || /\.pdf$/.test(n)) return "pdf";
    if (/\.(txt|md)$/.test(n)) return "document";
    if (/\.(csv|tsv|json|xml)$/.test(n) || /^text\//.test(f.type)) return "file";
    return "";
  }

  function sizeOf(b) {
    if (b < 1024) return b + " B";
    if (b < 1048576) return Math.round(b / 1024) + " KB";
    return (b / 1048576).toFixed(1) + " MB";
  }

  // ประมาณโทเคนของ ThaiLLM (เทียบกับ proxy จริง 12 ธ.ค. 69: ตาราง 8,000 ตัวอักษร = 6,064 โทเคน)
  // ตัวเลข เครื่องหมาย และช่องว่าง นับตัวละโทเคน
  function tokensOf(s) {
    var th = (s.match(/[\u0E00-\u0E7F]/g) || []).length;
    var en = (s.match(/[A-Za-z]/g) || []).length;
    return Math.ceil(th * 0.6 + en * 0.35 + (s.length - th - en));
  }

  // ข้อผิดพลาดที่เขียนให้ผู้ใช้อ่าน · again = กดลองใหม่แล้วมีโอกาสสำเร็จ (ไม่งั้นไม่โชว์ปุ่มลองใหม่)
  function shownError(text, again) {
    var e = new Error(text);
    e.shown = true;
    e.again = !!again;
    return e;
  }

  function readBuffer(it) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onprogress = function (e) {
        if (it.kind !== "pdf" && e.lengthComputable && e.total) progress(it, e.loaded / e.total);
      };
      r.onload = function () { ok(r.result); };
      r.onerror = function () { no(shownError("อ่านไฟล์ไม่สำเร็จ", true)); };
      r.readAsArrayBuffer(it.file);
    });
  }

  function decodeText(buf) {
    var b = new Uint8Array(buf);
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(buf);
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(buf);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(buf);
    } catch (err) {
      return new TextDecoder("windows-874").decode(buf); // CSV ของหน่วยงานไทยจำนวนมากยังเป็นรหัสนี้
    }
  }

  // ตัดให้พอดีที่เหลือ โดยตัดที่ท้ายบรรทัด — ตัดกลางตัวเลขแล้ว AI จะอ่าน 4242 เป็น 42
  function cutText(s, room) {
    if (s.length <= room) return s;
    var at = s.lastIndexOf("\n", room);
    return s.slice(0, at > room * 0.8 ? at : room);
  }

  // ฟอนต์ไทยรุ่นเก่าใน PDF เก็บสระ/วรรณยุกต์ที่ขยับตำแหน่งไว้ที่ U+F700–F71A → แปลงกลับเป็นตัวปกติ
  var THAI_PUA =
    "\u0E10\u0E34\u0E35\u0E36\u0E37\u0E48\u0E49\u0E4A\u0E4B\u0E4C\u0E48\u0E49\u0E4A\u0E4B\u0E4C" +
    "\u0E0D\u0E31\u0E4D\u0E47\u0E48\u0E49\u0E4A\u0E4B\u0E4C\u0E38\u0E39\u0E3A";
  function fixThaiPdf(s) {
    return s
      .replace(/[\uF700-\uF71A]/g, function (c) { return THAI_PUA.charAt(c.charCodeAt(0) - 0xf700); })
      .replace(/[\u0E4D\u0E33]([\u0E48-\u0E4B]?)\u0E32/g, "$1\u0E33"); // สระอำที่แตกเป็นสองตัว ("ทำา") → ตัวเดียว
  }

  var pdfJs = null, pdfTries = 0;
  function loadPdfJs() {
    if (!pdfJs) {
      // โหลดเฉพาะตอนมีคนแนบ PDF · ?r= กันเบราว์เซอร์จำผล "โหลดไม่ขึ้น" ไว้ตอนกดลองใหม่
      pdfJs = import(PDFJS + "pdf.min.mjs" + (pdfTries++ ? "?r=" + pdfTries : "")).then(function (lib) {
        lib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
        return lib;
      });
      pdfJs.catch(function () { pdfJs = null; });
    }
    return pdfJs;
  }

  function readPdf(it, buf) {
    return loadPdfJs()
      .catch(function () { throw shownError("โหลดตัวอ่าน PDF ไม่ขึ้น", true); })
      .then(function (lib) {
        var task = lib.getDocument({ data: buf, isEvalSupported: false });
        return task.promise
          .catch(function (e) {
            if (e && e.name === "PasswordException") throw shownError("PDF นี้ติดรหัสผ่าน");
            if (e && e.name === "InvalidPDFException") throw shownError("เปิด PDF นี้ไม่ได้ ไฟล์อาจเสีย");
            throw e;
          })
          .then(function (doc) {
            var text = "", n = 0;
            function next() {
              if (it.gone || n >= doc.numPages || text.length >= TOTAL_CHARS) {
                return { text: fixThaiPdf(text), read: n, pages: doc.numPages };
              }
              return doc.getPage(++n)
                .then(function (p) { return p.getTextContent(); })
                .then(function (c) {
                  c.items.forEach(function (s) { text += s.str + (s.hasEOL ? "\n" : ""); });
                  text += "\n";
                  progress(it, n / doc.numPages);
                  return next();
                });
            }
            return next();
          })
          .finally(function () { task.destroy(); });
      });
  }

  function loadImage(it) {
    var url = URL.createObjectURL(it.file);
    return new Promise(function (ok, no) {
      var im = new Image();
      im.onload = function () { ok(im); };
      im.onerror = function () { no(shownError("เปิดรูปนี้ไม่ได้ ลองบันทึกเป็น JPG หรือ PNG")); };
      im.src = url;
    })
      .then(function (im) {
        var w = im.naturalWidth || 1000, h = im.naturalHeight || 1000;
        var k = Math.min(1, Math.sqrt(IMAGE_PIXELS / (w * h)));
        var c = document.createElement("canvas"), out;
        do {
          c.width = Math.max(1, Math.round(w * k));
          c.height = Math.max(1, Math.round(h * k));
          var g = c.getContext("2d");
          g.fillStyle = "#fff"; // JPEG ไม่มีพื้นโปร่งใส ไม่รองขาวไว้จะกลายเป็นสีดำ
          g.fillRect(0, 0, c.width, c.height);
          g.drawImage(im, 0, 0, c.width, c.height);
          out = c.toDataURL("image/jpeg", 0.85);
          k *= 0.75;
        } while (out.length > IMAGE_CHARS);
        it.image = out;
      })
      .finally(function () { URL.revokeObjectURL(url); });
  }

  // อ่านไฟล์หนึ่งไฟล์ → ได้ it.image หรือ it.text (+ it.info ถ้าใช้ได้แค่บางส่วน)
  function loadFile(it) {
    if (!it.kind) throw shownError(NOT_READABLE);
    if (it.size > MAX_BYTES) throw shownError("ไฟล์ใหญ่เกิน 20 MB");
    if (it.kind === "image") return loadImage(it);
    return readBuffer(it)
      .then(function (buf) {
        return it.kind === "pdf" ? readPdf(it, buf) : { text: decodeText(buf) };
      })
      .then(function (r) {
        var all = r.text.trim();
        if (it.kind === "pdf") {
          // PDF ที่สแกนมามีแต่รูป (บางแอปแปะลายน้ำสั้น ๆ ไว้ทุกหน้า) → เฉลี่ยไม่ถึง 25 ตัวต่อหน้า ถือว่าไม่มีข้อความ
          if (all.replace(/\s/g, "").length < 25 * r.read) throw shownError("PDF นี้เป็นภาพสแกน ไม่มีตัวหนังสือ ลองแคปหน้าจอแล้วแนบเป็นรูปแทน");
        } else if (all.indexOf("\u0000") !== -1) throw shownError(NOT_READABLE);
        if (!all) throw shownError("ไฟล์นี้ว่างเปล่า");

        var room = TOTAL_CHARS;
        pending.forEach(function (x) { if (x !== it) room -= (x.text || "").length; });
        if (room < 1000) throw shownError("ตัวหนังสือรวมกันยาวเกินไปแล้ว เอาไฟล์อื่นออกก่อน", true);
        it.text = cutText(all, room);
        it.tokens = tokensOf(it.text);
        it.info =
          r.read < r.pages ? "อ่าน " + r.read + " จาก " + r.pages + " หน้า"
          : it.text.length < all.length ? "ใช้เฉพาะช่วงต้น"
          : "";
      });
  }

  function progress(it, pct) {
    it.pct = pct;
    if (!it.gone) paintFile(it.li, it);
  }

  function readFile(it) {
    it.status = "reading";
    it.pct = 0;
    paintFile(it.li, it);
    function job() {
      if (it.gone) return;
      return Promise.resolve(it).then(loadFile)
        .then(
          function () { it.status = "ready"; },
          function (err) {
            var shown = err && err.shown;
            it.status = "error";
            it.err = shown ? err.message : "อ่านไฟล์ไม่สำเร็จ";
            it.again = !shown || err.again;
          }
        )
        .then(function () {
          if (it.gone) return;
          if (fileErr === WAIT_READING) fileErr = "";
          paintFile(it.li, it);
          syncModel();
        });
    }
    if (it.kind === "image") imageQueue = imageQueue.then(job, job);
    else job();
  }

  // ---- การ์ดไฟล์ (editable = อยู่ในช่องพิมพ์ มีปุ่มลองใหม่/เอาออก) ----
  function fileCard(it, editable) {
    var kind = it.kind || "file", id = "mdai-fn" + ++fileSeq;
    var li = el(
      '<li class="mdai-file" data-kind="' + kind + '">' +
        '<span class="mdai-ftile" aria-hidden="true">' + ICO_KIND[kind] + "</span>" +
        '<div class="mdai-fbody"><div class="mdai-fname" id="' + id + '" translate="no"></div><div class="mdai-fsub"></div></div>' +
        (editable
          ? '<button type="button" class="mdai-fbtn" data-act="retry" aria-label="ลองใหม่" title="ลองใหม่" aria-describedby="' + id + '">' + ICO_RETRY + "</button>" +
            '<button type="button" class="mdai-fbtn" data-act="remove" aria-label="เอาออก" title="เอาออก" aria-describedby="' + id + '">' + ICO_X + "</button>" +
            '<span class="mdai-fbar" aria-hidden="true"><i></i></span>'
          : "") +
      "</li>"
    );
    var name = li.querySelector(".mdai-fname");
    name.textContent = name.title = it.name;
    li.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (!b) return;
      fileErr = "";
      if (b.getAttribute("data-act") === "retry") readFile(it);
      else detach(it);
      syncModel();
    });
    if (it.status) paintFile(li, it);
    return li;
  }

  function paintFile(li, it) {
    var sub = li.querySelector(".mdai-fsub");
    li.setAttribute("data-status", it.status);
    if (it.status === "error") sub.setAttribute("role", "alert");
    else sub.removeAttribute("role");
    sub.textContent =
      it.status === "error" ? it.err
      : it.status === "ready" ? sizeOf(it.size) + (it.info ? " · " + it.info : "")
      : it.pct ? "อ่านแล้ว " + Math.round(it.pct * 100) + "%"
      : "กำลังอ่าน…";
    var bar = li.querySelector(".mdai-fbar i"), again = li.querySelector('[data-act="retry"]');
    if (bar) bar.style.transform = "scaleX(" + (it.pct || 0) + ")";
    if (again) again.style.display = it.status === "error" && it.again ? "" : "none";
    var tile = li.querySelector(".mdai-ftile");
    if (it.image && tile.tagName !== "IMG") {
      var im = document.createElement("img");
      im.className = "mdai-ftile";
      im.alt = "";
      im.src = it.image;
      li.replaceChild(im, tile);
    }
  }

  function addFiles(list) {
    fileErr = "";
    for (var i = 0; i < list.length; i++) {
      if (pending.length >= MAX_FILES) {
        fileErr = "แนบได้ครั้งละไม่เกิน " + MAX_FILES + " ไฟล์";
        break;
      }
      attach({ file: list[i], name: list[i].name, size: list[i].size, kind: kindOf(list[i]) });
    }
    syncModel();
  }

  function attach(it) {
    var box = document.getElementById("mdai-files");
    it.li = fileCard(it, true);
    pending.push(it);
    box.appendChild(it.li);
    box.scrollTop = box.scrollHeight;
    if (it.status !== "ready") readFile(it); // ready = ไฟล์ที่คืนมาหลังส่งไม่สำเร็จ ไม่ต้องอ่านซ้ำ
  }

  function detach(it) {
    it.gone = true;
    pending = pending.filter(function (x) { return x !== it; });
    it.li.remove();
    document.getElementById("mdai-attach").focus();
  }

  // ไฟล์ที่รอส่งต้องให้ Gemini อ่านไหม: "image" | "long" | ""
  function needGemini() {
    var image = false, tokens = 0;
    pending.forEach(function (it) {
      if (it.status === "error") return;
      if (it.kind === "image") image = true;
      tokens += it.tokens || 0;
    });
    return image ? "image" : tokens > THAI_TOKENS ? "long" : "";
  }

  // สลับเป็น Gemini เมื่อรุ่นที่เลือกไว้อ่านไฟล์ไม่ได้ และคืนให้เมื่อเอาไฟล์ออก (ไม่จำลงเครื่อง) + วาดข้อความใต้รายการไฟล์
  function syncModel() {
    var why = needGemini();
    if (why && !readsFiles(model)) {
      modelBefore = model;
      model = FILE_MODEL;
    } else if (!why && modelBefore) {
      model = modelBefore;
      modelBefore = "";
    }
    if (paintModel) paintModel();

    var msg = document.getElementById("mdai-fmsg");
    msg.className = fileErr ? "err" : "";
    msg.textContent =
      fileErr ||
      (!modelBefore ? ""
        : why === "image" ? "ThaiLLM อ่านรูปไม่ได้ เลยสลับเป็น Gemini (Google) ให้แล้ว"
        : "ไฟล์ยาวเกินที่ ThaiLLM อ่านไหว เลยสลับเป็น Gemini (Google) ให้แล้ว");
    document.getElementById("mdai-fhint").style.display = pending.length ? "" : "none";
  }

  // กดส่งจากช่องพิมพ์: ไฟล์ต้องพร้อมทุกไฟล์ก่อน แล้วค่อยส่งไปพร้อมคำถาม (พิมพ์คำถามหรือไม่ก็ได้)
  function submit(text) {
    if (busy) return;
    var waiting = false, broken = false;
    pending.forEach(function (it) {
      if (it.status === "reading") waiting = true;
      if (it.status === "error") broken = true;
    });
    fileErr = waiting ? WAIT_READING : broken ? "มีไฟล์ที่อ่านไม่ได้ เอาออกก่อนแล้วค่อยส่ง" : "";
    if (fileErr || (!text.trim() && !pending.length)) return syncModel();
    var files = pending, before = modelBefore;
    pending = [];
    modelBefore = ""; // อยู่ที่ Gemini ต่อ จะได้ถามต่อเรื่องไฟล์เดิมได้ จนกว่าผู้ใช้จะเปลี่ยนเอง
    files.forEach(function (it) { it.li.remove(); });
    syncModel();
    var ctx = pendingCtx;
    pendingCtx = "";
    send(text, files, before, ctx);
  }

  // ---------- การทำงาน ----------
  function toggle() {
    opened ? close() : open();
  }

  function placePanel() {
    var p = document.getElementById("mdai-panel");
    if (!p) return;
    if (window.innerWidth <= 480) {
      p.style.left = p.style.right = p.style.top = p.style.bottom = "";
      return;
    }
    var fab = document.getElementById("mdai-fab");
    var r = fab ? fab.getBoundingClientRect() : null;
    if (!r || (!r.width && !r.height)) {
      var dock = document.getElementById("gem-ai-bar");
      var dr = dock ? dock.getBoundingClientRect() : null;
      r = (dr && (dr.width || dr.height))
        ? dr
        : { left: window.innerWidth - 180, right: window.innerWidth - 18, top: window.innerHeight - 80, bottom: window.innerHeight - 20, width: 160 };
    }
    var W = window.innerWidth, H = window.innerHeight;
    var pw = Math.min(380, W - 36), ph = Math.min(560, H * 0.7);

    if (r.left + r.width / 2 < W / 2) {
      p.style.left = Math.max(10, Math.min(r.left, W - pw - 10)) + "px";
      p.style.right = "auto";
    } else {
      p.style.right = Math.max(10, W - r.right) + "px";
      p.style.left = "auto";
    }
    if (r.top - ph - 12 >= 10) {
      p.style.bottom = (H - r.top + 12) + "px";
      p.style.top = "auto";
    } else {
      p.style.top = Math.min(r.bottom + 12, H - ph - 10) + "px";
      p.style.bottom = "auto";
    }
  }

  function open() {
    opened = true;
    var root = document.getElementById("mdai-root");
    if (root) root.classList.add("mdai-open");
    if (window._mdai_stopTypewriter) window._mdai_stopTypewriter();
    var p = document.getElementById("mdai-panel");
    placePanel();
    p.classList.add("mdai-show");
    document.getElementById("mdai-input").focus();
  }

  function close() {
    opened = false;
    pendingCtx = "";
    var root = document.getElementById("mdai-root");
    if (root) root.classList.remove("mdai-open");
    document.getElementById("mdai-panel").classList.remove("mdai-show");
    if (window._mdai_startTypewriter) window._mdai_startTypewriter(500);
  }

  // ---- markdown เบา ๆ สำหรับคำตอบของโมเดล ----
  // สร้างด้วย createElement/textContent ล้วน ไม่ใช้ innerHTML กับข้อความจากโมเดล
  // รองรับ: `โค้ด` · **ตัวหนา** · *ตัวเอียง* · [ข้อความ](ลิงก์) · หัวข้อ # · รายการ - / *
  var MD_INLINE =
    /`([^`\n]+)`|\*\*([^\n]+?)\*\*|__([^\n]+?)__|\[([^\]\n]+)\]\(([^)\s]+)\)|\*([^*\n]+?)\*|_([^_\n]+?)_/g;

  function mdInline(text, parent, depth) {
    var re = new RegExp(MD_INLINE.source, "g");
    var last = 0;
    var m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) {
        parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      }
      if (m[1] !== undefined) {
        var code = document.createElement("code");
        code.textContent = m[1];
        parent.appendChild(code);
      } else if (m[2] !== undefined || m[3] !== undefined) {
        var strong = document.createElement("strong");
        mdFill(strong, m[2] !== undefined ? m[2] : m[3], depth);
        parent.appendChild(strong);
      } else if (m[4] !== undefined) {
        // ยอมเฉพาะ http/https — กัน javascript: และ data: ที่โมเดลอาจแต่งขึ้นมา
        if (/^https?:\/\//i.test(m[5])) {
          var a = document.createElement("a");
          a.href = m[5];
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = m[4];
          parent.appendChild(a);
        } else {
          parent.appendChild(document.createTextNode(m[0]));
        }
      } else {
        var em = document.createElement("em");
        mdFill(em, m[6] !== undefined ? m[6] : m[7], depth);
        parent.appendChild(em);
      }
      last = re.lastIndex;
    }
    if (last < text.length) {
      parent.appendChild(document.createTextNode(text.slice(last)));
    }
  }

  // กันวนไม่จบถ้าเจอเครื่องหมายซ้อนกันแปลก ๆ
  function mdFill(parent, text, depth) {
    if ((depth || 0) >= 4) parent.appendChild(document.createTextNode(text));
    else mdInline(text, parent, (depth || 0) + 1);
  }

  function mdRender(text) {
    var frag = document.createDocumentFragment();
    var lines = String(text).split("\n");
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var head = /^\s{0,3}(#{1,6})\s+(.*)$/.exec(line);
      if (head) {
        var h = document.createElement("strong");
        mdFill(h, head[2], 0);
        frag.appendChild(h);
      } else {
        var bullet = /^(\s*)[*+-]\s+(.*)$/.exec(line);
        if (bullet) line = bullet[1] + "• " + bullet[2];
        else if (/^\s*([-*_])\1{2,}\s*$/.test(line)) line = ""; // เส้นคั่น ---
        mdFill(frag, line, 0);
      }
      // กล่องแชตเป็น white-space:pre-wrap อยู่แล้ว ใส่ \n กลับไปตรง ๆ ได้
      if (i < lines.length - 1) frag.appendChild(document.createTextNode("\n"));
    }
    return frag;
  }

  function addBubble(who, text, isErr, icon) {
    var msgs = document.getElementById("mdai-msgs");
    var row = document.createElement("div");
    row.className = "mdai-row " + (who === "me" ? "me" : "ai");
    var b = document.createElement("div");
    b.className = "mdai-bubble" + (isErr ? " err" : "");
    if (icon) {
      var ic = document.createElement("span");
      ic.innerHTML = typeof MDICO === "function" ? MDICO(icon) : "";
      b.appendChild(ic);
      b.appendChild(document.createTextNode(" "));
    }
    // ข้อความที่ผู้ใช้พิมพ์/คำตอบของ AI ห้ามระบบสลับภาษา (js/i18n.js) ไปแก้
    // (ข้อความของเว็บเอง — คำทักทายที่มีไอคอน และข้อความแจ้งข้อผิดพลาด — ยังแปลได้)
    if (!isErr && !icon) b.setAttribute("translate", "no");
    if (who !== "me" && !isErr) b.appendChild(mdRender(text));
    else b.appendChild(document.createTextNode(text));
    row.appendChild(b);
    msgs.appendChild(row);
    msgs.scrollTop = msgs.scrollHeight;
    return b;
  }

  // แยกเหตุผลในบล็อก <think>…</think> ออกจากคำตอบ (ThaiLLM ส่งมาแบบนี้)
  function splitThink(raw) {
    var think = "";
    var text = String(raw || "").replace(
      /<think>([\s\S]*?)(<\/think>|$)/g,
      function (_m, inner) {
        think += inner;
        return "";
      }
    );
    return { think: think.trim(), text: text };
  }

  var ICO_SPARK =
    '<svg class="mdai-think-spark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>';
  var ICO_CHEV_SM =
    '<svg class="mdai-think-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M6 9l6 6 6-6"/></svg>';

  var thinkStart = 0;

  function showThinking() {
    thinkStart = Date.now();
    var msgs = document.getElementById("mdai-msgs");
    var box = document.createElement("div");
    box.className = "mdai-think";
    box.id = "mdai-think-row";
    box.setAttribute("data-open", "0");
    box.innerHTML =
      '<button type="button" class="mdai-think-btn" aria-expanded="false">' +
      ICO_SPARK +
      '<span class="mdai-think-label mdai-think-live">กำลังคิด…</span></button>' +
      '<div class="mdai-think-body"><div><div class="mdai-think-text"></div></div></div>';
    msgs.appendChild(box);
  }

  // จบการคิด: ถ้าไม่มีเหตุผลให้โชว์ ก็เอาแถบออกไปเลย
  function settleThinking(think) {
    var box = document.getElementById("mdai-think-row");
    if (!box) return;
    if (!think) {
      box.remove();
      return;
    }
    var secs = Math.max(1, Math.round((Date.now() - thinkStart) / 1000));
    var label = box.querySelector(".mdai-think-label");
    label.className = "mdai-think-label mdai-think-done";
    label.textContent = "คิดอยู่ " + secs + " วินาที";

    var btn = box.querySelector(".mdai-think-btn");
    btn.insertAdjacentHTML("beforeend", ICO_CHEV_SM);
    box.querySelector(".mdai-think-text").textContent = think;
    box.id = "";
    box.setAttribute("data-ready", "1");
    btn.addEventListener("click", function () {
      var open = box.getAttribute("data-open") === "1";
      box.setAttribute("data-open", open ? "0" : "1");
      btn.setAttribute("aria-expanded", open ? "false" : "true");
    });
  }

  function showTyping() {
    var msgs = document.getElementById("mdai-msgs");
    var row = document.createElement("div");
    row.className = "mdai-row ai";
    row.id = "mdai-typing-row";
    row.innerHTML = '<div class="mdai-bubble"><div class="mdai-typing"><i></i><i></i><i></i></div></div>';
    msgs.appendChild(row);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function hideTyping() {
    var r = document.getElementById("mdai-typing-row");
    if (r) r.remove();
  }

  // ประวัติเก็บไฟล์ไว้เป็นชิ้น (m.files) แล้วค่อยแปลงเป็นข้อความ/รูปตอนส่ง เพราะแต่ละรุ่นรับได้ไม่เท่ากัน
  // ไล่จากข้อความล่าสุดย้อนขึ้นไป ไฟล์ใหม่ได้ที่ก่อน ไฟล์ที่ใส่ไม่พอก็บอก AI ตรง ๆ ว่าไม่ได้ส่งให้ จะได้ไม่เดา
  function buildPayload(maxTokens, tail) {
    var recent = messages.slice(-12).reverse(); // proxy ใช้แค่ 12 ข้อความท้าย
    var gemini = readsFiles(model);
    var images = gemini ? MAX_FILES : 0;
    var room = TOTAL_CHARS;
    if (!gemini) {
      room = 14384 - maxTokens; // ThaiLLM รับทั้งคำขอ 16,384 โทเคน หักคำสั่งระบบ ~2,000
      recent.forEach(function (m) {
        room -= tokensOf(m.content);
        if (m.context) room -= tokensOf(m.context) + 60;
      });
    }
    return recent.map(function (m, i) {
      var text = m.content, pics = [];
      if (m.context) {
        text += "\n\n[ข้อมูลจากหน้าเว็บที่ผู้ใช้กำลังดู — ยึดตัวเลขและรายชื่อนี้ในการวิเคราะห์ ห้ามแต่งข้อเท็จจริงหรือประวัติบุคคลเพิ่มเติม]\n" + m.context;
      }
      (m.files || []).forEach(function (f) {
        var cost = f.image ? 0 : gemini ? f.text.length : f.tokens;
        var fits = f.image ? images > 0 : cost <= room;
        if (!fits) {
          text += "\n\n[ไฟล์แนบ: " + f.name + " — ระบบไม่ได้ส่งเนื้อหาไฟล์นี้มาให้]";
        } else if (f.image) {
          images--;
          text += "\n\n[รูปแนบ: " + f.name + "]";
          pics.push({ type: "image_url", image_url: { url: f.image } });
        } else {
          room -= cost;
          text += "\n\n[เนื้อหาจากไฟล์แนบ: " + f.name + (f.info ? " — " + f.info : "") + ']\n"""\n' + f.text + '\n"""';
        }
      });
      if (i === 0) text += tail;
      return { role: m.role, content: pics.length ? [{ type: "text", text: text }].concat(pics) : text };
    }).reverse();
  }

  // Gemini ตอบ 503 "คนใช้เยอะ" เป็นช่วง ๆ (วัด 12 ธ.ค. 69: ราวครึ่งหนึ่งของคำขอ) ส่วนรุ่น "ล่าสุด" มักค้างจนหมดเวลา
  // → ลองใหม่ให้เองด้วย FILE_MODEL ไม่เกิน 2 ครั้ง และไม่เริ่มรอบใหม่ถ้ารอมาเกิน 35 วินาทีแล้ว
  function logExternalAi(modelName, body, ms, statusCode, isErr, replyPreview) {
    try {
      if (location.protocol === "file:") return Promise.resolve(null);
      var q = "";
      var msgs = Array.isArray(body.messages) ? body.messages : [];
      for (var i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i] && msgs[i].role === "user") {
          q = typeof msgs[i].content === "string" ? msgs[i].content : "";
          break;
        }
      }
      return fetch(ANALYTICS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          type: "ai",
          model: modelName,
          question: q.slice(0, 220),
          reply_preview: String(replyPreview || "").slice(0, 300),
          page_path: location.pathname || "/",
          response_ms: ms,
          status_code: statusCode,
          is_error: !!isErr
        })
      }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) { return d && d.id ? d.id : null; }).catch(function () { return null; });
    } catch (_) { return Promise.resolve(null); }
  }

  function addFeedbackBar(bubble, logIdPromise, en) {
    if (!bubble || location.protocol === "file:") return;
    Promise.resolve(logIdPromise).then(function (logId) {
      if (!logId) return;
      var bar = document.createElement("div");
      bar.className = "mdai-fb-bar";
      bar.setAttribute("translate", "no");
      var up = document.createElement("button");
      up.type = "button"; up.className = "mdai-fb-btn"; up.textContent = "👍";
      up.title = en ? "Helpful answer" : "คำตอบมีประโยชน์";
      var down = document.createElement("button");
      down.type = "button"; down.className = "mdai-fb-btn"; down.textContent = "👎";
      down.title = en ? "Needs improvement" : "คำตอบไม่ตรง / ควรปรับปรุง";
      var note = document.createElement("span");
      note.className = "mdai-fb-msg";
      function vote(val, btn) {
        up.disabled = true; down.disabled = true;
        btn.classList.add("active");
        note.textContent = en ? "Thanks for your feedback" : "ขอบคุณสำหรับคำติชมครับ";
        fetch(ANALYTICS_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: JSON.stringify({ type: "ai_feedback", log_id: logId, feedback: val })
        }).catch(function () {});
      }
      up.addEventListener("click", function () { vote(1, up); });
      down.addEventListener("click", function () { vote(-1, down); });
      bar.appendChild(up); bar.appendChild(down); bar.appendChild(note);
      bubble.appendChild(bar);
    });
  }

  function callProxy(body, tries) {
    var isGemini = /^gemini/.test(body.model);
    var t0 = Date.now();
    body.page_path = location.pathname || "/";
    return fetch(isGemini ? GEMINI_URL : PROXY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(function (r) {
      return r.text().then(function (raw) {
        var data = null;
        try { data = JSON.parse(raw); } catch (err) {} // หมดเวลาที่ Netlify จะได้หน้า HTML ไม่ใช่ JSON
        if (!isGemini) { var rp = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || ""; var lp = logExternalAi(body.model, body, Date.now() - t0, r.status, !(r.ok && data), splitThink(rp).text); if (data) data._extLogPromise = lp; }
        if (r.ok && data) return data;
        if (r.status < 502 || r.status > 504 || !readsFiles(body.model)) {
          throw new Error((data && data.error) || "HTTP " + r.status);
        }
        if (tries >= 2 || Date.now() - thinkStart > 35000) {
          throw shownError("Gemini ยังไม่ตอบ คนอาจใช้เยอะอยู่ ลองส่งอีกครั้งในอีกสักครู่ครับ");
        }
        if (model === body.model && model !== FILE_MODEL) {
          model = FILE_MODEL; // ให้ชื่อรุ่นในช่องพิมพ์ตรงกับตัวที่ตอบจริง
          syncModel();
        }
        body.model = FILE_MODEL;
        document.querySelector("#mdai-think-row .mdai-think-label").textContent = "ยังไม่ตอบ กำลังลองใหม่ด้วย Gemini 3.6 Flash…";
        return new Promise(function (ok) { setTimeout(ok, tries ? 5000 : 2000); })
          .then(function () { return callProxy(body, tries + 1); });
      });
    });
  }

  // ---------- กันตัวเลขผลเลือกตั้งที่โมเดลแต่งเอง ----------
  // ทดสอบ 18 ธ.ค. 69: ThaiLLM 8B ใส่จำนวนผู้มีสิทธิ/ส่วนต่างคะแนนที่ไม่มีในข้อมูล แม้สั่งห้ามแล้ว
  // → สั่งย้ำในคำขอ และเทียบตัวเลขในคำตอบกับข้อมูลที่ส่งไปจริง ตัวไหนไม่มีให้ขึ้นหมายเหตุใต้คำตอบ
  var ELECTION_RE = /เลือกตั้ง|คะแนน|ผู้มาใช้สิทธิ|ผู้มีสิทธิ|บัตรเสีย|บัตรดี|โหวตโน|ไม่ประสงค์ลงคะแนน|election|\bvot(?:e|es|er|ers|ing)\b|turnout|ballot/i;
  var FIGURE_RULE =
    "\n\n(กติกาตัวเลข: ใช้เฉพาะตัวเลขที่อยู่ในข้อมูลที่ให้มา ห้ามประมาณหรือคำนวณตัวเลขใหม่ " +
    "ถ้าไม่มีตัวเลขในข้อมูลให้บอกว่าไม่มีข้อมูล แล้วแนะนำให้ดูหน้าผลเลือกตั้งในเว็บนี้)";

  function figuresIn(text) {
    var t = String(text || "").replace(/[๐-๙]/g, function (c) { return c.charCodeAt(0) - 0x0e50; });
    var out = [], re = /\d+(?:,\d{3})*(?:\.\d+)?/g, m;
    while ((m = re.exec(t))) {
      out.push({ raw: m[0], n: m[0].replace(/,/g, ""), pct: /^\s*(?:%|เปอร์เซ็นต์|percent)/i.test(t.slice(re.lastIndex)) });
    }
    return out;
  }

  // ตัวเลขในคำตอบ (4 หลักขึ้นไป ทศนิยม หรือร้อยละ) ที่ไม่มีในข้อมูลที่ส่งไป · ข้ามปี พ.ศ./ค.ศ. · ยอมให้ปัดเศษ
  function unsupportedFigures(reply, source) {
    var known = figuresIn(source), seen = {};
    return figuresIn(reply).filter(function (f) {
      var dot = f.n.indexOf("."), places = dot < 0 ? 0 : f.n.length - dot - 1;
      if (seen[f.n] || !(f.pct || places || f.n.length >= 4)) return false;
      if (!f.pct && /^(?:2[45]\d\d|19\d\d|20\d\d)$/.test(f.raw)) return false;
      seen[f.n] = 1;
      return !known.some(function (k) {
        return +k.n === +f.n || ((places || f.pct) && Math.abs(+k.n - +f.n) <= 0.5 * Math.pow(10, -places) + 1e-9);
      });
    }).map(function (f) { return f.raw + (f.pct ? "%" : ""); });
  }

  function addFigureNote(bubble, figs, en) {
    var list = figs.slice(0, 5).join(" · ") + (figs.length > 5 ? " …" : "");
    var note = document.createElement("div");
    note.className = "mdai-fignote";
    note.textContent = en
      ? "Not found in the data sent to the AI: " + list + ". These may be wrong — please check the election results page."
      : "ตัวเลขที่ไม่พบในข้อมูลที่ส่งให้ AI: " + list + " อาจไม่ถูกต้อง โปรดตรวจกับหน้าผลเลือกตั้งก่อนนำไปใช้";
    bubble.appendChild(note);
    var msgs = document.getElementById("mdai-msgs");
    msgs.scrollTop = msgs.scrollHeight;
  }

  // before = รุ่นที่ผู้ใช้เลือกไว้ก่อนเราสลับให้ (ส่งไฟล์ไม่สำเร็จแล้วผู้ใช้เอาไฟล์ออก จะได้กลับไปรุ่นเดิม)
  // ctx = บริบทข้อมูลจากหน้าเว็บ (ซ่อนจากฟองคำถามฝั่งผู้ใช้ แต่ส่งให้โมเดลใช้อ้างอิง)
  function send(text, files, before, ctx) {
    text = (text || "").trim();
    files = files || [];
    if ((!text && !files.length) || busy) return;

    var sug = document.getElementById("mdai-sug");
    if (sug) sug.remove();

    if (PROXY_URL.indexOf("YOUR-SITE") !== -1) {
      addBubble("ai", "ยังไม่ได้ตั้งค่า PROXY_URL — แก้ในไฟล์ js/ai-chat.js ให้เป็น URL Netlify ของคุณก่อนครับ", true, "settings");
      return;
    }

    var input = document.getElementById("mdai-input");
    input.value = "";
    input.style.height = "auto";
    if (phSync) phSync();
    if (files.length) {
      var row = el('<div class="mdai-row me"><ul class="mdai-files" aria-label="ไฟล์แนบ"></ul></div>');
      files.forEach(function (it) { row.firstChild.appendChild(fileCard(it)); });
      document.getElementById("mdai-msgs").appendChild(row);
    }
    if (text) addBubble("me", text);
    var onlyImages = files.every(function (it) { return it.image; });
    var sent = {
      role: "user",
      content: text || (onlyImages ? "ช่วยอธิบายรูปที่แนบมาให้หน่อย" : "ช่วยสรุปไฟล์ที่แนบมาให้หน่อย"),
      files: files,
      context: ctx ? String(ctx).trim() : "",
    };
    messages.push(sent);

    busy = true;
    document.getElementById("mdai-send").disabled = true;
    showThinking();
    showTyping();

    // เว็บโหมดอังกฤษ (ปุ่ม TH|EN) → ขอให้ตอบเป็นอังกฤษ (ใส่เฉพาะในคำขอรอบนี้ ไม่เก็บลงประวัติ)
    var en = window.MDI18N && MDI18N.lang === "en";
    // คุยเรื่องไฟล์ต้องเผื่อคำตอบยาวขึ้น ไม่งั้นสรุปขาดกลางประโยค (Gemini นับโทเคนตอนคิดรวมด้วย · proxy ให้ไม่เกิน 4096)
    var withFiles = messages.some(function (m) { return m.files && m.files.length; });
    var maxTokens = !withFiles ? MAX_TOKENS : readsFiles(model) ? 4096 : 2048;
    // เรื่องเลือกตั้ง (หรือมีตัวเลขจากหน้าเว็บแนบมา) → ย้ำกติกา และเก็บข้อมูลที่ส่งไว้เทียบตัวเลขในคำตอบ
    var recent = messages.slice(-12);
    var checkFigures = !!sent.context || ELECTION_RE.test(sent.content);
    // ตัวเลขในรูปเทียบไม่ได้
    if (recent.some(function (m) { return (m.files || []).some(function (f) { return f.image; }); })) checkFigures = false;
    var source = recent.filter(function (m) { return m.role === "user"; }).map(function (m) {
      return [m.content, m.context || ""].concat((m.files || []).map(function (f) { return f.text || ""; })).join("\n");
    }).join("\n");
    var payload = buildPayload(maxTokens, (checkFigures ? FIGURE_RULE : "") + (en ? "\n\n(Please reply in English.)" : ""));

    callProxy({ messages: payload, model: model, max_tokens: maxTokens, temperature: TEMPERATURE }, 0)
      .then(function (data) {
        hideTyping();
        var msg = (data.choices && data.choices[0] && data.choices[0].message) || {};
        var split = splitThink(msg.content);
        // บางค่ายส่งเหตุผลมาเป็นฟิลด์แยกแทนที่จะฝังใน <think>
        settleThinking(split.think || String(msg.reasoning_content || "").trim());
        var reply = split.text.trim() || "ขออภัย ไม่ได้รับคำตอบครับ";
        messages.push({ role: "assistant", content: reply });
        var bubble = addBubble("ai", reply);
        var figs = checkFigures ? unsupportedFigures(reply, source) : [];
        if (figs.length) addFigureNote(bubble, figs, en);
        addFeedbackBar(bubble, data._ratthai_log_id || data._extLogPromise, en);
      })
      .catch(function (err) {
        hideTyping();
        settleThinking("");
        var isLocal = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname) || location.protocol === "file:";
        var isNetErr = err && /failed to fetch|networkerror|load failed/i.test(String(err.message || ""));
        if (isLocal && isNetErr) {
          addBubble(
            "ai",
            "ทดสอบในเครื่อง (localhost) ถูกบล็อก CORS เพราะ proxy (md-ai-proxy-nook.netlify.app) อนุญาตเฉพาะโดเมนจริง https://nuttapatchuajeen-hue.github.io ครับ — เมื่อขึ้น GitHub Pages แล้วจะตอบได้ตามปกติ",
            true
          );
        } else {
          addBubble("ai", err.shown ? err.message : "เกิดข้อผิดพลาด: " + err.message, true);
        }
        // ส่งไม่สำเร็จ → คืนไฟล์กับคำถามให้ในช่องพิมพ์ กดส่งซ้ำได้เลย (เว้นแต่ผู้ใช้เริ่มพิมพ์หรือแนบอย่างอื่นไปแล้ว)
        if (files.length && !pending.length && !input.value && messages[messages.length - 1] === sent) {
          messages.pop();
          files.forEach(attach);
          modelBefore = before;
          syncModel();
          input.value = text;
          input.dispatchEvent(new Event("input"));
        }
      })
      .finally(function () {
        busy = false;
        document.getElementById("mdai-send").disabled = false;
      });
  }

  // ---------- API สำหรับหน้าที่ต้องการเปิด/ส่งคำถามเข้าแชตโดยตรง (เช่น Select & Ask) ----------
  window.MDAI = {
    open: open,
    close: close,
    toggle: toggle,
    isOpen: function () { return opened; },
    ask: function (prompt, context) {
      pendingCtx = "";
      if (!opened) open();
      if (prompt) send(String(prompt), [], null, context);
    },
    prefill: function (prompt, context) {
      pendingCtx = context ? String(context).trim() : "";
      if (!opened) open();
      var inp = document.getElementById("mdai-input");
      if (inp) {
        inp.value = prompt || "";
        inp.style.height = "auto";
        inp.style.height = Math.min(inp.scrollHeight, 110) + "px";
        if (phSync) phSync();
        inp.focus();
      }
    }
  };

  // ---------- เริ่มทำงาน ----------
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
})();
