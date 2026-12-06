/* fetch-pao-hist.js — นายก อบจ. ย้อนหลัง 4 รอบ (2547 · 2551 · 2555–57 · 2563) สำหรับปุ่มเลือกรอบในแท็บ "ท้องถิ่น"
   เขียน local/pao-hist.js (window.LOCAL_PAO_HIST) — รอบล่าสุด (2568) ยังมาจาก local/pao.js เหมือนเดิม

   ใช้:  node fetch-pao-hist.js            สร้างจากแคช .local-cache/wiki/ (ดึงเฉพาะหน้าที่ยังไม่มีในแคช)
         node fetch-pao-hist.js --refresh  ดึงหน้าวิกิพีเดียใหม่ทั้งหมด

   แหล่งข้อมูล: วิกิพีเดียภาษาไทย (wikitext ดิบ ?action=raw) ทุกหน้าที่ขึ้นต้นด้วย "การเลือกตั้งนายกองค์การบริหารส่วนจังหวัด" ถึงปี 2563
   - หน้ารวม "...ในประเทศไทย พ.ศ. 2547/2551/2555/2556/2557/2563" = ตารางผู้ชนะทุกจังหวัด + คนที่ได้ตำแหน่งแทนระหว่างวาระ
     (2556 · 2557 · 2563 มีสีพรรคที่หนุนด้วย) · 2551/2556/2557 มีรายการวันเลือกตั้งรายจังหวัด · 2555 เขียนวันไว้ในหมายเหตุ
   - กล่องผลคะแนน {{กล่องการเลือกตั้ง ...}} ทั้งในหน้ารวมและหน้ารายจังหวัด = คะแนนผู้สมัครทุกคน (มีเฉพาะบางจังหวัด)
     แถบ {{bar percent|ชื่อ|{{พรรคX/meta/color}}|%}} ในหัวข้อเดียวกัน = พรรคที่หนุนผู้สมัครแต่ละคน
   รอบ = ช่วงวาระ: จังหวัดที่เลือกตั้งซ่อมกลางวาระ วาระใหม่จะเลื่อนไป (เช่น แพร่ ไม่ได้เลือกปี 2551 แต่เลือกปี 2554)
     จึงนับการเลือกตั้งครั้งแรกในช่วงของรอบ · จังหวัดที่ไม่มีการเลือกตั้งเลยในรอบ = { none } + ชื่อคนที่ดำรงตำแหน่งอยู่
   ⚠ วิกิพีเดียเป็นแหล่งรอง — สคริปต์พิมพ์จุดที่ขัดกันเองให้ตรวจทุกครั้ง (ชื่อในตาราง ≠ ในกล่องคะแนน, จังหวัดซ้ำ,
     ชื่อกลุ่มที่มีชื่อจังหวัดอื่น) และเทียบรอบ 2563 กับ "แชมป์เก่า" ในผลปี 2568 ของไทยพีบีเอส (local/pao.js) */
const fs = require("fs"), vm = require("vm"), path = require("path");

const EL = __dirname;
const CACHE = path.join(EL, ".local-cache", "wiki");
const OUT = path.join(EL, "local", "pao-hist.js");
const REFRESH = process.argv.includes("--refresh");
const PREFIX = "การเลือกตั้งนายกองค์การบริหารส่วนจังหวัด";
const UA = "md-election-site/1.0 (fetch-pao-hist.js)";
const DELAY = 400;                                       // ms ระหว่างคำขอ (วิกิพีเดียขอให้ไม่ยิงรัว)

/* รอบ = หน้ารวมในวิกิพีเดีย · span = ปีที่นับเป็นการเลือกตั้งของรอบนี้ · date = วันเลือกตั้งพร้อมกันทั่วประเทศ (ถ้ามี) */
const ROUNDS = [
  { k: "2547", label: "2547", pages: ["2547"], span: [2546, 2547], date: "2547-03-14" },
  { k: "2551", label: "2551", pages: ["2551"], span: [2551, 2554] },
  { k: "2555", label: "2555–57", pages: ["2555", "2556", "2557"], span: [2555, 2557] },
  { k: "2563", label: "2563", pages: ["2563"], span: [2563, 2563], date: "2563-12-20" },
];
/* ชื่อผู้ชนะแถวแรกในตารางที่วิกิพีเดียเขียนผิด (ตรวจแล้ว) "ปี|จังหวัด": [ชื่อในตาราง, ชื่อที่ถูก] */
const NAME_FIX = {
  "2551|ปัตตานี": ["นรเศรษฐ์ อัลยุฟรี", "เศรษฐ์ อัลยุฟรี"],          // หัวข้อปัตตานีในหน้าเดียวกัน + กล่องคะแนน + ตารางรอบ 2547/2555/2563 = เศรษฐ์
  "2563|เชียงใหม่": ["รัญดภา มันตะลัมพะ", "พิชัย เลิศพงศ์อดิศร"],   // หน้าเชียงใหม่ 2563 + ไทยพีบีเอส (แชมป์เก่าในผล 2568) = พิชัย
};
/* ที่วิกิพีเดียเขียนผิดและตรวจแล้ว: "ปี|จังหวัดในตาราง|ชื่อผู้ชนะแถวแรก" → จังหวัดที่ถูก */
const PROV_FIX = {
  "2563|กาญจนบุรี|ชานุวัฒน์ วรามิตร": "กาฬสินธุ์",    // แถวกาฬสินธุ์ในตารางภาคอีสานลิงก์ผิดเป็น [[จังหวัดกาญจนบุรี|กาญจนบุรี]]
};

