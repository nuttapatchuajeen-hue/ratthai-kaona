// ชุดแบบก่อสร้าง 2D ครบ 8 แผ่นสำหรับหลังที่ 3: HM-03 Luxury Pool Villa 360 (16.80 × 13.20 ม.)
import { Y1, Y2, YR, YTOP, GX, GZ } from './hm03-data.js';
import { northArrow, titleBlock } from '../bp-arch.js';

export const SHEETS = [
  { id: 'A-101', cat: 'A', catLabel: 'สถาปัตย์', title: 'แปลนพื้นชั้น 1 & สระว่ายน้ำเกลือ (7.8×4.0 ม.)', scale: '1:100', cut: 1 },
  { id: 'A-102', cat: 'A', catLabel: 'สถาปัตย์', title: 'แปลนพื้นชั้น 2 (Double Volume & Master ยื่นเหนือสระ)', scale: '1:100', cut: 2 },
  { id: 'A-201', cat: 'A', catLabel: 'สถาปัตย์', title: 'รูปด้านหน้า (โถงกระจกสูง 6.4 ม. & Master แคนติลีเวอร์)', scale: '1:100', cut: 3 },
  { id: 'A-301', cat: 'A', catLabel: 'สถาปัตย์', title: 'รูปตัด A–A (บ่อสระ −1.65 ม. · คานยื่น 2.4 ม. · โซลาร์)', scale: '1:100', cut: 3 },
  { id: 'S-101', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนฐานราก (23 เข็มบ้าน + บ่อสระ 8 เข็มแยกโครงสร้าง)', scale: '1:100', xray: true },
  { id: 'S-102', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนคาน–พื้นชั้น 2 (ช่องโถงสูง & คานยื่น CB1 2.4 ม.)', scale: '1:100', xray: true },
  { id: 'S-103', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนหลังคาแบนกันซึม ยื่นชายคา 1.3 ม. & โซลาร์ 7.7 kW', scale: '1:100', xray: true },
  { id: 'M-101', cat: 'M', catLabel: 'งานระบบ', title: 'ผังระบบสระเกลือ ห้องเครื่องสระ ประปา VRV ลิฟต์ & EV', scale: '1:100', xray: true },
];

export const PLAN_SCALE = 29;
export const ELEV_SCALE = 32;
const OX = 520;
const OY = 365;
const px = (x) => +(OX + (x - 0.4) * PLAN_SCALE).toFixed(1);
const pz = (z) => +(OY + z * PLAN_SCALE).toFixed(1);

export function project3DToSheet(sheetId, pos) {
  if (!pos) return null;
  const [x, y, z] = pos;
  if (sheetId === 'A-201') return { x: +(550 + (x - 0.4) * ELEV_SCALE).toFixed(1), y: +(530 - y * 36).toFixed(1) };
  if (sheetId === 'A-301') return { x: +(520 + z * 33).toFixed(1), y: +(495 - y * 34).toFixed(1) };
  return { x: px(x), y: pz(z) };
}

function dimH(x0, x1, y, text) {
  const a = px(x0), b = px(x1), mid = (a + b) / 2;
  return `<g class="cad-dim"><line x1="${a}" y1="${y}" x2="${b}" y2="${y}"/>
    <line x1="${a - 4}" y1="${y + 4}" x2="${a + 4}" y2="${y - 4}"/>
    <line x1="${b - 4}" y1="${y + 4}" x2="${b + 4}" y2="${y - 4}"/>
    <text x="${mid}" y="${y - 5}" text-anchor="middle">${text}</text></g>`;
}

function dimV(z0, z1, x, text) {
  const a = pz(z0), b = pz(z1), mid = (a + b) / 2;
  return `<g class="cad-dim"><line x1="${x}" y1="${a}" x2="${x}" y2="${b}"/>
    <line x1="${x - 4}" y1="${a + 4}" x2="${x + 4}" y2="${a - 4}"/>
    <line x1="${x - 4}" y1="${b + 4}" x2="${x + 4}" y2="${b - 4}"/>
    <text x="${x - 7}" y="${mid + 3}" text-anchor="end">${text}</text></g>`;
}

function rect3(x0, z0, x1, z1, cls, partId = '') {
  const a = px(Math.min(x0, x1)), b = pz(Math.min(z0, z1));
  return `<rect x="${a}" y="${b}" width="${Math.abs(px(x1) - px(x0)).toFixed(1)}" height="${Math.abs(pz(z1) - pz(z0)).toFixed(1)}" class="${cls}" ${partId ? `data-part="${partId}"` : ''}/>`;
}

function grid3(meta) {
  const topY = pz(-8.1), botY = pz(8.1);
  const leftX = px(-10.2), rightX = px(10.6);
  let s = '<g class="cad-grid">';
  for (const g of meta.gridX) {
    const X = px(g.x);
    s += `<line x1="${X}" y1="${topY}" x2="${X}" y2="${botY}" stroke-dasharray="6 4"/>`;
    s += `<circle cx="${X}" cy="${topY - 14}" r="10.5" class="cad-bubble"/><text x="${X}" y="${topY - 10}" text-anchor="middle" class="cad-btxt">${g.id}</text>`;
  }
  for (const g of meta.gridZ) {
    const Z = pz(g.z);
    s += `<line x1="${leftX}" y1="${Z}" x2="${rightX}" y2="${Z}" stroke-dasharray="6 4"/>`;
    s += `<circle cx="${leftX - 15}" cy="${Z}" r="10.5" class="cad-bubble"/><text x="${leftX - 15}" y="${Z + 4}" text-anchor="middle" class="cad-btxt">${g.id}</text>`;
  }
  const spansX = ['3.60', '3.60', '4.00', '3.20', '2.40'];
  for (let i = 0; i < 5; i++) s += dimH(GX[i], GX[i + 1], topY + 13, spansX[i]);
  s += dimH(GX[0], GX[5], topY - 30, 'รวมกว้าง 16.80 ม. (ปีกซ้ายโถงสูง + คอร์ตสระน้ำเกลือฝั่งขวา)');
  const spansZ = ['3.20', '3.60', '3.20', '3.20'];
  for (let i = 0; i < 4; i++) s += dimV(GZ[i], GZ[i + 1], leftX + 28, spansZ[i]);
  return s + '</g>';
}

const HOUSE_COLS = [
  [-8.0, -6.4], [-4.4, -6.4], [-0.8, -6.4], [3.2, -6.4], [6.4, -6.4], [8.8, -6.4],
  [-8.0, -3.2], [-4.4, -3.2], [-0.8, -3.2], [3.2, -3.2], [6.4, -3.2], [8.8, -3.2],
  [-8.0, 0.4], [-0.8, 0.4], [3.2, 0.4], [6.4, 0.4], [8.8, 0.4],
  [-8.0, 3.6], [-4.4, 3.6], [-0.8, 3.6],
  [-8.0, 6.8], [-4.4, 6.8], [-0.8, 6.8],
];

function cols3(includeCarport = true) {
  let s = '<g class="bp-hit" data-part="struct-column">';
  for (const [x, z] of HOUSE_COLS) {
    if (!includeCarport && z > 4.5) continue;
    s += `<rect x="${px(x) - 4.5}" y="${pz(z) - 4.5}" width="9" height="9" class="cad-col"/>`;
  }
  return s + '</g>';
}

function renderA101(meta) {
  let s = grid3(meta);

  // โซนห้องชั้น 1 รูปตัว L + โรงจอดรถ + สระว่ายน้ำ + ชานไม้
  s += rect3(-8.0, -6.4, -0.8, 0.4, 'cad-zone bp-hit', 'fit-kitchen');
  s += rect3(-8.0, 0.4, -0.8, 3.6, 'cad-zone-alt bp-hit', 'fit-living-dv');
  s += rect3(-8.0, 3.6, -0.8, 6.8, 'cad-zone-deck bp-hit', 'arch-carport');
  s += rect3(-0.8, -6.4, 2.0, 0.4, 'cad-zone bp-hit', 'elec-lift');
  s += rect3(2.0, -6.4, 8.8, -3.2, 'cad-zone-wet bp-hit', 'fit-guest-f1');
  s += rect3(2.0, -3.2, 8.8, 0.4, 'cad-zone bp-hit', 'fit-guest-f1');

  // ชานไม้สัก & สระว่ายน้ำระบบเกลือ 7.8 × 4.0 ม.
  s += rect3(-0.7, 0.4, 8.85, 6.8, 'cad-zone-deck bp-hit', 'arch-pool');
  s += `<g class="bp-hit" data-part="arch-pool">
    <rect x="${px(0.65)}" y="${pz(1.45)}" width="${(7.7 * PLAN_SCALE).toFixed(1)}" height="${(3.9 * PLAN_SCALE).toFixed(1)}" fill="rgba(22,190,218,0.28)" stroke="#0891b2" stroke-width="2"/>
    <line x1="${px(1.25)}" y1="${pz(1.48)}" x2="${px(1.25)}" y2="${pz(3.2)}" stroke="#0891b2" stroke-width="1"/>
    <line x1="${px(1.65)}" y1="${pz(1.48)}" x2="${px(1.65)}" y2="${pz(3.2)}" stroke="#0891b2" stroke-width="1"/>
    <line x1="${px(2.05)}" y1="${pz(1.48)}" x2="${px(2.05)}" y2="${pz(3.2)}" stroke="#0891b2" stroke-width="1"/>
    ${rect3(1.68, 5.8, 2.52, 6.65, 'cad-furn')}${rect3(3.68, 5.8, 4.52, 6.65, 'cad-furn')}
    <text x="${px(4.5)}" y="${pz(3.2)}" text-anchor="middle" class="cad-rtitle">สระว่ายน้ำระบบเกลือ</text>
    <text x="${px(4.5)}" y="${pz(3.95)}" text-anchor="middle" class="cad-rsub">7.80 × 4.00 ม. · ลึก 1.35 ม. (42,000L)</text>
  </g>`;

  // ผนังทึบภายนอก & ผนังกั้นห้อง
  s += `<g class="cad-wall bp-hit" data-part="arch-wall-ext">
    <polyline points="${px(-8.0)},${pz(3.6)} ${px(-8.0)},${pz(-6.4)} ${px(8.8)},${pz(-6.4)} ${px(8.8)},${pz(0.4)}" fill="none" stroke-width="3.2"/>
    <line x1="${px(2.0)}" y1="${pz(-6.4)}" x2="${px(2.0)}" y2="${pz(0.4)}" stroke-width="2"/>
    <line x1="${px(2.0)}" y1="${pz(-3.2)}" x2="${px(8.8)}" y2="${pz(-3.2)}" stroke-width="2"/>
  </g>`;

  // ผนังกระจก Double Volume + บานเลื่อนริมสระ
  s += `<g class="cad-glass bp-hit" data-part="arch-dv-glass">
    <line x1="${px(-7.7)}" y1="${pz(3.6)}" x2="${px(-1.3)}" y2="${pz(3.6)}"/>
    <line x1="${px(-0.8)}" y1="${pz(0.5)}" x2="${px(-0.8)}" y2="${pz(3.3)}"/>
    <line x1="${px(2.1)}" y1="${pz(0.4)}" x2="${px(8.5)}" y2="${pz(0.4)}"/>
  </g>`;

  // เฟอร์นิเจอร์ & ลิฟต์บ้านกระจก + บันไดลอย
  s += rect3(-6.4, 0.9, -2.6, 1.85, 'cad-furn bp-hit', 'fit-living-dv');
  s += rect3(-4.8, 2.1, -3.2, 2.9, 'cad-furn bp-hit', 'fit-living-dv');
  s += rect3(-6.6, -2.4, -2.6, -1.1, 'cad-furn bp-hit', 'fit-kitchen');
  s += rect3(-6.4, -4.6, -2.6, -3.7, 'cad-furn bp-hit', 'fit-kitchen');
  s += rect3(-7.6, -6.28, -1.6, -5.55, 'cad-furn bp-hit', 'fit-kitchen');
  s += rect3(4.2, -2.8, 6.4, -0.6, 'cad-furn bp-hit', 'fit-guest-f1');

  // ลิฟต์บ้านกระจก (X: 0.45..1.75, Z: -2.4..-0.9) + บันไดลอย
  s += `<g class="bp-hit" data-part="elec-lift">${rect3(0.45, -2.4, 1.75, -0.9, 'cad-void-box')}
    <line x1="${px(0.45)}" y1="${pz(-2.4)}" x2="${px(1.75)}" y2="${pz(-0.9)}" stroke-width="1"/>
    <line x1="${px(1.75)}" y1="${pz(-2.4)}" x2="${px(0.45)}" y2="${pz(-0.9)}" stroke-width="1"/>
    <text x="${px(1.1)}" y="${pz(-2.65)}" text-anchor="middle" class="cad-mark">LIFT</text></g>`;
  s += `<g class="cad-stair bp-hit" data-part="fit-living-dv">`;
  for (let i = 0; i < 11; i++) {
    const z = 0.0 - i * 0.28;
    s += `<line x1="${px(-0.65)}" y1="${pz(z)}" x2="${px(0.35)}" y2="${pz(z)}"/>`;
  }
  s += `</g>`;

  // ป้ายชื่อห้อง
  s += `<text x="${px(-4.4)}" y="${pz(2.55)}" text-anchor="middle" class="cad-rtitle">โถงนั่งเล่น Double Volume</text>`;
  s += `<text x="${px(-4.4)}" y="${pz(3.15)}" text-anchor="middle" class="cad-rsub">สูง 6.60 ม. · 28.8 ตร.ม.</text>`;
  s += `<text x="${px(-4.4)}" y="${pz(-3.0)}" text-anchor="middle" class="cad-rtitle">อาหาร &amp; ครัวไอส์แลนด์</text>`;
  s += `<text x="${px(-4.4)}" y="${pz(5.3)}" text-anchor="middle" class="cad-rtitle">โรงจอดรถ 3 คัน (+EV คู่)</text>`;
  s += `<text x="${px(5.4)}" y="${pz(-1.4)}" text-anchor="middle" class="cad-rtitle">ห้องนอน Pool Access</text>`;
  s += `<text x="${px(5.4)}" y="${pz(-4.8)}" text-anchor="middle" class="cad-rsub">ห้องน้ำ 1 + ห้องแต่งตัว</text>`;

  // เส้นแนวตัด A-A ผ่านสระน้ำ & คานยื่น (X = +4.5)
  s += `<g class="cad-sec-line"><line x1="${px(4.5)}" y1="${pz(-7.4)}" x2="${px(4.5)}" y2="${pz(7.6)}" stroke-dasharray="12 4 3 4"/>
    <text x="${px(4.5) + 6}" y="${pz(-7.0)}">A</text><text x="${px(4.5) + 6}" y="${pz(7.4)}">A</text></g>`;
  s += cols3(true);
  s += northArrow(995, 92);
  return s;
}

function renderA102(meta) {
  let s = grid3(meta);

  // ห้องชั้น 2 + ช่องเปิด Double Volume + Master Suite ยื่นเหนือสระ
  s += rect3(-8.0, -6.4, -2.2, 0.4, 'cad-zone bp-hit', 'fit-master-suite');
  s += rect3(-2.2, -6.4, 2.0, 0.4, 'cad-zone-alt bp-hit', 'elec-lift');
  s += rect3(2.0, -6.4, 4.6, -3.2, 'cad-zone bp-hit', 'fit-master-suite');
  s += rect3(4.6, -6.4, 8.8, -3.2, 'cad-zone-wet bp-hit', 'w-master-spa');
  s += rect3(2.0, -3.2, 8.8, 2.0, 'cad-zone bp-hit', 'fit-master-suite');
  s += rect3(-0.6, 2.0, 8.8, 2.95, 'cad-zone-deck bp-hit', 'arch-balcony');

  // ช่องเปิดโล่ง Double Volume เหนือห้องนั่งเล่น (X: -8.0..-0.8, Z: 0.4..3.6)
  s += `<g class="cad-void bp-hit" data-part="arch-dv-glass">${rect3(-7.9, 0.45, -0.85, 3.55, 'cad-void-box')}
    <line x1="${px(-7.9)}" y1="${pz(0.45)}" x2="${px(-0.85)}" y2="${pz(3.55)}"/>
    <line x1="${px(-0.85)}" y1="${pz(0.45)}" x2="${px(-7.9)}" y2="${pz(3.55)}"/>
    <text x="${px(-4.4)}" y="${pz(2.05)}" text-anchor="middle" class="cad-mark">OPEN TO BELOW (DOUBLE VOLUME)</text></g>`;

  // เส้นประแนวขอบสระด้านล่างให้เห็นระยะยื่นแคนติลีเวอร์ 2.4 ม.!
  s += `<rect x="${px(0.65)}" y="${pz(1.45)}" width="${(7.7 * PLAN_SCALE).toFixed(1)}" height="${(3.9 * PLAN_SCALE).toFixed(1)}" fill="none" stroke="#0891b2" stroke-width="1.2" stroke-dasharray="5 4"/>`;
  s += `<text x="${px(4.5)}" y="${pz(4.35)}" text-anchor="middle" class="cad-small">แนวสระว่ายน้ำชั้นล่าง (Master Suite ยื่นลอยเหนือสระ 2.40 ม.)</text>`;

  // ผนังชั้น 2 & กระจก Master Suite
  s += `<g class="cad-wall bp-hit" data-part="arch-wall-ext">
    <polyline points="${px(-8.0)},${pz(3.6)} ${px(-8.0)},${pz(-6.4)} ${px(8.8)},${pz(-6.4)} ${px(8.8)},${pz(2.0)}" fill="none" stroke-width="3.2"/>
    <line x1="${px(-2.2)}" y1="${pz(-6.4)}" x2="${px(-2.2)}" y2="${pz(0.4)}" stroke-width="2"/>
    <line x1="${px(2.0)}" y1="${pz(-3.2)}" x2="${px(8.8)}" y2="${pz(-3.2)}" stroke-width="2"/>
    <line x1="${px(4.6)}" y1="${pz(-6.4)}" x2="${px(4.6)}" y2="${pz(-3.2)}" stroke-width="2"/>
  </g>`;
  s += `<g class="cad-glass bp-hit" data-part="arch-balcony">
    <line x1="${px(0.2)}" y1="${pz(2.0)}" x2="${px(8.6)}" y2="${pz(2.0)}"/>
    <line x1="${px(-0.55)}" y1="${pz(2.9)}" x2="${px(8.85)}" y2="${pz(2.9)}"/>
  </g>`;

  // เฟอร์นิเจอร์ Master Suite + อ่างลอยตัว Master Spa + ลิฟต์บ้าน
  s += rect3(3.4, -1.6, 5.7, 0.8, 'cad-furn bp-hit', 'fit-master-suite');
  s += rect3(-6.8, -4.5, -4.6, -2.3, 'cad-furn bp-hit', 'fit-master-suite');
  s += `<rect x="${px(5.6)}" y="${pz(-5.85)}" width="${(2.1 * PLAN_SCALE).toFixed(1)}" height="${(1.1 * PLAN_SCALE).toFixed(1)}" rx="12" class="cad-mep-water-fill bp-hit" data-part="w-master-spa"/>`;
  s += `<g class="bp-hit" data-part="elec-lift">${rect3(0.45, -2.4, 1.75, -0.9, 'cad-void-box')}
    <text x="${px(1.1)}" y="${pz(-1.5)}" text-anchor="middle" class="cad-mark">LIFT</text></g>`;

  s += `<text x="${px(4.8)}" y="${pz(-0.3)}" text-anchor="middle" class="cad-rtitle">Master Suite (46.4 ตร.ม.)</text>`;
  s += `<text x="${px(4.8)}" y="${pz(2.55)}" text-anchor="middle" class="cad-small">ระเบียงกระจกไร้เสา (ยื่นเหนือสระ)</text>`;
  s += `<text x="${px(6.7)}" y="${pz(-4.2)}" text-anchor="middle" class="cad-rsub">Master Spa + อ่างลอยตัว</text>`;
  s += `<text x="${px(3.3)}" y="${pz(-4.8)}" text-anchor="middle" class="cad-small">Walk-in Closet</text>`;
  s += `<text x="${px(-5.1)}" y="${pz(-1.2)}" text-anchor="middle" class="cad-rtitle">ห้องนอน 2 &amp; 3</text>`;
  s += cols3(false);
  s += northArrow(995, 92);
  return s;
}

function renderA201(meta) {
  const scX = ELEV_SCALE, scY = 36, by = 530;
  const ex = (x) => +(550 + (x - 0.4) * scX).toFixed(1);
  const ey = (y) => +(by - y * scY).toFixed(1);
  let s = '';
  for (const lv of meta.elevations.filter((e) => e.y >= -1.7)) {
    const Y = ey(lv.y);
    s += `<g class="cad-datum"><line x1="55" y1="${Y}" x2="995" y2="${Y}" stroke-dasharray="7 4"/>
      <text x="64" y="${Y - 4}">${lv.label}</text></g>`;
  }
  s += `<line x1="50" y1="${by}" x2="1010" y2="${by}" stroke="currentColor" stroke-width="2.2"/>`;
  s += `<text x="${ex(0.4)}" y="${ey(-2.5)}" text-anchor="middle" class="cad-rtitle">รูปด้านหน้า (FRONT ELEVATION · Luxury Pool Villa 360)</text>`;

  // ผนังอาคาร 2 ชั้น & หลังคาแบนยื่นชายคา 1.3 ม.
  s += `<rect x="${ex(-8.0)}" y="${ey(YR)}" width="${7.2 * scX}" height="${(YR - Y1) * scY}" class="cad-elev-body bp-hit" data-part="arch-wall-ext"/>`;
  s += `<rect x="${ex(-0.8)}" y="${ey(YR)}" width="${9.6 * scX}" height="${(YR - Y2) * scY}" class="cad-elev-body bp-hit" data-part="arch-balcony"/>`;
  s += `<rect x="${ex(-9.4)}" y="${ey(YTOP)}" width="${19.5 * scX}" height="${(YTOP - YR + 0.14) * scY}" class="cad-roof-fill bp-hit" data-part="arch-roof-flat"/>`;

  // โถงกระจก Double Volume สูง 6.4 ม. + เสาหินทราเวอร์ทีน
  s += `<rect x="${ex(-7.7)}" y="${ey(YR - 0.35)}" width="${6.4 * scX}" height="${(YR - 0.35 - Y1) * scY}" class="cad-win-box bp-hit" data-part="arch-dv-glass"/>`;
  for (let i = 1; i < 5; i++) {
    const mx = -7.7 + (6.4 * i) / 5;
    s += `<line x1="${ex(mx)}" y1="${ey(YR - 0.35)}" x2="${ex(mx)}" y2="${ey(Y1)}" stroke="currentColor" stroke-width="1"/>`;
  }
  s += `<rect x="${ex(-1.35)}" y="${ey(YR - 0.1)}" width="${0.8 * scX}" height="${(YR - 0.1 - Y1) * scY}" class="cad-stone-fill bp-hit" data-part="arch-trav-feature"/>`;

  // โรงจอดรถ Floating Canopy ฝั่งซ้าย
  s += `<rect x="${ex(-8.4)}" y="${ey(Y2 + 0.06)}" width="${7.95 * scX}" height="${0.3 * scY}" class="cad-roof-fill bp-hit" data-part="arch-carport"/>`;

  // Master Suite ยื่นแคนติลีเวอร์ + ระเบียงกระจกไร้เสาเหนือสระ
  s += `<rect x="${ex(0.2)}" y="${ey(YR - 0.35)}" width="${8.4 * scX}" height="${(YR - 0.35 - Y2) * scY}" class="cad-win-box bp-hit" data-part="arch-balcony"/>`;
  s += `<rect x="${ex(-0.6)}" y="${ey(Y2 + 1.12)}" width="${9.5 * scX}" height="${1.12 * scY}" class="cad-glass-box bp-hit" data-part="arch-balcony"/>`;
  s += `<rect x="${ex(-0.65)}" y="${ey(Y2 + 0.04)}" width="${9.6 * scX}" height="${0.72 * scY}" class="cad-struct-cut bp-hit" data-part="struct-cantilever"/>`;

  // บ่อสระว่ายน้ำใต้ดิน (เส้นประ) & ผิวน้ำเทอร์ควอยซ์
  s += `<rect x="${ex(0.4)}" y="${ey(0.42)}" width="${8.2 * scX}" height="${(0.42 + 1.65) * scY}" fill="rgba(22,190,218,0.16)" stroke="#0891b2" stroke-width="1.6" stroke-dasharray="5 3" class="bp-hit" data-part="struct-pool-shell"/>`;
  s += `<line x1="${ex(0.65)}" y1="${ey(0.32)}" x2="${ex(8.35)}" y2="${ey(0.32)}" stroke="#06b6d4" stroke-width="3" class="bp-hit" data-part="arch-pool"/>`;
  s += `<text x="${ex(4.5)}" y="${ey(-0.65)}" text-anchor="middle" class="cad-small">บ่อสระ คสล. กันซึมลึก −1.65 ม. (แยกโครงสร้างจากบ้าน)</text>`;
  return s;
}

function renderA301(meta) {
  const scX = 33, scY = 34, by = 495;
  const cx = (z) => +(520 + z * scX).toFixed(1);
  const cy = (y) => +(by - y * scY).toFixed(1);
  let s = '';
  for (const lv of meta.elevations) {
    const Y = cy(lv.y);
    s += `<g class="cad-datum"><line x1="65" y1="${Y}" x2="975" y2="${Y}" stroke-dasharray="7 4"/><text x="72" y="${Y - 3}">${lv.label}</text></g>`;
  }
  s += `<line x1="65" y1="${by}" x2="975" y2="${by}" stroke="currentColor" stroke-width="2"/>`;
  s += `<text x="${cx(0.2)}" y="${cy(-4.6)}" text-anchor="middle" class="cad-rtitle">รูปตัด A–A (ตัดผ่าน X = +4.50 ม. · บ่อสระ ห้องเครื่อง คานยื่น Master Suite)</text>`;

  // เสาเข็มตัวบ้าน 3 แนว (Z = -6.4, -3.2, +0.4) + เสา 2 ชั้น
  for (const z of [-6.4, -3.2, 0.4]) {
    s += `<rect x="${cx(z) - 4}" y="${cy(-1.0)}" width="8" height="${3.0 * scY}" class="cad-struct-cut bp-hit" data-part="struct-pile"/>`;
    s += `<rect x="${cx(z) - 13}" y="${cy(-0.45)}" width="26" height="${0.55 * scY}" class="cad-struct-cut bp-hit" data-part="struct-pile"/>`;
    s += `<rect x="${cx(z) - 4.5}" y="${cy(YR)}" width="9" height="${(YR + 0.45) * scY}" class="cad-struct-cut bp-hit" data-part="struct-column"/>`;
  }

  // พื้นชั้น 1, คานยื่นแคนติลีเวอร์ CB1 ยื่น 2.4 ม. เหนือสระ!, หลังคาแบน + โซลาร์
  s += `<rect x="${cx(-6.5)}" y="${cy(Y1)}" width="${7.0 * scX}" height="${0.22 * scY}" class="cad-struct-cut bp-hit" data-part="struct-slab"/>`;
  s += `<rect x="${cx(-6.5)}" y="${cy(Y2)}" width="${9.45 * scX}" height="${0.65 * scY}" class="cad-struct-cut bp-hit" data-part="struct-cantilever"/>`;
  s += `<rect x="${cx(-7.6)}" y="${cy(YTOP)}" width="${11.75 * scX}" height="${0.55 * scY}" class="cad-roof-fill bp-hit" data-part="arch-roof-flat"/>`;
  s += `<rect x="${cx(-5.8)}" y="${cy(YR + 0.35)}" width="${4.2 * scX}" height="${0.25 * scY}" class="cad-solar bp-hit" data-part="elec-solar-bat"/>`;

  // บ่อสระว่ายน้ำ คสล. กันซึม (Z: 1.2..5.6) + เสาเข็มใต้สระ 2 แนว + น้ำสระสีเทอร์ควอยซ์
  for (const pzVal of [1.6, 5.2]) {
    s += `<rect x="${cx(pzVal) - 3.5}" y="${cy(-1.65)}" width="7" height="${2.35 * scY}" class="cad-struct-cut bp-hit" data-part="struct-pool-shell"/>`;
  }
  s += `<path d="M${cx(1.2)},${cy(0.42)} L${cx(1.2)},${cy(-1.65)} L${cx(5.6)},${cy(-1.65)} L${cx(5.6)},${cy(0.42)} L${cx(5.35)},${cy(0.42)} L${cx(5.35)},${cy(-1.35)} L${cx(1.45)},${cy(-1.35)} L${cx(1.45)},${cy(0.42)} Z" class="cad-struct-cut bp-hit" data-part="struct-pool-shell"/>`;
  s += `<rect x="${cx(1.45)}" y="${cy(0.32)}" width="${3.9 * scX}" height="${1.67 * scY}" fill="rgba(22,190,218,0.34)" stroke="#0891b2" stroke-width="1.2" class="bp-hit" data-part="arch-pool"/>`;

  // ห้องเครื่องสระว่ายน้ำใต้ดินด้านหน้าสระ (Z: 5.7..7.7) + ถังกรองทราย & ปั๊ม
  s += `<rect x="${cx(5.7)}" y="${cy(0.0)}" width="${2.0 * scX}" height="${1.6 * scY}" fill="none" stroke="currentColor" stroke-width="2" class="bp-hit" data-part="w-pool-plant"/>`;
  s += `<rect x="${cx(6.1)}" y="${cy(-0.35)}" width="${0.8 * scX}" height="${1.0 * scY}" rx="6" class="cad-mep-water-fill bp-hit" data-part="w-pool-plant"/>`;
  s += `<polyline points="${cx(3.4)},${cy(-1.45)} ${cx(6.5)},${cy(-1.45)} ${cx(6.5)},${cy(-1.1)}" fill="none" class="cad-mep-water bp-hit" data-part="w-pool-pipes"/>`;

  // ป้ายอธิบายจุดเด่นวิศวกรรม
  s += `<text x="${cx(-1.4)}" y="${cy(1.95)}" text-anchor="middle" class="cad-rsub">ห้องนอน Pool Access</text>`;
  s += `<text x="${cx(-4.8)}" y="${cy(5.4)}" text-anchor="middle" class="cad-rsub">Master Spa</text>`;
  s += `<text x="${cx(-1.4)}" y="${cy(5.4)}" text-anchor="middle" class="cad-rtitle">Master Suite</text>`;
  s += `<text x="${cx(1.75)}" y="${cy(5.4)}" text-anchor="middle" class="cad-small">ส่วนยื่น 2.4 ม.</text>`;
  s += `<text x="${cx(1.8)}" y="${cy(2.65)}" text-anchor="middle" class="cad-mark">← คานยื่น CB1 (30×65) ไร้เสาค้ำ →</text>`;
  s += `<text x="${cx(3.4)}" y="${cy(-0.45)}" text-anchor="middle" class="cad-rsub">สระเกลือลึก 1.35 ม.</text>`;
  s += `<text x="${cx(6.7)}" y="${cy(-2.05)}" text-anchor="middle" class="cad-small">ห้องเครื่องสระใต้ดิน</text>`;
  return s;
}

function renderS101(meta) {
  let s = grid3(meta);

  // คานคอดินตัวบ้าน
  s += `<g class="cad-beam bp-hit" data-part="struct-pile">`;
  for (const z of [-6.4, -3.2, 0.4]) s += `<line x1="${px(-8.0)}" y1="${pz(z)}" x2="${px(8.8)}" y2="${pz(z)}"/>`;
  for (const x of [-8.0, -4.4, -0.8]) s += `<line x1="${px(x)}" y1="${pz(-6.4)}" x2="${px(x)}" y2="${pz(6.8)}"/>`;
  for (const x of [3.2, 6.4, 8.8]) s += `<line x1="${px(x)}" y1="${pz(-6.4)}" x2="${px(x)}" y2="${pz(0.4)}"/>`;
  s += `<line x1="${px(-8.0)}" y1="${pz(3.6)}" x2="${px(-0.8)}" y2="${pz(3.6)}"/>`;
  s += `<line x1="${px(-8.0)}" y1="${pz(6.8)}" x2="${px(-0.8)}" y2="${pz(6.8)}"/>`;
  s += `</g>`;

  // ฐานรากตัวบ้าน 23 จุด (+1 จุดกลาง)
  for (const [x, z] of HOUSE_COLS) {
    const X = px(x), Z = pz(z);
    s += `<g class="bp-hit" data-part="struct-pile">
      <rect x="${X - 12}" y="${Z - 12}" width="24" height="24" class="cad-footing"/>
      <rect x="${X - 4.5}" y="${Z - 4.5}" width="9" height="9" class="cad-col"/>
      <circle cx="${X}" cy="${Z}" r="2.8" class="cad-pile-dot"/>
    </g>`;
  }

  // บ่อสระ คสล. แยกโครงสร้าง + เสาเข็มใต้สระ 8 ต้น (PP1) + ห้องเครื่องใต้ดิน
  s += `<g class="bp-hit" data-part="struct-pool-shell">
    ${rect3(0.4, 1.2, 8.6, 5.6, 'cad-slab-gs')}
    ${rect3(0.65, 1.45, 8.35, 5.35, 'cad-zone')}
    ${rect3(6.2, 5.7, 8.6, 7.7, 'cad-slab-cb')}`;
  for (const ppx of [0.9, 3.3, 5.7, 8.1]) {
    for (const ppz of [1.6, 5.2]) {
      s += `<circle cx="${px(ppx)}" cy="${pz(ppz)}" r="5" class="cad-pile-dot"/>
        <text x="${px(ppx) + 7}" y="${pz(ppz) - 4}" class="cad-mark">PP1</text>`;
    }
  }
  s += `<text x="${px(4.5)}" y="${pz(3.25)}" text-anchor="middle" class="cad-rtitle">PS-B บ่อสระ คสล. กันซึม 25 ซม.</text>
    <text x="${px(4.5)}" y="${pz(3.95)}" text-anchor="middle" class="cad-small">(8 เข็มแยกโครงสร้างจากตัวบ้าน)</text>
    <text x="${px(7.4)}" y="${pz(6.85)}" text-anchor="middle" class="cad-small">ห้องเครื่องสระ</text></g>`;
  s += `<text x="${px(0.4)}" y="${pz(8.8)}" text-anchor="middle" class="cad-mark">เข็มตัวบ้าน I-26 (23 ต้น) + เข็มรองรับสระ PP1 (8 ต้น) · แยกรอยต่อ Expansion Joint ป้องกันทรุดร้าว</text>`;
  return s;
}

function renderS102(meta) {
  let s = grid3(meta);

  // พื้นชั้น 2 + คานยื่นแคนติลีเวอร์ CB1 (ไฮไลต์เด่น!) + ช่องเปิด Double Volume
  s += rect3(-8.0, -6.4, 8.8, 0.4, 'cad-slab-ps bp-hit', 'struct-slab');
  s += rect3(-0.6, 0.4, 8.8, 2.95, 'cad-slab-cb bp-hit', 'struct-cantilever');
  s += `<g class="cad-void bp-hit" data-part="arch-dv-glass">${rect3(-7.9, 0.45, -0.85, 3.55, 'cad-void-box')}
    <line x1="${px(-7.9)}" y1="${pz(0.45)}" x2="${px(-0.85)}" y2="${pz(3.55)}"/>
    <line x1="${px(-0.85)}" y1="${pz(0.45)}" x2="${px(-7.9)}" y2="${pz(3.55)}"/>
    <text x="${px(-4.4)}" y="${pz(2.05)}" text-anchor="middle" class="cad-mark">VOID โถงสูง Double Volume</text></g>`;
  s += `<g class="cad-void bp-hit" data-part="elec-lift">${rect3(-0.6, -2.6, 1.85, 0.2, 'cad-void-box')}
    <text x="${px(0.6)}" y="${pz(-1.1)}" text-anchor="middle" class="cad-small">VOID บันได+ลิฟต์</text></g>`;

  // คานหลักชั้น 2 & คานยื่นแคนติลีเวอร์ 3 แนว (CB1)
  s += `<g class="cad-beam bp-hit" data-part="struct-column">`;
  for (const z of [-6.4, -3.2, 0.4]) s += `<line x1="${px(-8.0)}" y1="${pz(z)}" x2="${px(8.8)}" y2="${pz(z)}"/>`;
  for (const x of [-8.0, -4.4, -0.8]) s += `<line x1="${px(x)}" y1="${pz(-6.4)}" x2="${px(x)}" y2="${pz(3.6)}"/>`;
  s += `<line x1="${px(-8.0)}" y1="${pz(3.6)}" x2="${px(-0.8)}" y2="${pz(3.6)}"/>`;
  s += `</g>`;

  s += `<g class="cad-accent-line bp-hit" data-part="struct-cantilever">`;
  for (const cx of [3.2, 6.4, 8.8]) {
    s += `<line x1="${px(cx)}" y1="${pz(-6.4)}" x2="${px(cx)}" y2="${pz(2.85)}"/>`;
    s += `<text x="${px(cx) + 5}" y="${pz(1.65)}" class="cad-mark">CB1</text>`;
  }
  s += `<line x1="${px(-0.6)}" y1="${pz(2.85)}" x2="${px(8.85)}" y2="${pz(2.85)}"/>`;
  s += `</g>${cols3(false)}`;
  s += `<text x="${px(4.5)}" y="${pz(3.85)}" text-anchor="middle" class="cad-rtitle">คานยื่นแคนติลีเวอร์ CB1 (30×65 · 5-DB20 เหล็กบน) ยื่น 2.40 ม. ไร้เสาค้ำเหนือสระ</text>`;
  return s;
}

function renderS103(meta) {
  let s = grid3(meta);

  // แนวหลังคาแบนยื่นชายคา 1.3 ม. (รูปตัว L)
  s += rect3(-9.4, -7.6, -0.6, 4.95, 'cad-roof-outline bp-hit', 'arch-roof-flat');
  s += rect3(-0.6, -7.6, 10.1, 4.15, 'cad-roof-outline bp-hit', 'arch-roof-flat');

  // แผงโซลาร์รูฟท็อป 14 แผง (7.7 kWp) วาง 2 แถว × 7 แผง
  s += `<g class="bp-hit" data-part="elec-solar-bat">`;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 7; c++) {
      const x0 = -7.6 + c * 2.18, z0 = -5.8 + r * 2.25;
      s += rect3(x0, z0, x0 + 2.0, z0 + 1.85, 'cad-solar');
    }
  }
  s += `<text x="${px(0.2)}" y="${pz(-0.8)}" text-anchor="middle" class="cad-mark">SOLAR PV 7.7 kWp (14 × 550W · เอียงรับแดด 10° + แบต 10 kWh)</text></g>`;

  // ท่อระบายน้ำฝนดาดฟ้า 4 มุม (Roof Drain)
  for (const [rx, rz] of [[-8.1, -6.3], [8.7, -6.3], [8.7, 0.32], [-8.1, 3.5]]) {
    s += `<circle cx="${px(rx)}" cy="${pz(rz)}" r="6.5" class="cad-mep-rain bp-hit" data-part="drain-roof"/>
      <text x="${px(rx) + 9}" y="${pz(rz) + 3}" class="cad-small">RD</text>`;
  }
  s += `<text x="${px(0.4)}" y="${pz(6.2)}" text-anchor="middle" class="cad-rsub">พื้นหลังคาแบน คสล. กันซึม PU Membrane + Slope 1:100 ลง Roof Drain 4 มุม</text>`;
  s += northArrow(995, 92);
  return s;
}

function renderM101(meta) {
  let s = grid3(meta);
  s += rect3(-8.0, -6.4, -0.8, 3.6, 'cad-ghost-wall');
  s += rect3(-0.8, -6.4, 8.8, 0.4, 'cad-ghost-wall');
  s += `<rect x="${px(0.65)}" y="${pz(1.45)}" width="${(7.7 * PLAN_SCALE).toFixed(1)}" height="${(3.9 * PLAN_SCALE).toFixed(1)}" fill="rgba(22,190,218,0.16)" stroke="#0891b2" stroke-width="1.5"/>`;

  // ระบบท่อสระว่ายน้ำ + ห้องเครื่องใต้ดิน
  s += `<g class="cad-mep-water bp-hit" data-part="w-pool-pipes">
    <polyline points="${px(4.5)},${pz(3.4)} ${px(4.5)},${pz(6.5)} ${px(7.9)},${pz(6.5)}" fill="none"/>
    <polyline points="${px(8.45)},${pz(2.6)} ${px(8.75)},${pz(2.6)} ${px(8.75)},${pz(6.5)} ${px(8.2)},${pz(6.5)}" fill="none"/>
    <polyline points="${px(7.0)},${pz(6.6)} ${px(7.0)},${pz(5.75)} ${px(0.25)},${pz(5.75)} ${px(0.25)},${pz(1.0)} ${px(7.5)},${pz(1.0)}" fill="none" stroke-dasharray="6 3"/>
  </g>`;
  s += rect3(6.2, 5.7, 8.6, 7.7, 'cad-mep-water-fill bp-hit', 'w-pool-plant');
  s += `<text x="${px(7.4)}" y="${pz(6.85)}" text-anchor="middle" class="cad-small">ห้องเครื่องสระ</text>`;

  // ประปา 2,500L + บำบัด 2,000L + บ่อดักไขมันหลังบ้าน
  s += `<circle cx="${px(-6.6)}" cy="${pz(-7.4)}" r="14" class="cad-mep-water-fill bp-hit" data-part="w-tank-pump"/>`;
  s += `<text x="${px(-6.6)}" y="${pz(-8.15)}" text-anchor="middle" class="cad-small">น้ำดี 2,500L</text>`;
  s += `<circle cx="${px(-2.8)}" cy="${pz(-7.6)}" r="15" class="cad-mep-drain-fill bp-hit" data-part="drain-septic"/>`;
  s += `<text x="${px(-2.8)}" y="${pz(-8.35)}" text-anchor="middle" class="cad-small">บำบัด 2,000L</text>`;
  s += `<polyline points="${px(6.2)},${pz(-6.1)} ${px(-2.8)},${pz(-7.6)} ${px(-9.2)},${pz(-7.6)} ${px(-9.2)},${pz(7.5)}" fill="none" class="cad-mep-drain bp-hit" data-part="drain-septic"/>`;

  // ไฟฟ้า โซลาร์/แบต 10kWh + EV คู่ + ลิฟต์บ้าน + ไฟใต้น้ำสระ
  s += rect3(-7.8, 3.65, -7.2, 4.15, 'cad-mep-elec-fill bp-hit', 'elec-solar-bat');
  s += rect3(-6.6, 3.65, -6.1, 4.05, 'cad-mep-elec-fill bp-hit', 'elec-ev');
  s += rect3(-3.6, 3.65, -3.1, 4.05, 'cad-mep-elec-fill bp-hit', 'elec-ev');
  s += `<text x="${px(-5.1)}" y="${pz(4.65)}" text-anchor="middle" class="cad-small">แบต 10kWh + EV คู่ 22kW</text>`;
  s += rect3(0.45, -2.4, 1.75, -0.9, 'cad-mep-elec-fill bp-hit', 'elec-lift');
  s += `<text x="${px(1.1)}" y="${pz(-1.5)}" text-anchor="middle" class="cad-small">ลิฟต์</text>`;
  for (const lx of [1.8, 3.6, 5.4, 7.2]) {
    s += `<circle cx="${px(lx)}" cy="${pz(1.55)}" r="4.5" class="cad-mep-elec-fill bp-hit" data-part="elec-pool-lights"/>`;
  }

  // แอร์ฝังฝ้า VRV & คอยล์ร้อนหลังบ้าน
  s += rect3(0.5, -7.5, 3.05, -6.85, 'cad-mep-hvac-fill bp-hit', 'hvac-vrv');
  s += `<text x="${px(1.8)}" y="${pz(-7.85)}" text-anchor="middle" class="cad-small">VRV ODU × 2</text>`;
  s += `<g class="cad-mep-hvac bp-hit" data-part="hvac-vrv">
    <polyline points="${px(1.1)},${pz(-7.0)} ${px(1.1)},${pz(-1.8)} ${px(4.5)},${pz(-1.8)}" fill="none"/>
    <polyline points="${px(1.1)},${pz(-1.8)} ${px(-4.4)},${pz(-1.8)} ${px(-4.4)},${pz(0.8)}" fill="none"/>
    <line x1="${px(-4.4)}" y1="${pz(-1.8)}" x2="${px(-4.4)}" y2="${pz(-4.8)}"/>
  </g>`;

  s += `<text x="${px(0.4)}" y="${pz(8.7)}" text-anchor="middle" class="cad-rsub">น้ำเงิน: กรองสระเกลือ &amp; ประปา 2,500L · เขียว: บำบัด 2,000L · เหลือง: แบต/EV/ลิฟต์/ไฟใต้น้ำ · ส้ม: แอร์ฝังฝ้า VRV</text>`;
  return s;
}

export function renderBlueprint(meta, sheetId, hlPartId = null, hlPos = null) {
  const sheet = SHEETS.find((x) => x.id === sheetId) || SHEETS[0];
  let body = '';
  if (sheet.id === 'A-101') body = renderA101(meta);
  else if (sheet.id === 'A-102') body = renderA102(meta);
  else if (sheet.id === 'A-201') body = renderA201(meta);
  else if (sheet.id === 'A-301') body = renderA301(meta);
  else if (sheet.id === 'S-101') body = renderS101(meta);
  else if (sheet.id === 'S-102') body = renderS102(meta);
  else if (sheet.id === 'S-103') body = renderS103(meta);
  else if (sheet.id === 'M-101') body = renderM101(meta);

  let marker = '';
  if (hlPos) {
    const pt = project3DToSheet(sheet.id, hlPos);
    if (pt) marker = `<g class="cad-sync-pin" transform="translate(${pt.x},${pt.y})"><circle r="15" class="sync-ring"/><circle r="5" class="sync-dot"/></g>`;
  }

  return `<svg class="cad-svg" viewBox="0 0 1080 760" xmlns="http://www.w3.org/2000/svg" data-sheet="${sheet.id}" data-hl="${hlPartId || ''}">
    <defs><marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/></marker></defs>
    <rect x="14" y="14" width="1052" height="732" class="cad-border"/>
    <rect x="20" y="20" width="1040" height="720" class="cad-border-inner"/>
    <g id="cad-content">${body}${marker}<g id="cad-measure-layer"></g></g>
    ${titleBlock(meta, sheet)}
  </svg>`;
}