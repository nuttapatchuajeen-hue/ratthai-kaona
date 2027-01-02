// ชุดแบบสถาปัตยกรรม 2D (A-101, A-102, A-201, A-301) และเครื่องมือวาดเส้นกริด/เส้นบอกระยะ CAD
import { Y1, Y2, YR, YPEAK, YEAVE } from './houses/hm01-data.js';

export const SHEETS = [
  { id: 'A-101', cat: 'A', catLabel: 'สถาปัตย์', title: 'แปลนพื้นชั้น 1 & ผังบริเวณ', scale: '1:100', cut: 1 },
  { id: 'A-102', cat: 'A', catLabel: 'สถาปัตย์', title: 'แปลนพื้นชั้น 2', scale: '1:100', cut: 2 },
  { id: 'A-201', cat: 'A', catLabel: 'สถาปัตย์', title: 'รูปด้านหน้า & รูปด้านข้าง', scale: '1:100', cut: 3 },
  { id: 'A-301', cat: 'A', catLabel: 'สถาปัตย์', title: 'รูปตัด A–A (โครงสร้าง & บันได)', scale: '1:100', cut: 3 },
  { id: 'S-101', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนฐานราก เสาเข็ม & คานคอดิน', scale: '1:100', xray: true },
  { id: 'S-102', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนโครงสร้างคาน–พื้นชั้น 2', scale: '1:100', xray: true },
  { id: 'S-103', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนโครงถักหลังคาเหล็ก & โซลาร์', scale: '1:100', xray: true },
  { id: 'M-101', cat: 'M', catLabel: 'งานระบบ', title: 'ผังระบบประปา ระบายน้ำ ไฟฟ้า & แอร์', scale: '1:100', xray: true },
];

export const PLAN_SCALE = 36;
export const PLAN_OX = 450;
export const PLAN_OY = 328;
export const px = (x) => +(PLAN_OX + x * PLAN_SCALE).toFixed(1);
export const pz = (z) => +(PLAN_OY + z * PLAN_SCALE).toFixed(1);
export const ELEV_SCALE = 32;
export const ELEV_BASE_Y = 540;

export function project3DToSheet(sheetId, pos) {
  if (!pos) return null;
  const [x, y, z] = pos;
  if (sheetId === 'A-201') return { x: +(310 + x * ELEV_SCALE).toFixed(1), y: +(ELEV_BASE_Y - y * ELEV_SCALE).toFixed(1) };
  if (sheetId === 'A-301') return { x: +(500 + z * ELEV_SCALE).toFixed(1), y: +(485 - y * ELEV_SCALE).toFixed(1) };
  return { x: px(x), y: pz(z) };
}

export function dimH(x0, x1, y, text) {
  const a = px(x0), b = px(x1), mid = (a + b) / 2;
  return `<g class="cad-dim"><line x1="${a}" y1="${y}" x2="${b}" y2="${y}"/>
    <line x1="${a - 4}" y1="${y + 4}" x2="${a + 4}" y2="${y - 4}"/>
    <line x1="${b - 4}" y1="${y + 4}" x2="${b + 4}" y2="${y - 4}"/>
    <text x="${mid}" y="${y - 5}" text-anchor="middle">${text}</text></g>`;
}

export function dimV(z0, z1, x, text) {
  const a = pz(z0), b = pz(z1), mid = (a + b) / 2;
  return `<g class="cad-dim"><line x1="${x}" y1="${a}" x2="${x}" y2="${b}"/>
    <line x1="${x - 4}" y1="${a + 4}" x2="${x + 4}" y2="${a - 4}"/>
    <line x1="${x - 4}" y1="${b + 4}" x2="${x + 4}" y2="${b - 4}"/>
    <text x="${x - 7}" y="${mid + 3}" text-anchor="end">${text}</text></g>`;
}

export function gridSystem(meta, showE = true) {
  const gx = meta.gridX;
  const gz = showE ? meta.gridZ : meta.gridZ.slice(0, 4);
  const topY = pz(-7.4), botY = pz(showE ? 9.5 : 6.9);
  const leftX = px(-8.4), rightX = px(7.6);
  let out = '<g class="cad-grid">';
  for (const g of gx) {
    const X = px(g.x);
    out += `<line x1="${X}" y1="${topY}" x2="${X}" y2="${botY}" stroke-dasharray="6 4"/>`;
    out += `<circle cx="${X}" cy="${topY - 14}" r="11" class="cad-bubble"/><text x="${X}" y="${topY - 10}" text-anchor="middle" class="cad-btxt">${g.id}</text>`;
  }
  for (const g of gz) {
    const Z = pz(g.z);
    out += `<line x1="${leftX}" y1="${Z}" x2="${rightX}" y2="${Z}" stroke-dasharray="6 4"/>`;
    out += `<circle cx="${leftX - 15}" cy="${Z}" r="11" class="cad-bubble"/><text x="${leftX - 15}" y="${Z + 4}" text-anchor="middle" class="cad-btxt">${g.id}</text>`;
  }
  out += dimH(-5.6, -2.0, topY + 12, '3.60');
  out += dimH(-2.0, 0.0, topY + 12, '2.00');
  out += dimH(0.0, 2.8, topY + 12, '2.80');
  out += dimH(2.8, 5.6, topY + 12, '2.80');
  out += dimH(-5.6, 5.6, topY - 26, 'รวมกว้าง 11.20 ม.');
  out += dimV(-5.0, -1.6, leftX + 26, '3.40');
  out += dimV(-1.6, 1.8, leftX + 26, '3.40');
  out += dimV(1.8, 5.0, leftX + 26, '3.20');
  if (showE) out += dimV(5.0, 8.2, leftX + 26, '3.20');
  return out + '</g>';
}

export function columnsSvg(includeCarport = true) {
  const xs = [-5.6, -2.0, 0.0, 2.8, 5.6];
  const zs = [-5.0, -1.6, 1.8, 5.0];
  let out = '<g class="bp-hit" data-part="struct-column">';
  for (const x of xs) for (const z of zs) {
    if (x === 2.8 && z === 1.8) continue;
    out += `<rect x="${px(x) - 5}" y="${pz(z) - 5}" width="10" height="10" class="cad-col"/>`;
  }
  if (includeCarport) for (const x of [-5.6, -0.4]) out += `<rect x="${px(x) - 5}" y="${pz(8.2) - 5}" width="10" height="10" class="cad-col"/>`;
  return out + '</g>';
}

export function rectM(x0, z0, x1, z1, cls, partId = '') {
  const a = px(Math.min(x0, x1)), b = pz(Math.min(z0, z1));
  const w = Math.abs(px(x1) - px(x0)), h = Math.abs(pz(z1) - pz(z0));
  return `<rect x="${a}" y="${b}" width="${w}" height="${h}" class="${cls}" ${partId ? `data-part="${partId}"` : ''}/>`;
}

export function roomLabel(x, z, title, sub, partId = '') {
  return `<g class="cad-room ${partId ? 'bp-hit' : ''}" ${partId ? `data-part="${partId}"` : ''}>
    <text x="${px(x)}" y="${pz(z)}" text-anchor="middle" class="cad-rtitle">${title}</text>
    <text x="${px(x)}" y="${pz(z) + 14}" text-anchor="middle" class="cad-rsub">${sub}</text>
  </g>`;
}

export function northArrow(x, y) {
  return `<g transform="translate(${x},${y})" class="cad-north">
    <circle cx="0" cy="0" r="18" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <polygon points="0,-16 5,2 0,-2 -5,2" fill="currentColor"/>
    <text x="0" y="13" text-anchor="middle" font-size="10" font-weight="700">N</text>
  </g>`;
}

export function titleBlock(meta, sheet) {
  return `<g class="cad-titleblock" transform="translate(755, 628)">
    <rect x="0" y="0" width="308" height="116" class="tb-frame"/>
    <line x1="0" y1="30" x2="308" y2="30"/><line x1="0" y1="68" x2="308" y2="68"/><line x1="212" y1="68" x2="212" y2="116"/>
    <text x="12" y="20" class="tb-brand">HOMETWIN 3D · ARCHITECTURAL &amp; STRUCTURAL CAD</text>
    <text x="12" y="47" class="tb-proj">${meta.code} ${meta.name} (${meta.area} ตร.ม.)</text>
    <text x="12" y="61" class="tb-sub">${sheet.title}</text>
    <text x="12" y="86" class="tb-meta">หมวด: ${sheet.catLabel} · มาตราส่วน ${sheet.scale}</text>
    <text x="12" y="103" class="tb-meta">หน่วย: เมตร (ซิงค์พิกัดจริงกับโมเดล 3D)</text>
    <text x="260" y="84" text-anchor="middle" class="tb-meta">เลขแผ่นแบบ</text>
    <text x="260" y="106" text-anchor="middle" class="tb-sheetno">${sheet.id}</text>
  </g>`;
}

export function renderA101(meta) {
  let s = gridSystem(meta, true);
  s += `<rect x="${px(-9.0)}" y="${pz(-7.0)}" width="${18 * PLAN_SCALE}" height="${16.2 * PLAN_SCALE}" class="cad-plot" stroke-dasharray="10 4 2 4"/>`;
  s += `<text x="${px(-8.7)}" y="${pz(-6.5)}" class="cad-note">แนวเขตที่ดิน 19.00 × 22.00 ม. (104 ตร.ว.) · ระยะร่นรอบบ้าน ≥ 2.00 ม.</text>`;
  s += rectM(0.0, 0.0, 5.6, 5.0, 'cad-zone bp-hit', 'fit-living');
  s += rectM(0.0, -5.0, 5.6, 0.0, 'cad-zone-alt bp-hit', 'fit-kitchen');
  s += rectM(-2.4, -5.0, 0.0, -2.0, 'cad-zone-wet bp-hit', 'w-wc-b1');
  s += rectM(-5.6, -2.0, -2.4, 5.0, 'cad-zone bp-hit', 'fit-living');
  s += rectM(-5.6, -5.0, -2.4, -2.0, 'cad-zone-alt bp-hit', 'fit-stair');
  s += rectM(-5.6, 5.0, -0.4, 8.2, 'cad-zone-car bp-hit', 'arch-carport-roof');
  s += rectM(-0.1, 5.0, 5.6, 6.5, 'cad-zone-deck bp-hit', 'arch-trav-wall');

  s += `<g class="cad-wall bp-hit" data-part="arch-wall-ext">
    ${rectM(-5.6, -5.0, 5.6, 5.0, 'cad-wall-outer')}
    <line x1="${px(-2.4)}" y1="${pz(-5.0)}" x2="${px(-2.4)}" y2="${pz(5.0)}"/>
    <line x1="${px(-5.6)}" y1="${pz(-2.0)}" x2="${px(0.0)}" y2="${pz(-2.0)}"/>
    <line x1="${px(0.0)}" y1="${pz(-5.0)}" x2="${px(0.0)}" y2="${pz(-2.0)}"/>
  </g>`;

  s += `<line x1="${px(0.75)}" y1="${pz(5.0)}" x2="${px(4.65)}" y2="${pz(5.0)}" class="cad-glass bp-hit" data-part="arch-door-liv"/>`;
  s += `<line x1="${px(1.3)}" y1="${pz(-5.0)}" x2="${px(4.3)}" y2="${pz(-5.0)}" class="cad-glass"/>`;
  s += `<line x1="${px(5.6)}" y1="${pz(1.0)}" x2="${px(5.6)}" y2="${pz(3.8)}" class="cad-glass"/>`;
  s += `<line x1="${px(5.6)}" y1="${pz(-3.1)}" x2="${px(5.6)}" y2="${pz(-0.6)}" class="cad-glass"/>`;
  s += `<line x1="${px(-5.6)}" y1="${pz(-1.2)}" x2="${px(-5.6)}" y2="${pz(1.4)}" class="cad-glass"/>`;

  s += `<g class="cad-stair bp-hit" data-part="fit-stair">${rectM(-2.35, -1.9, -0.05, 2.0, 'cad-furn')}`;
  for (let i = 0; i < 8; i++) {
    const z = 1.85 - i * 0.32;
    s += `<line x1="${px(-1.16)}" y1="${pz(z)}" x2="${px(-0.14)}" y2="${pz(z)}"/>`;
    s += `<line x1="${px(-2.3)}" y1="${pz(z)}" x2="${px(-1.28)}" y2="${pz(z)}"/>`;
  }
  s += `<path d="M ${px(-0.65)} ${pz(1.7)} L ${px(-0.65)} ${pz(-1.3)} L ${px(-1.8)} ${pz(-1.3)} L ${px(-1.8)} ${pz(1.6)}" fill="none" stroke="currentColor" stroke-width="1.4" marker-end="url(#arr)"/>`;
  s += `<text x="${px(-1.2)}" y="${pz(2.45)}" text-anchor="middle" class="cad-small">ขึ้น ↑ 16 ขั้น</text></g>`;

  s += rectM(1.3, 1.3, 4.1, 2.2, 'cad-furn bp-hit', 'fit-living');
  s += rectM(1.3, 2.2, 2.15, 3.6, 'cad-furn bp-hit', 'fit-living');
  s += rectM(1.4, -1.35, 3.6, -0.35, 'cad-furn bp-hit', 'fit-kitchen');
  s += rectM(0.8, -4.85, 5.42, -4.15, 'cad-furn bp-hit', 'fit-kitchen');
  s += rectM(4.65, -4.15, 5.42, -2.1, 'cad-furn bp-hit', 'w-sink-kit');
  s += `<circle cx="${px(-1.8)}" cy="${pz(-4.35)}" r="7" class="cad-furn bp-hit" data-part="w-wc-b1"/>`;
  s += rectM(-5.25, 0.1, -3.55, 1.55, 'cad-furn');
  s += `<g class="cad-sec-line"><line x1="${px(-1.2)}" y1="${pz(-6.2)}" x2="${px(-1.2)}" y2="${pz(8.8)}" stroke-dasharray="14 4 3 4"/>
    <text x="${px(-1.2) + 8}" y="${pz(-5.8)}">A</text><text x="${px(-1.2) + 8}" y="${pz(8.6)}">A</text></g>`;

  s += columnsSvg(true);
  s += roomLabel(2.8, 2.8, 'ห้องนั่งเล่น & รับแขก', '28.0 ตร.ม. · +0.40', 'fit-living');
  s += roomLabel(2.8, -2.6, 'ทานอาหาร & ครัว', '28.0 ตร.ม. · +0.40', 'fit-kitchen');
  s += roomLabel(-4.0, 2.2, 'ห้องทำงาน / ผู้สูงอายุ', '22.4 ตร.ม. · +0.40', 'fit-living');
  s += roomLabel(-1.2, -3.5, 'ห้องน้ำ 1', '7.2 ตร.ม.', 'w-wc-b1');
  s += roomLabel(-4.0, -3.5, 'ซักล้าง', '9.6 ตร.ม.', 'fit-stair');
  s += roomLabel(-3.0, 6.7, 'โรงจอดรถ 2 คัน', '16.6 ตร.ม. · +0.10', 'arch-carport-roof');
  s += roomLabel(2.8, 5.8, 'เฉลียงไม้หน้าบ้าน', '+0.36', 'arch-trav-wall');
  s += northArrow(990, 95);
  return s;
}

export function renderA102(meta) {
  let s = gridSystem(meta, false);
  s += rectM(0.0, -1.4, 5.6, 5.0, 'cad-zone bp-hit', 'fit-master-bed');
  s += rectM(1.6, -5.0, 5.6, -1.4, 'cad-zone-wet bp-hit', 'w-tub-b2');
  s += rectM(-1.6, -5.0, 1.6, -1.9, 'cad-zone-wet');
  s += rectM(-5.6, 0.5, -2.35, 5.0, 'cad-zone bp-hit', 'arch-win-bed2');
  s += rectM(-5.6, -5.0, -1.6, 0.5, 'cad-zone');
  s += rectM(-0.4, 5.0, 5.6, 6.4, 'cad-zone-deck bp-hit', 'arch-balcony');

  s += `<g class="cad-wall bp-hit" data-part="arch-wall-ext">
    ${rectM(-5.6, -5.0, 5.6, 5.0, 'cad-wall-outer')}
    <line x1="${px(0.0)}" y1="${pz(-1.4)}" x2="${px(0.0)}" y2="${pz(5.0)}"/>
    <line x1="${px(0.0)}" y1="${pz(-1.4)}" x2="${px(5.6)}" y2="${pz(-1.4)}"/>
    <line x1="${px(1.6)}" y1="${pz(-5.0)}" x2="${px(1.6)}" y2="${pz(-1.4)}"/>
    <line x1="${px(-1.6)}" y1="${pz(-5.0)}" x2="${px(-1.6)}" y2="${pz(-1.9)}"/>
    <line x1="${px(-1.6)}" y1="${pz(-1.9)}" x2="${px(1.6)}" y2="${pz(-1.9)}"/>
    <line x1="${px(-5.6)}" y1="${pz(0.5)}" x2="${px(-2.35)}" y2="${pz(0.5)}"/>
    <line x1="${px(-2.35)}" y1="${pz(0.5)}" x2="${px(-2.35)}" y2="${pz(5.0)}"/>
  </g>`;

  s += `<g class="cad-void bp-hit" data-part="fit-stair">${rectM(-2.35, -1.9, -0.05, 2.05, 'cad-void-box')}
    <line x1="${px(-2.35)}" y1="${pz(-1.9)}" x2="${px(-0.05)}" y2="${pz(2.05)}" stroke-dasharray="4 3"/>
    <line x1="${px(-0.05)}" y1="${pz(-1.9)}" x2="${px(-2.35)}" y2="${pz(2.05)}" stroke-dasharray="4 3"/>
    <text x="${px(-1.2)}" y="${pz(0.1)}" text-anchor="middle" class="cad-small">โถงบันได (ลง ↓)</text></g>`;

  s += rectM(2.0, 1.0, 4.1, 3.2, 'cad-furn bp-hit', 'fit-master-bed');
  s += rectM(0.12, -1.25, 0.72, 2.1, 'cad-furn bp-hit', 'fit-master-bed');
  s += rectM(3.45, -3.05, 5.15, -2.05, 'cad-furn bp-hit', 'w-tub-b2');
  s += rectM(-5.25, 1.6, -3.55, 3.6, 'cad-furn bp-hit', 'arch-win-bed2');
  s += rectM(-5.25, -4.5, -3.9, -2.5, 'cad-furn');

  s += `<line x1="${px(0.65)}" y1="${pz(5.0)}" x2="${px(4.85)}" y2="${pz(5.0)}" class="cad-glass bp-hit" data-part="arch-balcony"/>`;
  s += `<line x1="${px(-3.15)}" y1="${pz(5.0)}" x2="${px(-0.85)}" y2="${pz(5.0)}" class="cad-glass bp-hit" data-part="arch-win-bed2"/>`;
  s += `<line x1="${px(-5.45)}" y1="${pz(5.25)}" x2="${px(-3.35)}" y2="${pz(5.25)}" class="cad-accent-line bp-hit" data-part="arch-slat"/>`;

  s += columnsSvg(false);
  s += roomLabel(3.0, 2.2, 'ห้องนอนใหญ่ (Master)', '35.8 ตร.ม. · +3.55', 'fit-master-bed');
  s += roomLabel(3.6, -3.4, 'ห้องน้ำหลัก', '14.4 ตร.ม. · อ่างลอยตัว', 'w-tub-b2');
  s += roomLabel(-4.0, 2.7, 'ห้องนอน 2', '14.6 ตร.ม. · +3.55', 'arch-win-bed2');
  s += roomLabel(-3.6, -2.3, 'ห้องนอน 3', '16.5 ตร.ม. · +3.55', 'fit-master-bed');
  s += roomLabel(0.0, -3.5, 'ห้องน้ำ 2', '9.9 ตร.ม.', 'w-pipes');
  s += roomLabel(2.6, 5.75, 'ระเบียงกระจกนิรภัย', '8.4 ตร.ม.', 'arch-balcony');
  s += northArrow(990, 95);
  return s;
}

export function renderA201(meta) {
  const sc = ELEV_SCALE, by = ELEV_BASE_Y;
  const ex = (x) => +(310 + x * sc).toFixed(1);
  const ey = (y) => +(by - y * sc).toFixed(1);
  let s = '';
  for (const lv of meta.elevations.filter((e) => e.y >= 0)) {
    const Y = ey(lv.y);
    s += `<g class="cad-datum"><line x1="55" y1="${Y}" x2="995" y2="${Y}" stroke-dasharray="8 4"/>
      <polygon points="62,${Y} 72,${Y - 5} 72,${Y + 5}" fill="currentColor"/><text x="78" y="${Y - 4}">${lv.label}</text></g>`;
  }
  s += `<text x="${ex(0)}" y="${ey(-1.3)}" text-anchor="middle" class="cad-rtitle">รูปด้านหน้า (FRONT ELEVATION · ทิศใต้)</text>`;
  s += `<rect x="${ex(-5.6)}" y="${ey(6.45)}" width="${11.2 * sc}" height="${(6.45 - 0.4) * sc}" class="cad-elev-body bp-hit" data-part="arch-wall-ext"/>`;
  s += `<rect x="${ex(-6.65)}" y="${ey(YPEAK + 0.16)}" width="${13.3 * sc}" height="${(YPEAK + 0.16 - YEAVE) * sc}" class="cad-roof-fill bp-hit" data-part="arch-roof-main"/>`;
  for (let i = 0; i < 5; i++) {
    const x0 = -4.95 + i * 1.18;
    s += `<rect x="${ex(x0)}" y="${ey(8.18)}" width="${1.08 * sc}" height="${0.68 * sc}" class="cad-solar bp-hit" data-part="elec-solar-panel"/>`;
    s += `<rect x="${ex(x0)}" y="${ey(7.42)}" width="${1.08 * sc}" height="${0.68 * sc}" class="cad-solar bp-hit" data-part="elec-solar-panel"/>`;
  }
  s += `<g class="bp-hit" data-part="arch-slat">`;
  for (let x = -5.38; x <= -3.42; x += 0.24) s += `<line x1="${ex(x)}" y1="${ey(3.7)}" x2="${ex(x)}" y2="${ey(6.32)}" class="cad-slat-line"/>`;
  s += `</g>`;
  s += `<rect x="${ex(0.75)}" y="${ey(3.02)}" width="${3.9 * sc}" height="${2.62 * sc}" class="cad-win-box bp-hit" data-part="arch-door-liv"/>`;
  s += `<rect x="${ex(0.65)}" y="${ey(6.12)}" width="${4.2 * sc}" height="${2.57 * sc}" class="cad-win-box bp-hit" data-part="arch-balcony"/>`;
  s += `<rect x="${ex(-3.15)}" y="${ey(6.08)}" width="${2.3 * sc}" height="${1.78 * sc}" class="cad-win-box bp-hit" data-part="arch-win-bed2"/>`;
  s += `<rect x="${ex(-0.45)}" y="${ey(3.42)}" width="${1.1 * sc}" height="${3.32 * sc}" class="cad-stone-fill bp-hit" data-part="arch-trav-wall"/>`;
  s += `<rect x="${ex(-0.4)}" y="${ey(4.62)}" width="${6.1 * sc}" height="${1.08 * sc}" class="cad-glass-box bp-hit" data-part="arch-balcony"/>`;
  s += `<rect x="${ex(-6.0)}" y="${ey(3.6)}" width="${5.9 * sc}" height="${0.45 * sc}" class="cad-roof-fill bp-hit" data-part="arch-carport-roof"/>`;
  s += `<rect x="${ex(-5.8)}" y="${ey(3.2)}" width="${0.5 * sc}" height="${3.2 * sc}" class="cad-stone-fill"/>`;

  const sx = (z) => +(795 + z * sc).toFixed(1);
  s += `<text x="${sx(0)}" y="${ey(-1.3)}" text-anchor="middle" class="cad-rtitle">รูปด้านข้างขวา (EAST ELEVATION)</text>`;
  s += `<rect x="${sx(-5.0)}" y="${ey(6.45)}" width="${10.0 * sc}" height="${(6.45 - 0.4) * sc}" class="cad-elev-body bp-hit" data-part="arch-wall-ext"/>`;
  s += `<polygon points="${sx(-6.12)},${ey(YEAVE)} ${sx(0)},${ey(YPEAK + 0.16)} ${sx(6.12)},${ey(YEAVE)} ${sx(6.12)},${ey(YEAVE - 0.16)} ${sx(0)},${ey(YPEAK - 0.04)} ${sx(-6.12)},${ey(YEAVE - 0.16)}" class="cad-roof-fill bp-hit" data-part="arch-roof-main"/>`;
  s += `<rect x="${sx(1.0)}" y="${ey(2.95)}" width="${2.8 * sc}" height="${2.0 * sc}" class="cad-win-box"/>`;
  s += `<rect x="${sx(-3.1)}" y="${ey(2.95)}" width="${2.5 * sc}" height="${1.85 * sc}" class="cad-win-box"/>`;
  s += `<rect x="${sx(0.8)}" y="${ey(6.05)}" width="${2.8 * sc}" height="${1.65 * sc}" class="cad-win-box"/>`;
  s += `<rect x="${sx(-3.8)}" y="${ey(6.0)}" width="${1.8 * sc}" height="${1.05 * sc}" class="cad-win-box"/>`;
  s += `<rect x="${sx(-2.6)}" y="${ey(1.5)}" width="${0.85 * sc}" height="${0.65 * sc}" class="cad-mep-hvac-fill bp-hit" data-part="hvac-odu-rack"/>`;
  s += `<rect x="${sx(-2.6)}" y="${ey(2.5)}" width="${0.85 * sc}" height="${0.65 * sc}" class="cad-mep-hvac-fill bp-hit" data-part="hvac-odu-rack"/>`;
  s += `<line x1="50" y1="${by}" x2="1010" y2="${by}" stroke="currentColor" stroke-width="2.2"/>`;
  return s;
}

export function renderA301(meta) {
  const sc = ELEV_SCALE, by = 485;
  const cx = (z) => +(500 + z * sc).toFixed(1);
  const cy = (y) => +(by - y * sc).toFixed(1);
  let s = '';
  for (const lv of meta.elevations) {
    const Y = cy(lv.y);
    s += `<g class="cad-datum"><line x1="65" y1="${Y}" x2="970" y2="${Y}" stroke-dasharray="7 4"/><text x="72" y="${Y - 4}">${lv.label}</text></g>`;
  }
  s += `<line x1="65" y1="${by}" x2="970" y2="${by}" stroke="currentColor" stroke-width="2"/>`;

  for (const z of [-5.0, -1.6, 1.8, 5.0, 8.2]) {
    s += `<rect x="${cx(z) - 4}" y="${cy(-0.95)}" width="8" height="${2.65 * sc}" class="cad-struct-cut bp-hit" data-part="struct-pile"/>`;
    s += `<rect x="${cx(z) - 14}" y="${cy(-0.45)}" width="28" height="${0.5 * sc}" class="cad-struct-cut bp-hit" data-part="struct-footing"/>`;
    s += `<rect x="${cx(z) - 5}" y="${cy(0.26)}" width="10" height="${0.71 * sc}" class="cad-struct-cut bp-hit" data-part="struct-footing"/>`;
    const colTop = z === 8.2 ? 3.38 : YR;
    s += `<rect x="${cx(z) - 4}" y="${cy(colTop)}" width="8" height="${(colTop - 0.26) * sc}" class="cad-struct-cut bp-hit" data-part="struct-column"/>`;
  }
  s += `<rect x="${cx(-7.4)}" y="${cy(-0.2)}" width="${1.4 * sc}" height="${1.35 * sc}" rx="6" class="cad-mep-drain-fill bp-hit" data-part="drain-septic"/>`;
  s += `<text x="${cx(-6.7)}" y="${cy(-1.95)}" text-anchor="middle" class="cad-small">ถังบำบัด 1,600L</text>`;

  s += `<rect x="${cx(-5.1)}" y="${cy(Y1)}" width="${10.2 * sc}" height="${0.18 * sc}" class="cad-struct-cut bp-hit" data-part="struct-slab"/>`;
  s += `<rect x="${cx(-5.1)}" y="${cy(Y2)}" width="${3.2 * sc}" height="${0.18 * sc}" class="cad-struct-cut bp-hit" data-part="struct-slab"/>`;
  s += `<rect x="${cx(2.05)}" y="${cy(Y2)}" width="${4.4 * sc}" height="${0.18 * sc}" class="cad-struct-cut bp-hit" data-part="struct-slab"/>`;
  s += `<rect x="${cx(5.0)}" y="${cy(3.55)}" width="${3.4 * sc}" height="${0.22 * sc}" class="cad-struct-cut bp-hit" data-part="arch-carport-roof"/>`;
  s += `<rect x="${cx(-5.1)}" y="${cy(YR)}" width="${10.2 * sc}" height="${0.34 * sc}" class="cad-struct-cut bp-hit" data-part="struct-column"/>`;

  let stairPath = `M ${cx(1.85)} ${cy(Y1)}`;
  const sh = (Y2 - Y1) / 16;
  for (let i = 0; i < 8; i++) {
    const z0 = 1.85 - i * 0.32, z1 = z0 - 0.32;
    stairPath += ` L ${cx(z0)} ${cy(Y1 + (i + 1) * sh)} L ${cx(z1)} ${cy(Y1 + (i + 1) * sh)}`;
  }
  stairPath += ` L ${cx(-1.85)} ${cy(Y1 + 8 * sh)}`;
  s += `<path d="${stairPath}" fill="none" class="cad-stair-sec bp-hit" data-part="fit-stair"/>`;
  s += `<text x="${cx(0.0)}" y="${cy(1.55)}" text-anchor="middle" class="cad-small">โถงบันได 16 ขั้น</text>`;

  s += `<g class="cad-truss bp-hit" data-part="struct-truss">
    <line x1="${cx(-6.0)}" y1="${cy(YEAVE)}" x2="${cx(0)}" y2="${cy(YPEAK)}"/>
    <line x1="${cx(6.0)}" y1="${cy(YEAVE)}" x2="${cx(0)}" y2="${cy(YPEAK)}"/>
    <line x1="${cx(-5.2)}" y1="${cy(YR + 0.05)}" x2="${cx(5.2)}" y2="${cy(YR + 0.05)}"/>
    <line x1="${cx(0)}" y1="${cy(YR + 0.05)}" x2="${cx(0)}" y2="${cy(YPEAK)}"/>
    <line x1="${cx(-2.5)}" y1="${cy(YR + 0.05)}" x2="${cx(-2.5)}" y2="${cy(7.65)}"/>
    <line x1="${cx(2.5)}" y1="${cy(YR + 0.05)}" x2="${cx(2.5)}" y2="${cy(7.65)}"/>
    <line x1="${cx(0)}" y1="${cy(YR + 0.05)}" x2="${cx(-2.5)}" y2="${cy(7.65)}"/>
    <line x1="${cx(0)}" y1="${cy(YR + 0.05)}" x2="${cx(2.5)}" y2="${cy(7.65)}"/>
  </g>`;

  s += `<text x="${cx(-3.4)}" y="${cy(1.9)}" text-anchor="middle" class="cad-rsub">ห้องน้ำ/ซักล้าง</text>`;
  s += `<text x="${cx(3.4)}" y="${cy(1.9)}" text-anchor="middle" class="cad-rsub">ห้องนั่งเล่น (สูง 3.00 ม.)</text>`;
  s += `<text x="${cx(3.4)}" y="${cy(5.0)}" text-anchor="middle" class="cad-rsub">ห้องนอนใหญ่ (สูง 2.90 ม.)</text>`;
  s += `<text x="${cx(0)}" y="${cy(7.15)}" text-anchor="middle" class="cad-small">โครงถักเหล็ก TR1 · ความชัน 20°</text>`;
  return s;
}