const sleep = ms => new Promise(r => setTimeout(r, ms));
const warns = [];
const warn = s => { warns.push(s); };
function loadJs(f) { const c = vm.createContext({ console }); c.window = c; vm.runInContext(fs.readFileSync(f, "utf8"), c); return c; }

/* ── ดึงหน้า (แคชเป็นไฟล์ .txt ต่อหน้า) ── */
async function get(url) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(45000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.text();
    } catch (e) { if (i >= 3) throw e; await sleep(i * 5000); }
  }
}
async function pageList() {
  const f = path.join(CACHE, "_list.json");
  if (!REFRESH && fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8"));
  const j = JSON.parse(await get("https://th.wikipedia.org/w/api.php?action=query&list=allpages&aplimit=500&apfilterredir=nonredirects&format=json&apprefix=" + encodeURIComponent(PREFIX)));
  const titles = j.query.allpages.map(p => p.title);
  fs.writeFileSync(f, JSON.stringify(titles, null, 1));
  return titles;
}
async function raw(title) {
  const f = path.join(CACHE, title.replace(/[\\/:*?"<>|]/g, "_") + ".txt");
  if (!REFRESH && fs.existsSync(f)) return fs.readFileSync(f, "utf8");
  await sleep(DELAY);
  const t = await get("https://th.wikipedia.org/w/index.php?action=raw&title=" + encodeURIComponent(title));
  fs.writeFileSync(f, t);
  return t;
}

/* ── wikitext: แยกด้วยตัวคั่นระดับบนสุด (ไม่ตัดใน [[...]] / {{...}}) ── */
function splitTop(s, sep) {
  const out = []; let dl = 0, dt = 0, cur = "";
  for (let i = 0; i < s.length; i++) {
    const two = s.substr(i, 2);
    if (two === "[[") { dl++; cur += two; i++; continue; }
    if (two === "]]" && dl) { dl--; cur += two; i++; continue; }
    if (two === "{{") { dt++; cur += two; i++; continue; }
    if (two === "}}" && dt) { dt--; cur += two; i++; continue; }
    if (!dl && !dt && s.substr(i, sep.length) === sep) { out.push(cur); cur = ""; i += sep.length - 1; continue; }
    cur += s[i];
  }
  out.push(cur);
  return out;
}
const ATTR_RE = /^\s*(?:[a-zA-Z-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"']+)\s*)+$/;
function cellParts(rawCell) {                            // "rowspan=2 bgcolor=".." | เนื้อหา" → { attr, content }
  const parts = splitTop(rawCell, "|");
  if (parts.length > 1 && !parts[0].trim()) return { attr: "", content: parts.slice(1).join("|") };   // "| | ชื่อ" (ช่องว่างนำหน้า)
  if (parts.length > 1 && ATTR_RE.test(parts[0].replace(/\{\{[^}]*\}\}/g, "X"))) return { attr: parts[0], content: parts.slice(1).join("|") };
  return { attr: "", content: rawCell };
}
const attrNum = (attr, k) => { const m = new RegExp(k + "\\s*=\\s*\"?\\s*(\\d+)").exec(attr || ""); return m ? +m[1] : 1; };
function tables(text) {
  const out = []; let cur = null, depth = 0;
  for (const ln of text.split("\n")) {
    const t = ln.trim();
    if (t.startsWith("{|")) { depth++; if (depth === 1) { cur = { lines: [] }; continue; } }
    if (t.startsWith("|}")) { depth--; if (depth === 0 && cur) { out.push(cur); cur = null; continue; } }
    if (cur) cur.lines.push(ln);
  }
  return out;
}
function tableRows(tab) {
  const rs = []; let row = null;
  const push = () => { if (row && row.length) rs.push(row); };
  for (const ln of tab.lines) {
    const t = ln.trim();
    if (t.startsWith("|-")) { push(); row = []; continue; }
    if (t.startsWith("|+")) continue;
    if (t.startsWith("!") || t.startsWith("|")) {
      if (!row) row = [];
      const header = t.startsWith("!"), body = t.slice(1);
      const cells = header ? splitTop(body, "!!").flatMap(c => splitTop(c, "||")) : splitTop(body, "||");
      cells.forEach(c => { const p = cellParts(c); row.push({ ...p, header, rs: attrNum(p.attr, "rowspan"), cs: attrNum(p.attr, "colspan") }); });
    } else if (row && row.length) row[row.length - 1].content += "\n" + ln;
  }
  push();
  return rs;
}
function grid(rs) {                                       // rowspan/colspan → ตาราง 2 มิติ (ช่องเดียวกันอ้างวัตถุเดียวกัน)
  const g = [], pending = {};
  for (const r of rs) {
    const line = []; let col = 0;
    const fill = () => { while (pending[col] && pending[col].left > 0) { line[col] = pending[col].cell; pending[col].left--; col++; } };
    fill();
    for (const c of r) { fill(); for (let j = 0; j < c.cs; j++) { line[col] = c; if (c.rs > 1) pending[col] = { cell: c, left: c.rs - 1 }; col++; } }
    fill();
    g.push(line);
  }
  return g;
}
const stripRefs = s => s.replace(/<ref[^>]*\/>/g, "").replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "");
function plain(s) {
  s = stripRefs(String(s || ""));
  s = s.replace(/\[\[(?:ไฟล์|ภาพ|File|Image):[^\]]*\]\]/gi, "");
  s = s.replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, "$2").replace(/\[\[([^\]]*)\]\]/g, "$1");
  s = s.replace(/\[https?:[^\s\]]+\s*([^\]]*)\]/g, "$1");
  for (let k = 0; k < 3; k++) s = s.replace(/\{\{[^{}]*\}\}/g, "");
  s = s.replace(/'''?/g, "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "");
  return s.replace(/\s+/g, " ").trim();
}
/* ทุก {{prefix...}} ตามลำดับในหน้า (นับวงเล็บซ้อน) → { at, body } */
function templates(text, prefix) {
  const out = []; let i = 0;
  while ((i = text.indexOf("{{" + prefix, i)) >= 0) {
    let d = 0, j = i;
    for (; j < text.length - 1; j++) {
      if (text[j] === "{" && text[j + 1] === "{") { d++; j++; }
      else if (text[j] === "}" && text[j + 1] === "}") { d--; j++; if (d === 0) break; }
    }
    out.push({ at: i, body: text.slice(i + 2, j - 1) });
    i = j + 1;
  }
  return out;
}
function tparams(body) {
  const parts = splitTop(body, "|"), o = { _name: parts[0].trim(), _pos: [] };
  parts.slice(1).forEach(p => { const k = p.indexOf("="); if (k > 0 && !/[{[]/.test(p.slice(0, k))) o[p.slice(0, k).trim()] = p.slice(k + 1).trim(); else o._pos.push(p.trim()); });
  return o;
}
const num = s => { const t = String(s || "").replace(/[^\d]/g, ""); return t ? +t : null; };

/* ── ชื่อคน: เทียบโดยตัดยศ/คำนำหน้า + วรรณยุกต์ (สะกดต่างกันเล็กน้อยระหว่างหน้า เช่น พันธุ์/พันธ์) ── */
const TITLE_RE = /^(?:(?:พล|พัน|ร้อย|นาวา|เรือ|จ่า|ดาบ|สิบ)(?:ตำรวจ|อากาศ|เรือ)?(?:เอก|โท|ตรี)(?:หญิง)?|ว่าที่\s*(?:(?:ร้อย|พัน)(?:ตำรวจ)?(?:เอก|โท|ตรี)|ร\.ต\.)|(?:พล\.|[ก-ฮ]\.){2,4}(?:หญิง)?|ดร\.|นางสาว|นาง|นาย|น\.ส\.)\s*/;
function bare(n) { let s = String(n || "").trim(); for (let k = 0; k < 3; k++) s = s.replace(TITLE_RE, "").trim(); return s; }
const skel = n => bare(n).replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\s.]/g, "").replace(/เเ/g, "แ");
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
/* คนเดียวกัน = ชื่อต้นตรงกันทุกตัว + นามสกุลต่างได้ไม่เกิน 1 ตัวอักษร (ปิยนามวานิช/ปิยนามวาณิช)
   — ชื่อต้นต่างแม้ตัวเดียวถือเป็นคนละคน (อุดร/อุดม ไกรวัตนุสสรณ์ เป็นคนละคนในตระกูลเดียวกัน) */
function samePerson(a, b) {
  if (!a || !b) return false;
  const pa = bare(a).split(/\s+/), pb = bare(b).split(/\s+/);
  if (skel(pa[0]) !== skel(pb[0])) return false;
  const x = skel(pa.slice(1).join("")), y = skel(pb.slice(1).join(""));
  return x === y || (x.length >= 5 && y.length >= 5 && lev(x, y) <= 1);
}
const surname = n => { const p = bare(n).split(/\s+/); return p.length > 1 ? skel(p[p.length - 1]) : ""; };

/* ── วันที่ภาษาไทย → "2554-07-10" / "2554-07" / "2554" (เก็บเป็น พ.ศ. เหมือน local/pao.js) ── */
const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
function thDate(s, defY) {
  if (!s) return null;
  const mi = MONTHS.findIndex(m => s.includes(m));
  const dm = mi >= 0 ? new RegExp("(\\d{1,2})\\s*" + MONTHS[mi]).exec(s) : null;
  let y = (/(25\d\d)/.exec(s) || [])[1];
  if (!y) { const y2 = /พ\.ศ\.\s*(\d{2})(?!\d)/.exec(s); if (y2) y = "25" + y2[1]; }
  if (!y) y = defY;
  if (!y) return null;
  return y + (mi >= 0 ? "-" + String(mi + 1).padStart(2, "0") + (dm ? "-" + dm[1].padStart(2, "0") : "") : "");
}
const yearOf = d => d ? +String(d).slice(0, 4) : null;

/* ── จังหวัด 76 แห่ง (จาก local/pao.js) + สีพรรค (ของเว็บ: pao.js ก่อน แล้วไล่ standings ปีใหม่ → เก่า) ── */
const PAO = loadJs(path.join(EL, "local", "pao.js")).LOCAL_PAO;
const PROVS = Object.keys(PAO);
const normProv = s => { s = String(s || "").replace(/^จังหวัด/, "").trim(); return PROVS.includes(s) ? s : (s === "กรุงเทพมหานคร" ? null : s); };
const PCOLOR = {};
Object.values(PAO).forEach(R => R.cands.forEach(c => { if (c.aff && !PCOLOR[c.aff.s]) PCOLOR[c.aff.s] = c.aff.c; }));
["2569", "2566", "2562", "2554", "2550", "2548"].forEach(y => {
  const f = path.join(EL, `standings-${y}.js`); if (!fs.existsSync(f)) return;
  Object.values(loadJs(f).DATA.partyMeta).forEach(p => { if (!PCOLOR[p.short]) PCOLOR[p.short] = p.color; });
});
const partyOf = t => { if (!t) return null; const s = t.replace(/^พรรค/, "").replace(/\s*\(พ\.ศ\.\s*\d{4}\)\s*$/, "").trim(); return !s || /อิสระ/.test(s) ? null : s; };   // "ประชาชาติ (พ.ศ. 2561)" → ประชาชาติ

/* ── ตารางรายชื่อผู้ชนะในหน้ารวม → { จังหวัด: [ { rows } ] } ── */
const ICON_RE = /\[\[(?:ไฟล์|ภาพ|File|Image):\s*(Nuvola apps kbouncey|Nuvola apps kbounce|Yellow card|Red card)/i;
function roundTables(text, year) {
  const out = {};
  for (const t of tables(text)) {
    const g = grid(tableRows(t)); if (!g.length) continue;
    const hdr = g[0].filter(Boolean).map(c => c.header ? plain(c.content) : "");
    if (!hdr.includes("จังหวัด") || !hdr.some(h => /นาม|ชื่อ/.test(h))) continue;
    let grp = null;
    for (const line of g.slice(1)) {
      if (!line[0] || line[0].header) continue;
      let prov = normProv(plain(line[0].content)); if (!prov || !/^[ก-๙]+$/.test(prov)) continue;   // ตารางอื่นที่คอลัมน์แรกเป็นลำดับ
      const cells = []; line.slice(1).forEach(c => { if (c && cells[cells.length - 1] !== c) cells.push(c); });
      const texts = cells.map(c => plain(c.content));
      let pIdx = -1, iIdx = -1, party = null, icon = null;
      cells.forEach((c, i) => {
        const bg = /\{\{([^{}|]+?)\/meta\/color\}\}/.exec(c.attr || "");
        if (bg && pIdx < 0) { pIdx = i; party = partyOf(bg[1]) || (/อิสระ/.test(bg[1]) ? "" : null); }   // "" = วิกิพีเดียระบุว่าไม่สังกัดพรรค
        const ic = ICON_RE.exec(c.content || ""); if (ic && iIdx < 0) { iIdx = i; icon = ic[1]; }
      });
      const nIdx = texts.findIndex((s, i) => s && i !== pIdx && i !== iIdx);
      const name = nIdx >= 0 ? texts[nIdx] : "";
      const after = Math.max(nIdx, pIdx >= 0 ? pIdx + 1 : -1, iIdx);
      const note = texts.slice(after + 1).filter(Boolean).join(" · ");
      const row = /^ไม่มี/.test(name) ? { none: name }
        : { n: name, p: party, g: pIdx >= 0 && pIdx + 1 !== iIdx ? (texts[pIdx + 1] || null) : null,
            card: /Yellow/.test(icon || "") ? "y" : /Red/.test(icon || "") ? "r" : undefined, note };
      if (!grp || grp.cell !== line[0]) {
        const fix = PROV_FIX[`${year}|${prov}|${row.n || ""}`]; if (fix) prov = fix;
        const nf = NAME_FIX[`${year}|${prov}`];
        if (nf && row.n === nf[0]) row.n = nf[1]; else if (nf) warn(`NAME_FIX ${year}|${prov} ไม่ตรงแล้ว (ตารางตอนนี้ว่า ${row.n}) — ตรวจใหม่`);
        grp = { cell: line[0], prov, rows: [] };
        (out[prov] = out[prov] || []).push(grp);
      }
      grp.rows.push(row);
    }
  }
  for (const [prov, gs] of Object.entries(out)) if (gs.length > 1) warn(`ตาราง ${year}: ${prov} ขึ้น ${gs.length} ที่ (ใช้แถวแรก) — ${gs.map(g => g.rows.map(r => r.n || r.none).join("/")).join(" | ")}`);
  return out;
}
/* "* 20 เมษายน - [[...#กระบี่|กระบี่]] • [[...|ตรัง]]" → { จังหวัด: วันที่ } */
function bulletDates(text, year) {
  const out = {};
  for (const ln of text.split("\n")) {
    const m = new RegExp(`^\\*+\\s*(\\d{1,2}\\s*(?:${MONTHS.join("|")}))\\s*[-–]\\s*(.+)$`).exec(ln.trim()); if (!m) continue;
    const d = thDate(m[1], year);
    for (const lk of m[2].matchAll(/\[\[[^\]|]*\|([^\]]+)\]\]/g)) { const p = normProv(lk[1]); if (p) out[p] = d; }
  }
  return out;
}
/* กล่องผลคะแนน → [{ prov, year, cands, stats }] · แถบ bar percent ในหัวข้อเดียวกัน → พรรคที่หนุนของผู้สมัคร */
const CAND_T = /^กล่องการเลือกตั้ง (ผู้ชนะ|ผู้สมัคร)/;
function voteBoxes(text, pageYear, src) {
  const heads = [...text.matchAll(/^==+[^=\n]+==+\s*$/gm)].map(m => m.index);
  const secOf = at => heads.filter(h => h < at).length;
  const bars = {};                                       // section → [{ label, party }]
  templates(text, "bar percent").forEach(t => {
    const o = tparams(t.body), col = /\{\{([^{}|]+?)\/meta\/color\}\}/.exec(o._pos[1] || "");
    if (col) (bars[secOf(t.at)] = bars[secOf(t.at)] || []).push({ label: plain(o._pos[0]), party: partyOf(col[1]) });
  });
  const out = []; let box = null;
  for (const t of templates(text, "กล่องการเลือกตั้ง")) {
    const o = tparams(t.body);
    if (o._name === "กล่องการเลือกตั้ง เริ่มต้น") {
      const title = plain(o.title || "");
      const pm = /นายกองค์การบริหารส่วนจังหวัด\s*([ก-๙]+)/.exec(title);
      box = (!pm || /สมาชิก/.test(title)) ? null : { prov: normProv(pm[1]), year: +((/พ\.ศ\.\s*(25\d\d)/.exec(title) || [])[1] || pageYear), cands: [], stats: {}, sec: secOf(t.at), src };
      continue;
    }
    if (!box) continue;
    if (o._name === "กล่องการเลือกตั้ง สิ้นสุด") { if (box.cands.length) out.push(box); box = null; continue; }
    const cm = CAND_T.exec(o._name);
    if (cm) {
      const nm = plain(o["ผู้สมัคร"]), b = /\((\d+)\)/.exec(nm);
      const g = plain(o["พรรค"]) || null;
      box.cands.push({ b: b ? +b[1] : null, n: nm.replace(/\(\d+\)/, "").replace(/[*✔✓†‡]/g, "").replace(/\s+/g, " ").trim(), inc: /\*/.test(nm) || undefined,
        g, p: g && /^พรรค/.test(g) ? partyOf(g) : undefined, v: num(o["คะแนนเสียง"]), win: cm[1] === "ผู้ชนะ" || undefined });
      continue;
    }
    for (const [k, key] of [["ผู้มีสิทธิเลือกตั้ง", "el"], ["ผู้มาใช้สิทธิเลือกตั้ง", "to"], ["บัตรดี", "va"], ["บัตรเสีย", "in"], ["ไม่ประสงค์ลงคะแนน", "bl"]])
      if (o._name === "กล่องการเลือกตั้ง " + k && num(o[k]) != null) box.stats[key] = num(o[k]);
  }
  out.forEach(bx => {                                    // พรรคที่หนุน (จากสีแถบ) — จับคู่ด้วยชื่อต้น
    const bs = bars[bx.sec] || [];
    bx.cands.forEach(c => { const f = bare(c.n).split(/\s+/)[0]; const hit = bs.find(x => x.label && (bare(x.label).split(/\s+/)[0] === f)); if (hit && hit.party) c.p = hit.party; });
    const tot = bx.cands.reduce((a, c) => a + (c.v || 0), 0);
    bx.cands.forEach(c => { c.pct = c.v != null && tot ? Math.round(c.v / tot * 10000) / 100 : null; });
    bx.cands.sort((a, b) => (b.v || 0) - (a.v || 0));
    if (!bx.cands.some(c => c.win) && bx.cands[0] && bx.cands[0].v) bx.cands[0].win = true;
    delete bx.sec;
  });
  return out;
}
const infoboxDate = text => { const m = /election_date\s*=\s*([^\n|]+)/.exec(text); return m ? thDate(plain(m[1])) : null; };

(async () => {
  if (!fs.existsSync(CACHE)) fs.mkdirSync(CACHE, { recursive: true });
  const titles = (await pageList()).filter(t => { const y = +((/พ\.ศ\. (\d{4})/.exec(t) || [])[1] || 0); return y && y <= 2563; });
  console.log(`วิกิพีเดีย: ${titles.length} หน้า (ถึงปี 2563)`);
  const pages = [];
  for (const t of titles) {
    const year = +/พ\.ศ\. (\d{4})/.exec(t)[1], text = await raw(t);
    const prov = t.includes("ในประเทศไทย") ? null : normProv(t.replace(PREFIX, "").replace(/ พ\.ศ\. \d{4}.*/, ""));
    pages.push({ t, year, text, prov });
  }

  /* กล่องคะแนนทุกหน้า → key จังหวัด|ปี (ซ้ำ = เก็บกล่องที่มีผู้สมัครมากกว่า · เท่ากันใช้หน้ารายจังหวัด) */
  const boxes = {}, pageDate = {};
  for (const pg of pages) {
    if (pg.prov) pageDate[pg.prov + "|" + pg.year] = infoboxDate(pg.text);
    for (const bx of voteBoxes(pg.text, pg.year, pg.t)) {
      if (!bx.prov || !PROVS.includes(bx.prov)) { warn(`กล่องคะแนนจังหวัดไม่รู้จัก: ${bx.prov} (${pg.t})`); continue; }
      const k = bx.prov + "|" + bx.year, old = boxes[k];
      if (old && old.cands[0] && bx.cands[0] && !samePerson(old.cands[0].n, bx.cands[0].n)) warn(`กล่องคะแนน ${k} สองหน้าให้ผู้ชนะต่างกัน: ${old.cands[0].n} / ${bx.cands[0].n}`);
      if (!old || bx.cands.length > old.cands.length || (bx.cands.length === old.cands.length && pg.prov)) boxes[k] = bx;
    }
  }
  console.log(`กล่องผลคะแนนนายก อบจ.: ${Object.keys(boxes).length} ครั้ง`);

  const attach = (e, prov) => {                           // ติดคะแนนให้คนที่ชนะการเลือกตั้งครั้งนั้น (ชื่อต้องตรงกัน)
    const y = yearOf(e.d), bx = y && boxes[prov + "|" + y]; if (!bx) return;
    const w = bx.cands.find(c => samePerson(c.n, e.n)), other = bx.cands.find(c => c.win && c !== w);
    if (!w || other) { warn(`${prov} ${y}: ตารางว่า ${e.n} แต่กล่องคะแนน${w ? "ระบุผู้ชนะเป็น " + other.n : "ไม่มีชื่อนี้ (" + bx.cands.map(c => c.n).join(", ") + ")"} — ไม่ใส่คะแนน`); return; }
    bx.cands.forEach(c => { c.win = c === w || undefined; });
    bx.used = true;
    e.c = bx.cands.map(c => { const o = { b: c.b, n: c.n, v: c.v, pct: c.pct }; if (c.win === true) o.win = true; if (c.inc) o.inc = true; if (c.g) o.g = c.g; if (c.p) o.p = c.p; return o; });
    if (Object.keys(bx.stats).length) e.s = bx.stats;
    if (!e.p && !e.ind && w.p) e.p = w.p;
    if (!e.g && w.g && !/อิสระ/.test(w.g)) e.g = w.g;
  };
  const rowEntry = (r, defY) => {                         // แถวตาราง → { n, p, g, d, end, why, card }
    const e = { n: r.n };
    if (r.p) e.p = r.p; else if (r.p === "") e.ind = true;
    if (r.g && !/^ผู้สมัครอิสระ$/.test(r.g)) e.g = r.g;
    if (!e.p && e.g && /^พรรค/.test(e.g)) { e.p = partyOf(e.g); delete e.ind; }
    if (r.card) e.card = r.card;
    const nt = r.note || "";
    if (/^เลือกตั้ง/.test(nt)) e.d = thDate(nt, defY);
    else if (/^(ลาออก|เสียชีวิต|พ้นจากตำแหน่ง|ศาล|ถูก|กกต)/.test(nt)) e.end = nt;
    else if (nt) e.why = nt;
    return e;
  };

  const DATA = {};
  for (const R of ROUNDS) {
    const E = {};
    for (const py of R.pages) {
      const pg = pages.find(p => !p.prov && p.year === +py); if (!pg) { warn(`ไม่พบหน้ารวม ${py}`); continue; }
      const T = roundTables(pg.text, +py), BD = bulletDates(pg.text, py);
      for (const [prov, gs] of Object.entries(T)) {
        if (!PROVS.includes(prov)) { warn(`ตาราง ${py}: ไม่รู้จักจังหวัด "${prov}"`); continue; }
        const rs = gs[0].rows; let i = 0, pre = null;
        if (rs[0].none) { pre = rs[0].none; i = 1; }
        if (!rs[i]) continue;
        const main = rowEntry(rs[i], py);
        if (!main.d) main.d = i === 0 && BD[prov] ? BD[prov] : (i === 0 ? (R.date && py === R.k ? R.date : String(py)) : null);
        if (i === 0 && BD[prov] && String(main.d).length === 4) main.d = BD[prov];
        if (pre) main.pre = pre;
        const next = rs.slice(i + 1).filter(r => !r.none).map(r => rowEntry(r));
        if (E[prov]) {                                   // จังหวัดนี้มีการเลือกตั้งในหน้าก่อนของรอบเดียวกันแล้ว → ครั้งนี้คือเลือกตั้งระหว่างวาระ
          E[prov].next = (E[prov].next || []).concat([{ ...main, d: main.d && String(main.d).length > 4 ? main.d : (BD[prov] || main.d), why: main.why }], next);
          continue;
        }
        if (next.length) main.next = next;
        E[prov] = main;
      }
    }
    /* จังหวัดที่ไม่มีในตารางแต่มีกล่องคะแนนในช่วงปีของรอบ (เช่น บึงกาฬ ตั้งจังหวัดปี 2554 เลือกตั้งครั้งแรก 10 ก.ค. 2554) */
    for (const [k, bx] of Object.entries(boxes)) {
      const [prov, y] = k.split("|"); if (E[prov] || +y < R.span[0] || +y > R.span[1]) continue;
      const w = bx.cands.find(c => c.win) || bx.cands[0];
      E[prov] = { n: w.n, d: pageDate[k] || y, why: prov === "บึงกาฬ" ? "จังหวัดตั้งใหม่ปี 2554 — เลือกตั้งนายก อบจ. ครั้งแรก" : undefined };
    }
    /* วันเลือกตั้งที่ละเอียดกว่าจากกล่องข้อมูลของหน้ารายจังหวัด */
    for (const [prov, e] of Object.entries(E)) { const pd = pageDate[prov + "|" + yearOf(e.d)]; if (pd && pd.length > String(e.d).length) e.d = pd; }
    /* คะแนน */
    for (const [prov, e] of Object.entries(E)) { attach(e, prov); (e.next || []).forEach(x => attach(x, prov)); }
    DATA[R.k] = E;
  }

  /* จังหวัดที่ไม่มีการเลือกตั้งเลยในรอบ → none + คนที่ดำรงตำแหน่งต่อจากรอบก่อน */
  ROUNDS.forEach((R, ri) => {
    const E = DATA[R.k];
    for (const prov of PROVS) {
      if (E[prov] || ri === 0) continue;
      const P = DATA[ROUNDS[ri - 1].k][prov]; if (!P) continue;
      const hs = [P, ...(P.next || [])].filter(x => x.n), h = hs[hs.length - 1];
      E[prov] = { none: true, n: h.n, d: h.d || P.d, p: h.p };
    }
    const miss = PROVS.filter(p => !E[p]);
    if (miss.length) console.log(`  รอบ ${R.label}: ไม่มีข้อมูล ${miss.join(", ")}`);
  });

  /* แชมป์เก่า: เทียบกับคนที่นั่งอยู่ก่อนเลือกตั้ง (คนสุดท้ายของรอบก่อน) · อดีตนายกที่กลับมา · นามสกุลเดียวกัน */
  ROUNDS.forEach((R, ri) => {
    if (!ri) return;
    for (const [prov, e] of Object.entries(DATA[R.k])) {
      if (e.none) continue;
      const P = DATA[ROUNDS[ri - 1].k][prov]; if (!P) { e.inc = "first"; continue; }
      const hs = [P, ...(P.next || [])].map(x => x.n).filter(Boolean), cur = hs[hs.length - 1];
      const older = ROUNDS.slice(0, ri).flatMap(r => { const x = DATA[r.k][prov]; return x ? [x, ...(x.next || [])].map(y => y.n) : []; });
      e.inc = samePerson(e.n, cur) ? "same" : older.some(n => samePerson(e.n, n)) ? "back"
        : hs.some(n => surname(n) && surname(n) === surname(e.n)) ? "fam" : "new";
    }
  });

  /* t = ได้รับเลือกเป็นนายก อบจ. จังหวัดนั้นกี่รอบ (2547 · 2551 · 2555–57 · 2563 · 2568) — นับเลือกตั้งระหว่างวาระด้วย
     รอบ 2568 นับเฉพาะจังหวัดที่เลือกพร้อมกัน 1 ก.พ. 2568 (ที่เลือกไปก่อนปี 2565–2567 อยู่ในแถวระหว่างวาระของรอบ 2563 แล้ว) */
  for (const prov of PROVS) {
    const won = ROUNDS.map(R => { const x = DATA[R.k][prov]; return !x || x.none ? [] : [x, ...(x.next || [])].map(y => y.n); });
    const R68 = PAO[prov], w68 = R68 && R68.held && R68.cands.find(c => c.win);
    won.push(w68 ? [w68.n] : []);
    ROUNDS.forEach(R => { const e = DATA[R.k][prov]; if (e && !e.none) e.t = won.filter(ns => ns.some(n => samePerson(n, e.n))).length; });
  }

  /* ตรวจชื่อกลุ่มที่มีชื่อจังหวัดอื่น (คัดลอกแถวผิดในวิกิพีเดีย) → ไม่แสดงชื่อกลุ่มนั้น */
  for (const R of ROUNDS) for (const [prov, e] of Object.entries(DATA[R.k])) for (const x of [e, ...(e.next || [])]) {
    if (!x.g) continue;
    const other = PROVS.find(p => p !== prov && p.length > 2 && x.g.includes(p) && !x.g.includes(prov));
    if (other) { warn(`รอบ ${R.label} ${prov}: ชื่อกลุ่ม "${x.g}" มีชื่อจังหวัด${other} — ตัดชื่อกลุ่มออก`); delete x.g; }
  }

  /* เทียบรอบ 2563 กับผล 2568 ของไทยพีบีเอส: ผู้สมัครที่มีป้าย "แชมป์เก่า" ต้องเป็นคนที่นั่งอยู่ก่อนวันเลือกตั้งนั้น */
  let ok = 0, chk = 0;
  for (const [prov, R] of Object.entries(PAO)) {
    const e = DATA["2563"][prov]; if (!e) continue;
    const before = [e, ...(e.next || [])].filter(x => !x.d || String(x.d) < R.date);
    const inc = R.cands.find(c => c.badge === "แชมป์เก่า"); if (!inc) continue;
    chk++;
    const h = before[before.length - 1];
    if (h && samePerson(h.n, inc.n)) ok++;
    else warn(`เทียบไทยพีบีเอส ${prov}: แชมป์เก่าในผล ${R.date} คือ ${inc.n} แต่วิกิพีเดียว่านายกก่อนหน้าคือ ${h ? h.n : "—"}`);
    /* จังหวัดที่ไทยพีบีเอสบันทึกเป็นการเลือกตั้งก่อนรอบใหญ่: วันต้องตรงกับการเลือกตั้งระหว่างวาระในวิกิพีเดีย */
    if (!R.held) { const n = (e.next || []).find(x => x.d && String(x.d).slice(0, 7) === String(R.date).slice(0, 7)); if (!n) warn(`เทียบไทยพีบีเอส ${prov}: เลือกตั้ง ${R.date} ไม่พบในแถวระหว่างวาระของวิกิพีเดีย (${(e.next || []).map(x => x.d).join(", ") || "ไม่มี"})`); }
  }
  console.log(`เทียบแชมป์เก่ากับไทยพีบีเอส: ตรง ${ok}/${chk} จังหวัด`);

  /* สรุป + เขียนไฟล์ */
  const unused = Object.entries(boxes).filter(([, b]) => !b.used).map(([k]) => k);
  if (unused.length) console.log(`กล่องคะแนนที่ไม่ได้ใช้ (ไม่ใช่การเลือกตั้งในตาราง): ${unused.join(", ")}`);
  const parties = {};
  for (const R of ROUNDS) for (const e of Object.values(DATA[R.k])) for (const x of [e, ...(e.next || []), ...(e.c || [])]) if (x.p) {
    if (!PCOLOR[x.p]) { warn(`ไม่มีสีพรรค ${x.p}`); PCOLOR[x.p] = "#9AA3AE"; }
    parties[x.p] = PCOLOR[x.p];
  }
  const meta = {
    updated: (() => { const d = new Date(); return `${d.getFullYear() + 543}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })(),
    rounds: ROUNDS.map(R => ({ k: R.k, label: R.label, date: R.date || null, span: R.span })),
    parties,
  };
  ROUNDS.forEach(R => {
    const E = DATA[R.k], vals = Object.values(E);
    console.log(`รอบ ${R.label.padEnd(7)} ${vals.length} จังหวัด · ไม่มีเลือกตั้งในรอบ ${vals.filter(e => e.none).length} · มีคะแนน ${vals.filter(e => e.c).length} · มีพรรค ${vals.filter(e => !e.none && e.p).length} · เปลี่ยนตัวระหว่างวาระ ${vals.filter(e => e.next).length}`);
  });
  const sorted = {}; ROUNDS.forEach(R => { sorted[R.k] = {}; Object.keys(DATA[R.k]).sort((a, b) => a.localeCompare(b, "th")).forEach(p => { sorted[R.k][p] = DATA[R.k][p]; }); });
  const js = `/* สร้างโดย fetch-pao-hist.js — อย่าแก้มือ · นายก อบจ. ย้อนหลัง 2547–2563 จากวิกิพีเดียภาษาไทย (แหล่งรอง) */\n` +
    `window.LOCAL_PAO_HIST=${JSON.stringify({ meta, r: sorted })};\n`;
  fs.writeFileSync(OUT, js);
  console.log(`→ ${path.relative(EL, OUT)} (${(js.length / 1024).toFixed(1)} KB)`);
  if (warns.length) { console.log(`\n⚠ ต้องตรวจ ${warns.length} จุด:`); warns.forEach(w => console.log("  - " + w)); }
})().catch(e => { console.error(e); process.exit(1); });
