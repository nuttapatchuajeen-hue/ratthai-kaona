// ชุดแบบก่อสร้าง 2D ครบ 8 แผ่นสำหรับหลังที่ 4: HM-04 Nordic Courtyard 185 (20.00 × 11.20 ม.)
import { Y1, YLOFT, YEAVE, YPEAK, GX, GZ } from './hm04-data.js';
import { northArrow, titleBlock } from '../bp-arch.js';

export const SHEETS = [
  { id: 'A-101', cat: 'A', catLabel: 'สถาปัตย์', title: 'แปลนพื้นชั้น 1 & คอร์ตสวนเซนกลางบ้าน (U-Shape)', scale: '1:100', cut: 1 },
  { id: 'A-102', cat: 'A', catLabel: 'สถาปัตย์', title: 'แปลนชั้นลอย Loft (+3.05 ม.) & สะพาน Skylight', scale: '1:100', cut: 2 },
  { id: 'A-201', cat: 'A', catLabel: 'สถาปัตย์', title: 'รูปด้านหน้า (จั่วคู่นอร์ดิก 47° · กระจกสามเหลี่ยม · โรงรถ)', scale: '1:100', cut: 3 },
  { id: 'A-301', cat: 'A', catLabel: 'สถาปัตย์', title: 'รูปตัด A–A (ผ่าจั่วคู่โครงเหล็ก · ลอฟท์ · คอร์ต & ทิศลม)', scale: '1:100', cut: 3 },
  { id: 'S-101', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนฐานราก (22 เข็ม I-22 & คานตัว U เว้นดินกลางคอร์ต)', scale: '1:100', xray: true },
  { id: 'S-102', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนโครงเหล็กชั้นลอย Loft (MF-1) & คานสะพาน/โรงรถ', scale: '1:100', xray: true },
  { id: 'S-103', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนโครงเหล็กพอร์ทัลจั่วคู่ (PF-1 × 8) & โซลาร์ 5.5 kW', scale: '1:100', xray: true },
  { id: 'M-101', cat: 'M', catLabel: 'งานระบบ', title: 'ผังระบบประปา ระบายน้ำคอร์ต ERV/ระบายอากาศปล่องจั่ว & EV', scale: '1:100', xray: true },
];

export const PLAN_SCALE = 29;
export const ELEV_SCALE = 32;
const OX = 535;
const OY = 365;
const px = (x) => +(OX + (x + 2.6) * PLAN_SCALE).toFixed(1);
const pz = (z) => +(OY + (z + 0.2) * PLAN_SCALE).toFixed(1);

export function project3DToSheet(sheetId, pos) {
  if (!pos) return null;
  const [x, y, z] = pos;
  if (sheetId === 'A-201') return { x: +(565 + (x + 2.6) * ELEV_SCALE).toFixed(1), y: +(530 - y * 42).toFixed(1) };
  if (sheetId === 'A-301') return { x: +(565 + (x + 2.6) * ELEV_SCALE).toFixed(1), y: +(490 - y * 38).toFixed(1) };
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

function rect4(x0, z0, x1, z1, cls, partId = '') {
  const a = px(Math.min(x0, x1)), b = pz(Math.min(z0, z1));
  return `<rect x="${a}" y="${b}" width="${Math.abs(px(x1) - px(x0)).toFixed(1)}" height="${Math.abs(pz(z1) - pz(z0)).toFixed(1)}" class="${cls}" ${partId ? `data-part="${partId}"` : ''}/>`;
}

function grid4(meta) {
  const topY = pz(-7.7), botY = pz(7.0);
  const leftX = px(-14.6), rightX = px(9.1);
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
  const spansX = ['5.20', '5.20', '4.40 (คอร์ต)', '5.20'];
  for (let i = 0; i < 4; i++) s += dimH(GX[i], GX[i + 1], topY + 13, spansX[i]);
  s += dimH(GX[0], GX[4], topY - 30, 'รวมกว้าง 20.00 ม. (โรงรถนอร์ดิก + จั่วซ้าย + คอร์ตกลางบ้าน + จั่วขวา)');
  const spansZ = ['4.00', '3.60', '3.60'];
  for (let i = 0; i < 3; i++) s += dimV(GZ[i], GZ[i + 1], leftX + 28, spansZ[i]);
  return s + '</g>';
}

const PORTAL_COLS = [
  [-7.4, -5.8], [-7.4, -1.8], [-7.4, 1.8], [-7.4, 5.4],
  [-2.2, -5.8], [-2.2, -1.8], [-2.2, 1.8], [-2.2, 5.4],
  [2.2, -5.8], [2.2, -1.8], [2.2, 1.8], [2.2, 5.4],
  [7.4, -5.8], [7.4, -1.8], [7.4, 1.8], [7.4, 5.4],
];
const ALL_PILES = [
  [-12.6, -5.8], [-12.6, -1.8], [-12.6, 1.8], [-12.6, 4.2],
  [0.0, -5.8], [0.0, -1.8],
  ...PORTAL_COLS,
];

function steelCols() {
  let s = '<g class="bp-hit" data-part="struct-portal">';
  for (const [x, z] of PORTAL_COLS) s += `<rect x="${px(x) - 4}" y="${pz(z) - 4}" width="8" height="8" class="cad-col"/>`;
  return s + '</g>';
}

function renderA101(meta) {
  let s = grid4(meta);

  // พื้นโซนต่างๆ ของบ้านนอร์ดิกตัว U
  s += rect4(-12.6, -5.8, -7.4, -1.8, 'cad-zone-alt bp-hit', 'arch-carport');
  s += rect4(-12.6, -1.8, -7.4, 4.2, 'cad-zone-deck bp-hit', 'arch-carport');
  s += rect4(-7.4, -5.8, -2.2, -1.8, 'cad-zone bp-hit', 'fit-kitchen');
  s += rect4(-7.4, -1.8, -2.2, 5.4, 'cad-zone-alt bp-hit', 'fit-living-loft');
  s += rect4(-2.2, -5.8, 2.2, -1.8, 'cad-zone bp-hit', 'arch-bridge');
  s += rect4(2.2, 1.4, 7.4, 5.4, 'cad-zone bp-hit', 'fit-master');
  s += rect4(2.2, -1.8, 7.4, 1.4, 'cad-zone-wet bp-hit', 'fit-master');
  s += rect4(2.2, -5.8, 7.4, -1.8, 'cad-zone bp-hit', 'fit-beds-right');

  // คอร์ตสวนเซนกลางบ้าน (ชานไม้ 3 ด้าน + กรวดขาว + ต้นไม้ประธาน!)
  s += rect4(-2.2, -1.8, 2.2, 5.4, 'cad-zone-deck bp-hit', 'arch-courtyard');
  s += `<g class="bp-hit" data-part="arch-courtyard">
    <rect x="${px(-1.32)}" y="${pz(-0.82)}" width="${(2.64 * PLAN_SCALE).toFixed(1)}" height="${(6.22 * PLAN_SCALE).toFixed(1)}" fill="rgba(76,158,92,0.16)" stroke="#3e8e55" stroke-width="1.6" stroke-dasharray="4 3"/>
    <circle cx="${px(0)}" cy="${pz(1.45)}" r="28" fill="rgba(68,150,82,0.28)" stroke="#2f7d46" stroke-width="1.5"/>
    <circle cx="${px(0)}" cy="${pz(1.45)}" r="4" fill="#2f7d46"/>
    <text x="${px(0)}" y="${pz(3.55)}" text-anchor="middle" class="cad-rtitle">คอร์ตสวนเซน</text>
    <text x="${px(0)}" y="${pz(4.25)}" text-anchor="middle" class="cad-small">4.4 × 7.2 ม. (เปิดสู่ท้องฟ้า)</text>
  </g>`;

  // ผนังภายนอก & กั้นห้อง
  s += `<g class="cad-wall bp-hit" data-part="arch-wall-ext">
    <polyline points="${px(-7.4)},${pz(5.4)} ${px(-7.4)},${pz(-5.8)} ${px(-2.2)},${pz(-5.8)}" fill="none" stroke-width="3"/>
    <polyline points="${px(2.2)},${pz(-5.8)} ${px(7.4)},${pz(-5.8)} ${px(7.4)},${pz(5.4)}" fill="none" stroke-width="3"/>
    ${rect4(-12.6, -5.8, -7.4, -1.8, 'cad-wall-outer')}
    <line x1="${px(2.2)}" y1="${pz(1.4)}" x2="${px(7.4)}" y2="${pz(1.4)}" stroke-width="2"/>
    <line x1="${px(2.2)}" y1="${pz(-1.8)}" x2="${px(7.4)}" y2="${pz(-1.8)}" stroke-width="2"/>
    <line x1="${px(4.6)}" y1="${pz(-5.8)}" x2="${px(4.6)}" y2="${pz(1.4)}" stroke-width="2"/>
  </g>`;

  // กระจกจั่วหน้าคู่ + กระจกรอบคอร์ต 3 ด้าน
  s += `<g class="cad-glass bp-hit" data-part="arch-gable-glass">
    <line x1="${px(-7.2)}" y1="${pz(5.4)}" x2="${px(-2.4)}" y2="${pz(5.4)}"/>
    <line x1="${px(2.4)}" y1="${pz(5.4)}" x2="${px(7.2)}" y2="${pz(5.4)}"/>
  </g>`;
  s += `<g class="cad-glass bp-hit" data-part="arch-court-glass">
    <line x1="${px(-2.2)}" y1="${pz(-1.6)}" x2="${px(-2.2)}" y2="${pz(5.2)}"/>
    <line x1="${px(2.2)}" y1="${pz(-1.6)}" x2="${px(2.2)}" y2="${pz(5.2)}"/>
    <line x1="${px(-2.0)}" y1="${pz(-1.8)}" x2="${px(2.0)}" y2="${pz(-1.8)}"/>
    <line x1="${px(-2.0)}" y1="${pz(-5.8)}" x2="${px(2.0)}" y2="${pz(-5.8)}"/>
  </g>`;

  // เฟอร์นิเจอร์ & บันไดขึ้นชั้นลอย
  s += rect4(-6.5, 1.2, -5.4, 4.0, 'cad-furn bp-hit', 'fit-living-loft');
  s += rect4(-4.9, 1.9, -3.8, 3.3, 'cad-furn bp-hit', 'fit-living-loft');
  s += rect4(-7.2, -5.65, -2.5, -4.95, 'cad-furn bp-hit', 'fit-kitchen');
  s += rect4(-5.8, -3.6, -2.9, -2.85, 'cad-furn bp-hit', 'fit-kitchen');
  s += rect4(-1.2, -4.4, 1.2, -3.2, 'cad-furn bp-hit', 'fit-kitchen');
  s += rect4(4.6, 2.3, 6.8, 4.4, 'cad-furn bp-hit', 'fit-master');
  s += rect4(5.4, -1.2, 7.1, -0.2, 'cad-mep-water-fill bp-hit', 'fit-master');
  s += rect4(4.9, -5.2, 6.9, -3.2, 'cad-furn bp-hit', 'fit-beds-right');
  s += rect4(2.6, -5.2, 4.1, -3.3, 'cad-furn bp-hit', 'fit-beds-right');
  s += `<g class="cad-stair bp-hit" data-part="fit-living-loft">`;
  for (let i = 0; i < 10; i++) {
    const z = 0.5 - i * 0.24;
    s += `<line x1="${px(-7.2)}" y1="${pz(z)}" x2="${px(-6.25)}" y2="${pz(z)}"/>`;
  }
  s += `</g>`;

  // ชื่อห้อง
  s += `<text x="${px(-10.0)}" y="${pz(1.2)}" text-anchor="middle" class="cad-rtitle">โรงจอดรถ 2 คัน</text>`;
  s += `<text x="${px(-10.0)}" y="${pz(-3.8)}" text-anchor="middle" class="cad-rsub">เก็บของ/ระบบไฟ</text>`;
  s += `<text x="${px(-4.6)}" y="${pz(0.4)}" text-anchor="middle" class="cad-rtitle">โถงนั่งเล่นจั่วสูง</text>`;
  s += `<text x="${px(-4.8)}" y="${pz(-4.2)}" text-anchor="middle" class="cad-rsub">ครัว (ใต้ชั้นลอย)</text>`;
  s += `<text x="${px(0)}" y="${pz(-2.45)}" text-anchor="middle" class="cad-rsub">สะพานอาหาร</text>`;
  s += `<text x="${px(4.8)}" y="${pz(5.05)}" text-anchor="middle" class="cad-rtitle">Master Bedroom</text>`;
  s += `<text x="${px(4.8)}" y="${pz(-0.1)}" text-anchor="middle" class="cad-small">Master Bath</text>`;
  s += `<text x="${px(4.8)}" y="${pz(-2.4)}" text-anchor="middle" class="cad-rsub">ห้องนอน 2 &amp; 3</text>`;

  // เส้นแนวตัด A–A ผ่าขวางแนวจั่วคู่และต้นไม้คอร์ต! (Z = +1.8)
  s += `<g class="cad-sec-line"><line x1="${px(-13.4)}" y1="${pz(1.8)}" x2="${px(8.4)}" y2="${pz(1.8)}" stroke-dasharray="12 4 3 4"/>
    <text x="${px(-13.2)}" y="${pz(1.8) - 6}">A</text><text x="${px(8.0)}" y="${pz(1.8) - 6}">A</text></g>`;
  s += steelCols();
  s += northArrow(995, 92);
  return s;
}

function renderA102(meta) {
  let s = grid4(meta);

  // พื้นชั้นลอย Loft (+3.05 ม.) ปีกซ้ายหลัง + ช่องเปิดจั่วสูง + หลังคา Skylight สะพานเชื่อม
  s += rect4(-7.4, -5.8, -2.2, -1.8, 'cad-zone bp-hit', 'fit-living-loft');
  s += `<g class="cad-void bp-hit" data-part="arch-gable-glass">${rect4(-7.3, -1.75, -2.3, 5.3, 'cad-void-box')}
    <line x1="${px(-7.3)}" y1="${pz(-1.75)}" x2="${px(-2.3)}" y2="${pz(5.3)}"/>
    <line x1="${px(-2.3)}" y1="${pz(-1.75)}" x2="${px(-7.3)}" y2="${pz(5.3)}"/>
    <text x="${px(-4.8)}" y="${pz(1.8)}" text-anchor="middle" class="cad-mark">OPEN TO LIVING (สูง 5.8 ม.)</text></g>`;
  s += rect4(-2.2, -5.8, 2.2, -1.8, 'cad-zone-alt bp-hit', 'arch-bridge');
  s += `<g class="bp-hit" data-part="arch-bridge">${rect4(-1.3, -4.6, 1.3, -3.0, 'cad-win-box')}
    <text x="${px(0)}" y="${pz(-3.7)}" text-anchor="middle" class="cad-mark">SKYLIGHT</text></g>`;
  s += `<g class="cad-void bp-hit" data-part="fit-master">${rect4(2.3, -5.7, 7.3, 5.3, 'cad-void-box')}
    <text x="${px(4.8)}" y="${pz(-0.2)}" text-anchor="middle" class="cad-rsub">โถงฝ้าลาดจั่วสูงปีกห้องนอน</text></g>`;

  // เฟอร์นิเจอร์ชั้นลอย Loft (โต๊ะทำงานมองลงคอร์ต + ชั้นหนังสือ)
  s += rect4(-5.4, -3.2, -3.1, -2.3, 'cad-furn bp-hit', 'fit-living-loft');
  s += rect4(-7.25, -5.65, -2.4, -5.2, 'cad-furn bp-hit', 'fit-living-loft');
  s += `<line x1="${px(-6.25)}" y1="${pz(-1.82)}" x2="${px(-2.3)}" y2="${pz(-1.82)}" class="cad-accent-line bp-hit" data-part="fit-living-loft"/>`;
  s += `<text x="${px(-4.8)}" y="${pz(-3.9)}" text-anchor="middle" class="cad-rtitle">ชั้นลอย Loft (+3.05 ม.)</text>`;
  s += `<text x="${px(-4.8)}" y="${pz(-3.3)}" text-anchor="middle" class="cad-small">20.8 ตร.ม. · ราวกันตกเหล็กดำ</text>`;
  s += `<text x="${px(0)}" y="${pz(1.6)}" text-anchor="middle" class="cad-small">คอร์ตสวนเปิดโล่งสู่ท้องฟ้า</text>`;
  s += steelCols();
  s += northArrow(995, 92);
  return s;
}

function renderA201(meta) {
  const scX = ELEV_SCALE, scY = 42, by = 530;
  const ex = (x) => +(565 + (x + 2.6) * scX).toFixed(1);
  const ey = (y) => +(by - y * scY).toFixed(1);
  let s = '';
  for (const lv of meta.elevations.filter((e) => e.y >= 0)) {
    const Y = ey(lv.y);
    s += `<g class="cad-datum"><line x1="55" y1="${Y}" x2="995" y2="${Y}" stroke-dasharray="7 4"/>
      <text x="64" y="${Y - 4}">${lv.label}</text></g>`;
  }
  s += `<line x1="50" y1="${by}" x2="1010" y2="${by}" stroke="currentColor" stroke-width="2.2"/>`;
  s += `<text x="${ex(-2.6)}" y="${ey(-1.3)}" text-anchor="middle" class="cad-rtitle">รูปด้านหน้า (FRONT ELEVATION · จั่วคู่นอร์ดิก 47° &amp; คอร์ตกลางบ้าน)</text>`;

  // โรงรถนอร์ดิกฝั่งซ้าย
  s += `<rect x="${ex(-12.6)}" y="${ey(3.38)}" width="${5.2 * scX}" height="${0.22 * scY}" class="cad-roof-fill bp-hit" data-part="arch-carport"/>`;
  s += `<rect x="${ex(-12.6)}" y="${ey(3.25)}" width="${0.2 * scX}" height="${3.25 * scY}" class="cad-struct-cut bp-hit" data-part="struct-carport-steel"/>`;
  s += `<text x="${ex(-10.0)}" y="${ey(1.6)}" text-anchor="middle" class="cad-small">โรงรถระแนงไม้ 2 คัน</text>`;

  // สะพานกระจกเชื่อมหลังคอร์ต + ต้นไม้คอร์ตตรงกลาง
  s += `<rect x="${ex(-2.2)}" y="${ey(YEAVE + 0.14)}" width="${4.4 * scX}" height="${(YEAVE + 0.14 - Y1) * scY}" class="cad-glass-box bp-hit" data-part="arch-bridge"/>`;
  s += `<circle cx="${ex(0)}" cy="${ey(2.4)}" r="34" fill="rgba(68,150,82,0.22)" stroke="#2f7d46" stroke-width="1.5" class="bp-hit" data-part="arch-courtyard"/>`;
  s += `<line x1="${ex(0)}" y1="${ey(0.1)}" x2="${ex(0)}" y2="${ey(1.8)}" stroke="#6b4f35" stroke-width="4"/>`;
  s += `<text x="${ex(0)}" y="${ey(0.65)}" text-anchor="middle" class="cad-small">คอร์ตกลางบ้าน</text>`;

  // จั่วคู่นอร์ดิกซ้าย (-7.4..-2.2) & ขวา (+2.2..+7.4)
  const drawGableFront = (xL, xR, lbl) => {
    const xM = (xL + xR) / 2;
    s += `<polygon points="${ex(xL)},${ey(Y1)} ${ex(xL)},${ey(YEAVE)} ${ex(xM)},${ey(YPEAK + 0.2)} ${ex(xR)},${ey(YEAVE)} ${ex(xR)},${ey(Y1)}" class="cad-elev-body bp-hit" data-part="arch-roof-nordic"/>`;
    s += `<polygon points="${ex(xL + 0.18)},${ey(Y1)} ${ex(xL + 0.18)},${ey(YEAVE - 0.04)} ${ex(xM)},${ey(YPEAK - 0.14)} ${ex(xR - 0.18)},${ey(YEAVE - 0.04)} ${ex(xR - 0.18)},${ey(Y1)}" class="cad-win-box bp-hit" data-part="arch-gable-glass"/>`;
    s += `<line x1="${ex(xL + 0.18)}" y1="${ey(YEAVE - 0.04)}" x2="${ex(xR - 0.18)}" y2="${ey(YEAVE - 0.04)}" stroke="currentColor" stroke-width="1.8"/>`;
    s += `<line x1="${ex(xM)}" y1="${ey(Y1)}" x2="${ex(xM)}" y2="${ey(YPEAK - 0.14)}" stroke="currentColor" stroke-width="1.2"/>`;
    s += `<polyline points="${ex(xL - 0.18)},${ey(YEAVE - 0.1)} ${ex(xM)},${ey(YPEAK + 0.22)} ${ex(xR + 0.18)},${ey(YEAVE - 0.1)}" fill="none" stroke="currentColor" stroke-width="4.5" class="bp-hit" data-part="arch-roof-nordic"/>`;
    s += `<text x="${ex(xM)}" y="${ey(2.0)}" text-anchor="middle" class="cad-rsub">${lbl}</text>`;
  };
  drawGableFront(-7.4, -2.2, 'โถงจั่วสูง + ลอฟท์');
  drawGableFront(2.2, 7.4, 'Master Suite');
  return s;
}

function renderA301(meta) {
  const scX = ELEV_SCALE, scY = 38, by = 490;
  const ex = (x) => +(565 + (x + 2.6) * scX).toFixed(1);
  const ey = (y) => +(by - y * scY).toFixed(1);
  let s = '';
  for (const lv of meta.elevations) {
    const Y = ey(lv.y);
    s += `<g class="cad-datum"><line x1="55" y1="${Y}" x2="995" y2="${Y}" stroke-dasharray="7 4"/><text x="64" y="${Y - 3}">${lv.label}</text></g>`;
  }
  s += `<line x1="50" y1="${by}" x2="1010" y2="${by}" stroke="currentColor" stroke-width="2"/>`;
  s += `<text x="${ex(-5.2)}" y="${ey(-4.15)}" text-anchor="middle" class="cad-rtitle">รูปตัด A–A (จั่วคู่โครงเหล็ก H-Beam · ชั้นลอย Loft · คอร์ตกลางบ้าน)</text>`;

  // เสาเข็ม 5 แนว (เว้นดินธรรมชาติตรงกลาง X: -2.2..+2.2 ให้รากต้นไม้เติบโต!)
  for (const x of GX) {
    s += `<rect x="${ex(x) - 3.5}" y="${ey(-0.95)}" width="7" height="${2.55 * scY}" class="cad-struct-cut bp-hit" data-part="struct-pile"/>`;
    s += `<rect x="${ex(x) - 11}" y="${ey(-0.45)}" width="22" height="${0.5 * scY}" class="cad-struct-cut bp-hit" data-part="struct-pile"/>`;
  }
  // โรงรถเหล็กฝั่งซ้าย
  s += `<rect x="${ex(-12.6) - 3.5}" y="${ey(3.25)}" width="7" height="${3.25 * scY}" class="cad-struct-cut bp-hit" data-part="struct-carport-steel"/>`;
  s += `<rect x="${ex(-12.6)}" y="${ey(3.32)}" width="${5.2 * scX}" height="${0.22 * scY}" class="cad-struct-cut bp-hit" data-part="struct-carport-steel"/>`;

  // พอร์ทัลเฟรมเหล็กจั่วคู่ + พื้นชั้น 1 + ชั้นลอย Loft (+3.05) + โซลาร์ลาดนอกซ้าย
  const drawPortalSec = (xL, xR) => {
    const xM = (xL + xR) / 2;
    s += `<rect x="${ex(xL)}" y="${ey(Y1)}" width="${5.2 * scX}" height="${0.18 * scY}" class="cad-struct-cut bp-hit" data-part="struct-pile"/>`;
    s += `<g class="cad-truss bp-hit" data-part="struct-portal">
      <line x1="${ex(xL)}" y1="${ey(Y1)}" x2="${ex(xL)}" y2="${ey(YEAVE)}"/>
      <line x1="${ex(xR)}" y1="${ey(Y1)}" x2="${ex(xR)}" y2="${ey(YEAVE)}"/>
      <line x1="${ex(xL)}" y1="${ey(YEAVE)}" x2="${ex(xM)}" y2="${ey(YPEAK)}"/>
      <line x1="${ex(xM)}" y1="${ey(YPEAK)}" x2="${ex(xR)}" y2="${ey(YEAVE)}"/>
    </g>`;
  };
  drawPortalSec(-7.4, -2.2);
  drawPortalSec(2.2, 7.4);
  // พื้นชั้นลอย Loft ในจั่วซ้าย + แผงโซลาร์บนลาดนอกซ้าย
  s += `<rect x="${ex(-7.35)}" y="${ey(YLOFT)}" width="${5.1 * scX}" height="${0.22 * scY}" class="cad-struct-cut bp-hit" data-part="struct-loft-deck"/>`;
  s += `<line x1="${ex(-7.22)}" y1="${ey(YEAVE + 0.35)}" x2="${ex(-5.04)}" y2="${ey(YPEAK - 0.1)}" stroke="#1d4ed8" stroke-width="5" class="bp-hit" data-part="elec-solar"/>`;

  // คอร์ตสวนตรงกลาง + ต้นไม้ + ท่อ French Drain ใต้คอร์ต + ลูกศรลม Stack Effect!
  s += `<circle cx="${ex(0)}" cy="${ey(2.35)}" r="30" fill="rgba(68,150,82,0.22)" stroke="#2f7d46" stroke-width="1.5" class="bp-hit" data-part="arch-courtyard"/>`;
  s += `<line x1="${ex(0)}" y1="${ey(0.05)}" x2="${ex(0)}" y2="${ey(1.7)}" stroke="#6b4f35" stroke-width="3.5"/>`;
  s += `<circle cx="${ex(0)}" cy="${ey(-0.45)}" r="5" class="cad-mep-rain bp-hit" data-part="drain-court-rain"/>`;
  s += `<g class="bp-hit" data-part="hvac-erv-stack" style="color:#ea580c">
    <path d="M${ex(-0.5)},${ey(1.35)} Q${ex(-2.8)},${ey(1.65)} ${ex(-4.6)},${ey(5.5)}" fill="none" stroke="#ea580c" stroke-width="2.2" stroke-dasharray="6 4" marker-end="url(#arr)"/>
    <path d="M${ex(0.5)},${ey(1.35)} Q${ex(2.8)},${ey(1.65)} ${ex(4.6)},${ey(5.5)}" fill="none" stroke="#ea580c" stroke-width="2.2" stroke-dasharray="6 4" marker-end="url(#arr)"/>
  </g>`;

  s += `<text x="${ex(-10.0)}" y="${ey(1.6)}" text-anchor="middle" class="cad-small">โรงรถ 2 คัน</text>`;
  s += `<text x="${ex(-4.8)}" y="${ey(1.7)}" text-anchor="middle" class="cad-rsub">โถงนั่งเล่น / ครัว</text>`;
  s += `<text x="${ex(-4.8)}" y="${ey(3.75)}" text-anchor="middle" class="cad-mark">ชั้นลอย Loft (+3.05)</text>`;
  s += `<text x="${ex(0)}" y="${ey(-1.15)}" text-anchor="middle" class="cad-small">ดินเดิม+French Drain</text>`;
  s += `<text x="${ex(0)}" y="${ey(3.95)}" text-anchor="middle" class="cad-mark">ลมเย็นคอร์ต → ปล่องจั่ว</text>`;
  s += `<text x="${ex(4.8)}" y="${ey(1.9)}" text-anchor="middle" class="cad-rsub">Master Suite (จั่วสูง)</text>`;
  return s;
}

function renderS101(meta) {
  let s = grid4(meta);
  s += `<g class="cad-beam bp-hit" data-part="struct-pile">`;
  for (const z of [-5.8, -1.8]) s += `<line x1="${px(-12.6)}" y1="${pz(z)}" x2="${px(7.4)}" y2="${pz(z)}"/>`;
  for (const z of [1.8, 5.4]) {
    s += `<line x1="${px(-7.4)}" y1="${pz(z)}" x2="${px(-2.2)}" y2="${pz(z)}"/>`;
    s += `<line x1="${px(2.2)}" y1="${pz(z)}" x2="${px(7.4)}" y2="${pz(z)}"/>`;
  }
  for (const x of [-7.4, -2.2, 2.2, 7.4]) s += `<line x1="${px(x)}" y1="${pz(-5.8)}" x2="${px(x)}" y2="${pz(5.4)}"/>`;
  s += `<line x1="${px(-12.6)}" y1="${pz(-5.8)}" x2="${px(-12.6)}" y2="${pz(4.2)}"/>`;
  s += `<line x1="${px(-12.6)}" y1="${pz(4.2)}" x2="${px(-7.4)}" y2="${pz(4.2)}"/>`;
  s += `</g>`;

  for (const [x, z] of ALL_PILES) {
    const X = px(x), Z = pz(z);
    s += `<g class="bp-hit" data-part="struct-pile">
      <rect x="${X - 11}" y="${Z - 11}" width="22" height="22" class="cad-footing"/>
      <rect x="${X - 4}" y="${Z - 4}" width="8" height="8" class="cad-col"/>
      <circle cx="${X}" cy="${Z}" r="2.6" class="cad-pile-dot"/>
    </g>`;
  }
  s += `<rect x="${px(-1.6)}" y="${pz(-1.2)}" width="${(3.2 * PLAN_SCALE).toFixed(1)}" height="${(6.4 * PLAN_SCALE).toFixed(1)}" fill="rgba(76,158,92,0.12)" stroke="#3e8e55" stroke-dasharray="5 4"/>`;
  s += `<text x="${px(0)}" y="${pz(1.9)}" text-anchor="middle" class="cad-rsub">เว้นดินธรรมชาติ</text>`;
  s += `<text x="${px(0)}" y="${pz(2.6)}" text-anchor="middle" class="cad-small">(ไม่เทคาน/พื้นใต้ต้นไม้)</text>`;
  s += `<text x="${px(-2.6)}" y="${pz(7.7)}" text-anchor="middle" class="cad-mark">เสาเข็ม I-22 รวม 22 ต้น · ฐานราก F1 · คานคอดิน GB1 (20×45 ซม.) โอบคอร์ตตัว U</text>`;
  return s;
}

function renderS102(meta) {
  let s = grid4(meta);
  s += rect4(-7.4, -5.8, -2.2, -1.8, 'cad-slab-cb bp-hit', 'struct-loft-deck');
  s += rect4(-2.2, -5.8, 2.2, -1.8, 'cad-slab-ps bp-hit', 'struct-carport-steel');
  s += rect4(-12.6, -5.8, -7.4, 4.2, 'cad-slab-ps bp-hit', 'struct-carport-steel');
  // ตงเหล็กชั้นลอย Loft (MF-1)
  s += `<g class="cad-accent-line bp-hit" data-part="struct-loft-deck">`;
  for (let x = -6.8; x <= -2.8; x += 1.0) s += `<line x1="${px(x)}" y1="${pz(-5.8)}" x2="${px(x)}" y2="${pz(-1.8)}"/>`;
  s += `<line x1="${px(-7.4)}" y1="${pz(-1.8)}" x2="${px(-2.2)}" y2="${pz(-1.8)}"/>`;
  s += `</g>`;
  // คานเหล็กโรงรถ & สะพาน
  s += `<g class="cad-beam bp-hit" data-part="struct-carport-steel">`;
  for (const z of [-5.8, -1.8, 1.8, 4.2]) s += `<line x1="${px(-12.6)}" y1="${pz(z)}" x2="${px(-7.4)}" y2="${pz(z)}"/>`;
  for (const z of [-5.8, -3.8, -1.8]) s += `<line x1="${px(-2.2)}" y1="${pz(z)}" x2="${px(2.2)}" y2="${pz(z)}"/>`;
  s += `</g>${steelCols()}`;
  s += `<text x="${px(-4.8)}" y="${pz(-3.7)}" text-anchor="middle" class="cad-rtitle">MF-1 โครงเหล็กชั้นลอย (+3.05)</text>`;
  s += `<text x="${px(-4.8)}" y="${pz(-3.0)}" text-anchor="middle" class="cad-small">H-200×100 + ตงทุก 1.0 ม.</text>`;
  s += `<text x="${px(0)}" y="${pz(-3.7)}" text-anchor="middle" class="cad-small">คานเหล็กสะพาน Skylight</text>`;
  s += `<text x="${px(-10.0)}" y="${pz(0.2)}" text-anchor="middle" class="cad-rsub">SB-1 โครงเหล็กโรงรถ</text>`;
  return s;
}

function renderS103(meta) {
  let s = grid4(meta);
  // หลังคาจั่วคู่ 2 ปีก + สะพาน + โรงรถ
  s += rect4(-7.58, -6.02, -2.02, 5.62, 'cad-roof-outline bp-hit', 'arch-roof-nordic');
  s += rect4(2.02, -6.02, 7.58, 5.62, 'cad-roof-outline bp-hit', 'arch-roof-nordic');
  s += rect4(-2.2, -5.9, 2.2, -1.7, 'cad-slab-ps bp-hit', 'arch-bridge');
  s += rect4(-12.75, -5.9, -7.4, 4.35, 'cad-slab-ps bp-hit', 'arch-carport');

  // พอร์ทัลเฟรม 8 เฟรม (PF-1) + สันจั่ว 2 แนว + แปหลังคา
  s += `<g class="cad-purlin bp-hit" data-part="struct-portal">`;
  for (const xM of [-4.8, 4.8]) {
    s += `<line x1="${px(xM)}" y1="${pz(-6.02)}" x2="${px(xM)}" y2="${pz(5.62)}" class="cad-ridge"/>`;
    for (const dx of [-1.9, -0.95, 0.95, 1.9]) s += `<line x1="${px(xM + dx)}" y1="${pz(-5.9)}" x2="${px(xM + dx)}" y2="${pz(5.5)}"/>`;
  }
  for (let i = 0; i < GZ.length; i++) {
    const z = GZ[i];
    s += `<line x1="${px(-7.4)}" y1="${pz(z)}" x2="${px(-2.2)}" y2="${pz(z)}" class="cad-truss-plan"/>`;
    s += `<line x1="${px(2.2)}" y1="${pz(z)}" x2="${px(7.4)}" y2="${pz(z)}" class="cad-truss-plan"/>`;
    s += `<text x="${px(-4.8)}" y="${pz(z) + 12}" text-anchor="middle" class="cad-mark">PF-${i + 1}</text>`;
    s += `<text x="${px(4.8)}" y="${pz(z) + 12}" text-anchor="middle" class="cad-mark">PF-${i + 5}</text>`;
  }
  s += `</g>`;

  // แผงโซลาร์ 10 แผงแนบลาดนอกปีกซ้าย (5.5 kWp)
  s += `<g class="bp-hit" data-part="elec-solar">`;
  for (let r = 0; r < 5; r++) {
    const z0 = -4.9 + r * 2.02;
    s += rect4(-7.22, z0, -6.18, z0 + 1.86, 'cad-solar');
    s += rect4(-6.08, z0, -5.04, z0 + 1.86, 'cad-solar');
  }
  s += `<text x="${px(-6.1)}" y="${pz(6.5)}" text-anchor="middle" class="cad-mark">SOLAR 5.5 kWp (10 × 550W)</text></g>`;
  s += `<text x="${px(4.8)}" y="${pz(6.5)}" text-anchor="middle" class="cad-rsub">จั่วเหล็ก H-250×125 · 47°</text>`;
  s += northArrow(995, 92);
  return s;
}

function renderM101(meta) {
  let s = grid4(meta);
  s += rect4(-7.4, -5.8, -2.2, 5.4, 'cad-ghost-wall');
  s += rect4(2.2, -5.8, 7.4, 5.4, 'cad-ghost-wall');
  s += rect4(-2.2, -5.8, 2.2, -1.8, 'cad-ghost-wall');

  // ประปา 2,000L + ท่อไป 3 ห้องน้ำ + รดน้ำกลางคอร์ต
  s += `<circle cx="${px(5.2)}" cy="${pz(-6.9)}" r="13" class="cad-mep-water-fill bp-hit" data-part="w-tank-pump"/>`;
  s += `<text x="${px(5.2)}" y="${pz(-7.75)}" text-anchor="middle" class="cad-small">น้ำดี 2,000L</text>`;
  s += `<g class="cad-mep-water bp-hit" data-part="w-court-drip">
    <polyline points="${px(6.4)},${pz(-6.9)} ${px(6.4)},${pz(0.8)}" fill="none"/>
    <polyline points="${px(6.4)},${pz(-5.5)} ${px(-4.8)},${pz(-5.5)}" fill="none"/>
    <polyline points="${px(2.4)},${pz(-1.4)} ${px(0)},${pz(-1.4)} ${px(0)},${pz(3.6)}" fill="none" stroke-dasharray="5 3"/>
  </g>`;

  // ระบายน้ำ & บำบัด 1,600L + French Drain ใต้คอร์ตกลางบ้าน!
  s += `<circle cx="${px(2.2)}" cy="${pz(-7.2)}" r="14" class="cad-mep-drain-fill bp-hit" data-part="drain-septic"/>`;
  s += `<text x="${px(2.2)}" y="${pz(-8.05)}" text-anchor="middle" class="cad-small">บำบัด 1,600L</text>`;
  s += `<polyline points="${px(-3.85)},${pz(-7.05)} ${px(2.2)},${pz(-7.2)} ${px(8.5)},${pz(-7.2)} ${px(8.5)},${pz(6.5)}" fill="none" class="cad-mep-drain bp-hit" data-part="drain-septic"/>`;
  s += `<g class="cad-mep-rain bp-hit" data-part="drain-court-rain">
    <line x1="${px(-2.1)}" y1="${pz(-5.8)}" x2="${px(-2.1)}" y2="${pz(5.3)}"/>
    <line x1="${px(2.1)}" y1="${pz(-5.8)}" x2="${px(2.1)}" y2="${pz(5.3)}"/>
    <polyline points="${px(-2.1)},${pz(5.3)} ${px(2.1)},${pz(5.3)}" fill="none"/>
    <line x1="${px(0)}" y1="${pz(-0.6)}" x2="${px(0)}" y2="${pz(6.8)}" stroke-width="3"/>
    <text x="${px(0)}" y="${pz(3.2)}" text-anchor="middle" class="cad-small">French Drain คอร์ต</text>
  </g>`;

  // ไฟฟ้า MDB + อินเวอร์เตอร์ + EV Wallbox ฝั่งโรงรถ
  s += rect4(-7.9, -0.2, -7.4, 0.5, 'cad-mep-elec-fill bp-hit', 'elec-mdb-ev');
  s += rect4(-7.9, 1.2, -7.4, 1.8, 'cad-mep-elec-fill bp-hit', 'elec-mdb-ev');
  s += `<text x="${px(-9.8)}" y="${pz(1.5)}" text-anchor="middle" class="cad-small">MDB / Inverter / EV 7.4kW</text>`;

  // ERV + ปล่องระบายลมร้อนยอดจั่ว (Stack Vent) + แอร์หลังบ้าน
  s += rect4(-0.9, -4.3, 0.9, -3.3, 'cad-mep-hvac-fill bp-hit', 'hvac-erv-stack');
  s += `<text x="${px(0)}" y="${pz(-4.6)}" text-anchor="middle" class="cad-small">ERV 450 CMH</text>`;
  s += `<g class="cad-mep-hvac bp-hit" data-part="hvac-erv-stack">
    <polyline points="${px(0)},${pz(-3.8)} ${px(-4.8)},${pz(-3.8)} ${px(-4.8)},${pz(5.2)}" fill="none" marker-end="url(#arr)"/>
    <polyline points="${px(0)},${pz(-3.8)} ${px(4.8)},${pz(-3.8)} ${px(4.8)},${pz(5.2)}" fill="none" marker-end="url(#arr)"/>
  </g>`;
  for (const ox of [-5.8, 3.4, 6.2]) s += `<rect x="${px(ox) - 10}" y="${pz(-6.55)}" width="20" height="9" class="cad-mep-hvac-fill bp-hit" data-part="hvac-ac"/>`;
  s += `<text x="${px(-2.6)}" y="${pz(7.7)}" text-anchor="middle" class="cad-rsub">น้ำเงิน: ประปา/รดน้ำคอร์ต · เขียว/ฟ้า: บำบัด &amp; French Drain คอร์ต · เหลือง: โซลาร์/EV · ส้ม: ERV ปล่องจั่ว &amp; แอร์</text>`;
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