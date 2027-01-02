// ชุดแบบก่อสร้าง 2D ครบ 8 แผ่นสำหรับอาคารหลังที่ 2: HM-02 อาคารหอพัก 3 ชั้น 18 ห้อง (22.40 × 9.20 ม.)
import { Y1, Y2, Y3, YR, YEAVE, YPEAK, YTOWER, GX, GZ } from './hm02-data.js';
import { northArrow, titleBlock } from '../bp-arch.js';

export const SHEETS = [
  { id: 'A-101', cat: 'A', catLabel: 'สถาปัตย์', title: 'แปลนพื้นชั้น 1 (ห้อง 101–106 & ล็อบบี้)', scale: '1:125', cut: 1 },
  { id: 'A-102', cat: 'A', catLabel: 'สถาปัตย์', title: 'แปลนพื้นชั้น 2–3 (Typical · 201–306)', scale: '1:125', cut: 2 },
  { id: 'A-201', cat: 'A', catLabel: 'สถาปัตย์', title: 'รูปด้านหน้า (อาคาร 3 ชั้น & แผงฉลุ)', scale: '1:125', cut: 4 },
  { id: 'A-301', cat: 'A', catLabel: 'สถาปัตย์', title: 'รูปตัด A–A (เสาเข็ม · 3 ชั้น · ดาดฟ้าแท็งก์)', scale: '1:125', cut: 4 },
  { id: 'S-101', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนฐานราก เสาเข็ม 32 ต้น & คานคอดิน', scale: '1:125', xray: true },
  { id: 'S-102', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนโครงสร้างคาน–พื้นชั้น 2–3', scale: '1:125', xray: true },
  { id: 'S-103', cat: 'S', catLabel: 'โครงสร้าง', title: 'แปลนโครงหลังคา 7 ช่วง · โซลาร์ & แท็งก์น้ำ', scale: '1:125', xray: true },
  { id: 'M-101', cat: 'M', catLabel: 'งานระบบ', title: 'ผังระบบหอพัก 18 ห้อง (ประปา บำบัด MDB แอร์)', scale: '1:125', xray: true },
];

export const PLAN_SCALE = 28;
export const ELEV_SCALE = 26;
const OX = 500;
const OY = 345;
const px = (x) => +(OX + (x - 0.4) * PLAN_SCALE).toFixed(1);
const pz = (z) => +(OY + z * PLAN_SCALE).toFixed(1);

export function project3DToSheet(sheetId, pos) {
  if (!pos) return null;
  const [x, y, z] = pos;
  if (sheetId === 'A-201') return { x: +(575 + (x - 0.4) * ELEV_SCALE).toFixed(1), y: +(530 - y * ELEV_SCALE).toFixed(1) };
  if (sheetId === 'A-301') return { x: +(520 + z * 34).toFixed(1), y: +(500 - y * 24).toFixed(1) };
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

function grid2(meta) {
  const topY = pz(-7.4), botY = pz(7.2);
  const leftX = px(-13.2), rightX = px(13.6);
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
  for (let i = 0; i < 7; i++) s += dimH(GX[i], GX[i + 1], topY + 14, '3.20');
  s += dimH(GX[0], GX[7], topY - 28, 'รวมกว้าง 22.40 ม. (ห้องพัก 6 ช่วง + หอบันได 1 ช่วง)');
  s += dimV(-4.6, -2.8, leftX + 28, '1.80');
  s += dimV(-2.8, 2.8, leftX + 28, '5.60');
  s += dimV(2.8, 4.6, leftX + 28, '1.80');
  return s + '</g>';
}

function rect2(x0, z0, x1, z1, cls, partId = '') {
  const a = px(Math.min(x0, x1)), b = pz(Math.min(z0, z1));
  return `<rect x="${a}" y="${b}" width="${Math.abs(px(x1) - px(x0))}" height="${Math.abs(pz(z1) - pz(z0))}" class="${cls}" ${partId ? `data-part="${partId}"` : ''}/>`;
}

function cols2() {
  let s = '<g class="bp-hit" data-part="struct-column">';
  for (const x of GX) for (const z of GZ) s += `<rect x="${px(x) - 4.5}" y="${pz(z) - 4.5}" width="9" height="9" class="cad-col"/>`;
  return s + '</g>';
}

function renderPlan(meta, floorNum) {
  let s = grid2(meta);
  const roomTag = floorNum === 1 ? 'fit-rooms-f1' : 'fit-rooms-f2';
  const prefix = floorNum === 1 ? '10' : '20/30';

  // พื้นทางเดิน, ห้องพัก 6 ห้อง, ห้องน้ำ 6 ห้อง และหอบันได
  s += rect2(-10.8, 2.8, 8.4, 4.6, 'cad-zone-deck bp-hit', 'arch-walkway');
  s += rect2(-10.8, -2.8, 8.4, 2.8, 'cad-zone bp-hit', roomTag);
  s += rect2(-10.8, -4.6, 8.4, -2.8, 'cad-zone-wet bp-hit', 'w-fixtures');
  s += rect2(8.4, -4.6, 11.6, 4.6, 'cad-zone-alt bp-hit', 'fit-stair-tower');

  // ผนังหลักและผนังกั้น 6 ห้อง
  s += `<g class="cad-wall bp-hit" data-part="arch-wall-ext">
    ${rect2(-10.8, -4.6, 11.6, 4.6, 'cad-wall-outer')}
    <line x1="${px(-10.8)}" y1="${pz(2.8)}" x2="${px(8.4)}" y2="${pz(2.8)}"/>
    <line x1="${px(-10.8)}" y1="${pz(-2.8)}" x2="${px(8.4)}" y2="${pz(-2.8)}"/>`;
  for (let i = 1; i <= 6; i++) s += `<line x1="${px(GX[i])}" y1="${pz(-4.6)}" x2="${px(GX[i])}" y2="${pz(2.8)}"/>`;
  s += `</g>`;

  // เฟอร์นิเจอร์ & ชื่อห้องทั้ง 6 ห้อง
  for (let i = 0; i < 6; i++) {
    const x0 = GX[i], xc = x0 + 1.6;
    s += rect2(x0 + 1.15, -1.65, x0 + 2.8, 0.35, 'cad-furn bp-hit', roomTag);
    s += rect2(x0 + 0.18, 0.45, x0 + 0.72, 1.85, 'cad-furn');
    s += `<line x1="${px(x0 + 1.55)}" y1="${pz(2.8)}" x2="${px(x0 + 2.82)}" y2="${pz(2.8)}" class="cad-glass bp-hit" data-part="arch-doors-wins"/>`;
    s += `<line x1="${px(x0 + 0.7)}" y1="${pz(-4.6)}" x2="${px(x0 + 2.45)}" y2="${pz(-4.6)}" class="cad-glass"/>`;
    s += `<text x="${px(xc)}" y="${pz(1.3)}" text-anchor="middle" class="cad-rtitle">${floorNum === 1 ? '10' + (i + 1) : '20' + (i + 1) + ' / 30' + (i + 1)}</text>`;
    s += `<text x="${px(xc)}" y="${pz(1.85)}" text-anchor="middle" class="cad-rsub">23.7 ตร.ม.</text>`;
    s += `<text x="${px(xc)}" y="${pz(-3.6)}" text-anchor="middle" class="cad-small">ห้องน้ำ</text>`;
  }

  // แผงฉลุ 3 จุดด้านหน้า
  for (const sx of [-10.25, -1.2, 7.9]) {
    s += `<line x1="${px(sx - 0.5)}" y1="${pz(4.75)}" x2="${px(sx + 0.5)}" y2="${pz(4.75)}" class="cad-accent-line bp-hit" data-part="arch-screen"/>`;
  }

  // โถงบันไดปีกขวา + บันไดทางขึ้นชั้น 1
  s += `<g class="cad-stair bp-hit" data-part="fit-stair-tower">${rect2(8.65, -2.2, 11.35, 2.2, 'cad-furn')}`;
  for (let i = 0; i < 8; i++) {
    const z = 1.9 - i * 0.3;
    s += `<line x1="${px(8.7)}" y1="${pz(z)}" x2="${px(9.95)}" y2="${pz(z)}"/>`;
    s += `<line x1="${px(10.05)}" y1="${pz(z)}" x2="${px(11.3)}" y2="${pz(z)}"/>`;
  }
  s += `<text x="${px(10.0)}" y="${pz(3.55)}" text-anchor="middle" class="cad-rtitle">${floorNum === 1 ? 'ล็อบบี้ &amp; MDB' : 'โถงบันได'}</text></g>`;

  if (floorNum === 1) {
    s += rect2(8.4, 4.6, 11.6, 6.0, 'cad-furn bp-hit', 'arch-steps');
    s += `<text x="${px(10.0)}" y="${pz(5.45)}" text-anchor="middle" class="cad-small">บันไดทางขึ้น (+0.60)</text>`;
  }
  s += `<text x="${px(-1.2)}" y="${pz(3.85)}" text-anchor="middle" class="cad-rsub">ระเบียงทางเดินหน้าห้อง กว้าง 1.80 ม. (${prefix}1–6)</text>`;

  // เส้นแนวตัด A-A
  s += `<g class="cad-sec-line"><line x1="${px(0.4)}" y1="${pz(-5.8)}" x2="${px(0.4)}" y2="${pz(6.2)}" stroke-dasharray="12 4 3 4"/>
    <text x="${px(0.4) + 6}" y="${pz(-5.4)}">A</text><text x="${px(0.4) + 6}" y="${pz(6.0)}">A</text></g>`;
  s += cols2();
  s += northArrow(995, 92);
  return s;
}

function renderA201(meta) {
  const sc = ELEV_SCALE, by = 530;
  const ex = (x) => +(575 + (x - 0.4) * sc).toFixed(1);
  const ey = (y) => +(by - y * sc).toFixed(1);
  let s = '';
  for (const lv of meta.elevations.filter((e) => e.y >= 0)) {
    const Y = ey(lv.y);
    s += `<g class="cad-datum"><line x1="55" y1="${Y}" x2="995" y2="${Y}" stroke-dasharray="7 4"/>
      <text x="64" y="${Y - 4}">${lv.label}</text></g>`;
  }
  s += `<line x1="50" y1="${by}" x2="1010" y2="${by}" stroke="currentColor" stroke-width="2.2"/>`;
  s += `<text x="${ex(0.4)}" y="${ey(-1.6)}" text-anchor="middle" class="cad-rtitle">รูปด้านหน้า (FRONT ELEVATION · หอพัก 3 ชั้น 18 ห้อง)</text>`;

  // ตัวอาคารหลัก 3 ชั้น + หอบันไดปีกขวา
  s += `<rect x="${ex(-10.8)}" y="${ey(YR)}" width="${19.2 * sc}" height="${YR * sc}" class="cad-elev-body bp-hit" data-part="arch-wall-ext"/>`;
  s += `<rect x="${ex(8.4)}" y="${ey(YTOWER)}" width="${3.2 * sc}" height="${YTOWER * sc}" class="cad-elev-body bp-hit" data-part="arch-tower"/>`;

  // หลังคาเมทัลชีท + โซลาร์ 16 แผง
  s += `<rect x="${ex(-11.55)}" y="${ey(YPEAK + 0.15)}" width="${20.1 * sc}" height="${(YPEAK + 0.15 - YEAVE) * sc}" class="cad-roof-fill bp-hit" data-part="arch-roof-main"/>`;
  for (let i = 0; i < 8; i++) {
    const x0 = -9.9 + i * 2.15;
    s += `<rect x="${ex(x0)}" y="${ey(11.35)}" width="${1.95 * sc}" height="${0.52 * sc}" class="cad-solar bp-hit" data-part="elec-solar"/>`;
    s += `<rect x="${ex(x0)}" y="${ey(10.72)}" width="${1.95 * sc}" height="${0.52 * sc}" class="cad-solar bp-hit" data-part="elec-solar"/>`;
  }

  // ประตู หน้าต่าง และราวกันตก 3 ชั้น
  for (const yf of [Y1, Y2, Y3]) {
    s += `<line x1="${ex(-10.8)}" y1="${ey(yf)}" x2="${ex(11.6)}" y2="${ey(yf)}" stroke="currentColor" stroke-width="1.8"/>`;
    s += `<rect x="${ex(-10.7)}" y="${ey(yf + 1.05)}" width="${19.05 * sc}" height="${0.92 * sc}" class="cad-glass-box bp-hit" data-part="arch-walkway"/>`;
    for (let i = 0; i < 6; i++) {
      const x0 = GX[i];
      s += `<rect x="${ex(x0 + 0.4)}" y="${ey(yf + 2.12)}" width="${0.86 * sc}" height="${2.12 * sc}" class="cad-stone-fill bp-hit" data-part="arch-doors-wins"/>`;
      s += `<rect x="${ex(x0 + 1.55)}" y="${ey(yf + 2.15)}" width="${1.27 * sc}" height="${1.3 * sc}" class="cad-win-box bp-hit" data-part="arch-doors-wins"/>`;
    }
  }
  // กันสาดชั้น 1 + แผงฉลุ 3 แถวตั้ง + บันไดทางขึ้น
  s += `<rect x="${ex(-10.9)}" y="${ey(3.74)}" width="${22.6 * sc}" height="${0.22 * sc}" class="cad-roof-fill bp-hit" data-part="arch-canopy"/>`;
  for (const sx of [-10.25, -1.2, 7.9]) {
    s += `<rect x="${ex(sx - 0.52)}" y="${ey(YR + 0.15)}" width="${1.04 * sc}" height="${(YR + 0.15 - Y1) * sc}" class="cad-struct-cut bp-hit" data-part="arch-screen"/>`;
  }
  s += `<rect x="${ex(8.35)}" y="${ey(Y1)}" width="${3.2 * sc}" height="${Y1 * sc}" class="cad-stone-fill bp-hit" data-part="arch-steps"/>`;
  return s;
}

function renderA301(meta) {
  const scX = 34, scY = 24, by = 500;
  const cx = (z) => +(520 + z * scX).toFixed(1);
  const cy = (y) => +(by - y * scY).toFixed(1);
  let s = '';
  for (const lv of meta.elevations) {
    const Y = cy(lv.y);
    s += `<g class="cad-datum"><line x1="65" y1="${Y}" x2="965" y2="${Y}" stroke-dasharray="7 4"/><text x="72" y="${Y - 3}">${lv.label}</text></g>`;
  }
  s += `<line x1="65" y1="${by}" x2="965" y2="${by}" stroke="currentColor" stroke-width="2"/>`;

  // เสาเข็ม 4 แนว + ฐานราก + เสา 3 ชั้น
  for (const z of GZ) {
    s += `<rect x="${cx(z) - 4}" y="${cy(-1.1)}" width="8" height="${3.1 * scY}" class="cad-struct-cut bp-hit" data-part="struct-pile"/>`;
    s += `<rect x="${cx(z) - 14}" y="${cy(-0.52)}" width="28" height="${0.58 * scY}" class="cad-struct-cut bp-hit" data-part="struct-footing"/>`;
    s += `<rect x="${cx(z) - 4.5}" y="${cy(YR)}" width="9" height="${(YR + 0.52) * scY}" class="cad-struct-cut bp-hit" data-part="struct-column"/>`;
  }
  // พื้น 3 ชั้น + คานอเส + กันสาดชั้น 1
  for (const yf of [Y1, Y2, Y3, YR]) {
    s += `<rect x="${cx(-4.7)}" y="${cy(yf)}" width="${9.4 * scX}" height="${0.25 * scY}" class="cad-struct-cut bp-hit" data-part="struct-slab"/>`;
  }
  s += `<rect x="${cx(4.6)}" y="${cy(3.74)}" width="${1.35 * scX}" height="${0.22 * scY}" class="cad-struct-cut bp-hit" data-part="arch-canopy"/>`;

  // โครงถักหลังคาเหล็ก + หอแท็งก์น้ำด้านหลัง
  s += `<g class="cad-truss bp-hit" data-part="struct-truss">
    <line x1="${cx(-5.3)}" y1="${cy(YEAVE)}" x2="${cx(0)}" y2="${cy(YPEAK)}"/>
    <line x1="${cx(5.3)}" y1="${cy(YEAVE)}" x2="${cx(0)}" y2="${cy(YPEAK)}"/>
    <line x1="${cx(-4.6)}" y1="${cy(YR + 0.05)}" x2="${cx(4.6)}" y2="${cy(YR + 0.05)}"/>
    <line x1="${cx(0)}" y1="${cy(YR + 0.05)}" x2="${cx(0)}" y2="${cy(YPEAK)}"/>
    <line x1="${cx(-2.3)}" y1="${cy(YR + 0.05)}" x2="${cx(-2.3)}" y2="${cy(10.85)}"/>
    <line x1="${cx(2.3)}" y1="${cy(YR + 0.05)}" x2="${cx(2.3)}" y2="${cy(10.85)}"/>
  </g>`;

  // ถังบำบัด 6,000L ใต้ดิน + ถังน้ำดาดฟ้า 6,000L
  s += `<rect x="${cx(-7.6)}" y="${cy(-0.15)}" width="${2.1 * scX}" height="${1.95 * scY}" rx="8" class="cad-mep-drain-fill bp-hit" data-part="drain-wwtp"/>`;
  s += `<text x="${cx(-6.55)}" y="${cy(-2.55)}" text-anchor="middle" class="cad-small">บำบัด 6,000L</text>`;
  s += `<rect x="${cx(-3.3)}" y="${cy(YR + 2.1)}" width="${1.4 * scX}" height="${2.0 * scY}" rx="5" class="cad-mep-water-fill bp-hit" data-part="w-roof-tank"/>`;
  s += `<text x="${cx(-2.6)}" y="${cy(YR + 2.4)}" text-anchor="middle" class="cad-small">แท็งก์ดาดฟ้า 6,000L</text>`;

  // ป้ายห้องแต่ละชั้น
  for (const [yf, lbl] of [[Y1, 'ชั้น 1 (101–106)'], [Y2, 'ชั้น 2 (201–206)'], [Y3, 'ชั้น 3 (301–306)']]) {
    s += `<text x="${cx(0.0)}" y="${cy(yf + 1.5)}" text-anchor="middle" class="cad-rsub">${lbl} · สูง 3.10 ม.</text>`;
    s += `<text x="${cx(-3.7)}" y="${cy(yf + 1.5)}" text-anchor="middle" class="cad-small">ห้องน้ำ</text>`;
    s += `<text x="${cx(3.7)}" y="${cy(yf + 1.5)}" text-anchor="middle" class="cad-small">ทางเดิน</text>`;
  }
  return s;
}

function renderS101(meta) {
  let s = grid2(meta);
  s += `<g class="cad-beam bp-hit" data-part="struct-footing">`;
  for (const z of GZ) s += `<line x1="${px(GX[0])}" y1="${pz(z)}" x2="${px(GX[7])}" y2="${pz(z)}"/>`;
  for (const x of GX) s += `<line x1="${px(x)}" y1="${pz(GZ[0])}" x2="${px(x)}" y2="${pz(GZ[3])}"/>`;
  s += `</g>`;
  for (const x of GX) {
    for (const z of GZ) {
      const X = px(x), Z = pz(z);
      const mk = x >= 8.4 ? 'F2' : 'F1';
      s += `<g class="bp-hit" data-part="struct-footing">
        <rect x="${X - 13}" y="${Z - 13}" width="26" height="26" class="cad-footing"/>
        <rect x="${X - 4.5}" y="${Z - 4.5}" width="9" height="9" class="cad-col"/>
        <text x="${X + 14}" y="${Z - 7}" class="cad-mark">${mk}</text>
      </g><circle cx="${X}" cy="${Z}" r="3" class="cad-pile-dot bp-hit" data-part="struct-pile"/>`;
    }
  }
  s += `<text x="${px(0.4)}" y="${pz(6.4)}" text-anchor="middle" class="cad-mark">เสาเข็ม I-30 รวม 32 จุด · ฐานราก F1/F2 (1.10×1.10 ม.) · คานคอดิน GB1 (25×55 ซม.)</text>`;
  return s;
}

function renderS102(meta) {
  let s = grid2(meta);
  s += rect2(-10.8, -2.8, 8.4, 2.8, 'cad-slab-ps bp-hit', 'struct-slab');
  s += rect2(-10.8, -4.6, 8.4, -2.8, 'cad-slab-gs bp-hit', 'struct-slab');
  s += rect2(-10.8, 2.8, 8.4, 4.6, 'cad-slab-cb bp-hit', 'arch-walkway');
  s += `<g class="cad-void bp-hit" data-part="fit-stair-tower">${rect2(8.6, -2.6, 11.4, 2.6, 'cad-void-box')}
    <line x1="${px(8.6)}" y1="${pz(-2.6)}" x2="${px(11.4)}" y2="${pz(2.6)}"/>
    <line x1="${px(11.4)}" y1="${pz(-2.6)}" x2="${px(8.6)}" y2="${pz(2.6)}"/>
    <text x="${px(10.0)}" y="${pz(0.1)}" text-anchor="middle" class="cad-mark">VOID บันได</text></g>`;
  s += `<g class="cad-beam bp-hit" data-part="struct-column">`;
  for (const z of GZ) s += `<line x1="${px(GX[0])}" y1="${pz(z)}" x2="${px(GX[7])}" y2="${pz(z)}"/>`;
  for (const x of GX) s += `<line x1="${px(x)}" y1="${pz(GZ[0])}" x2="${px(x)}" y2="${pz(GZ[3])}"/>`;
  s += `</g>${cols2()}`;
  s += `<text x="${px(-1.2)}" y="${pz(0.0)}" text-anchor="middle" class="cad-rtitle">PS-1 พื้นสำเร็จรูปห้องพัก (ช่วงพาด 3.20 ม.) · คาน B1 (25×45)</text>`;
  s += `<text x="${px(-1.2)}" y="${pz(-3.6)}" text-anchor="middle" class="cad-small">GS-1 พื้นห้องน้ำหล่อในที่กันซึม (ลดระดับ −0.05 ม.)</text>`;
  s += `<text x="${px(-1.2)}" y="${pz(3.8)}" text-anchor="middle" class="cad-small">S-W พื้นทางเดิน คสล. หล่อในที่ หนา 15 ซม.</text>`;
  return s;
}

function renderS103(meta) {
  let s = grid2(meta);
  s += rect2(-11.55, -5.4, 8.55, 5.4, 'cad-roof-outline bp-hit', 'arch-roof-main');
  s += rect2(8.4, -4.6, 11.6, 4.6, 'cad-slab-cb bp-hit', 'arch-tower');
  s += `<g class="cad-purlin bp-hit" data-part="struct-truss">`;
  for (const pzVal of [-4.8, -3.6, -2.4, -1.2, 1.2, 2.4, 3.6, 4.8]) s += `<line x1="${px(-11.35)}" y1="${pz(pzVal)}" x2="${px(8.55)}" y2="${pz(pzVal)}"/>`;
  s += `<line x1="${px(-11.55)}" y1="${pz(0)}" x2="${px(8.55)}" y2="${pz(0)}" class="cad-ridge"/>`;
  for (let i = 0; i < 7; i++) {
    s += `<line x1="${px(GX[i])}" y1="${pz(-5.2)}" x2="${px(GX[i])}" y2="${pz(5.2)}" class="cad-truss-plan"/>`;
    s += `<text x="${px(GX[i]) + 3}" y="${pz(-3.2)}" class="cad-mark">TR-${i + 1}</text>`;
  }
  s += `</g>`;
  // โซลาร์ 16 แผง + แท็งก์น้ำดาดฟ้า 2 ใบ + รางน้ำฝน
  s += `<g class="bp-hit" data-part="elec-solar">`;
  for (const [z0, z1] of [[0.85, 2.45], [2.65, 4.25]]) {
    for (let i = 0; i < 8; i++) s += rect2(-9.9 + i * 2.15, z0, -9.9 + i * 2.15 + 1.98, z1, 'cad-solar');
  }
  s += `<text x="${px(-1.2)}" y="${pz(6.1)}" text-anchor="middle" class="cad-mark">SOLAR PV 8.8 kWp (16 × 550W · ทิศใต้)</text></g>`;
  s += `<circle cx="${px(9.35)}" cy="${pz(-2.6)}" r="15" class="cad-mep-water-fill bp-hit" data-part="w-roof-tank"/>`;
  s += `<circle cx="${px(10.75)}" cy="${pz(-2.6)}" r="15" class="cad-mep-water-fill bp-hit" data-part="w-roof-tank"/>`;
  s += `<text x="${px(10.0)}" y="${pz(0.4)}" text-anchor="middle" class="cad-small">แท็งก์ 3,000L × 2</text>`;
  s += `<line x1="${px(-11.58)}" y1="${pz(5.48)}" x2="${px(8.58)}" y2="${pz(5.48)}" class="cad-mep-rain bp-hit" data-part="drain-gutter"/>`;
  s += `<line x1="${px(-11.58)}" y1="${pz(-5.48)}" x2="${px(8.58)}" y2="${pz(-5.48)}" class="cad-mep-rain bp-hit" data-part="drain-gutter"/>`;
  s += northArrow(995, 92);
  return s;
}

function renderM101(meta) {
  let s = grid2(meta);
  s += rect2(-10.8, -4.6, 11.6, 4.6, 'cad-ghost-wall');

  // ประปา (ใต้ดิน 6,000L → ขึ้นดาดฟ้า → แจกจ่าย 18 มิเตอร์)
  s += `<g class="cad-mep-water bp-hit" data-part="w-submeters">
    <polyline points="${px(10.0)},${pz(-6.2)} ${px(8.55)},${pz(-2.85)} ${px(-9.2)},${pz(-2.85)}" fill="none"/>
  </g>`;
  s += rect2(8.4, -7.2, 11.6, -5.2, 'cad-mep-water-fill bp-hit', 'w-ug-tank');
  s += `<text x="${px(10.0)}" y="${pz(-7.7)}" text-anchor="middle" class="cad-small">ถังใต้ดิน 6,000L</text>`;

  // ระบายน้ำ & บำบัด 6,000L (3 ช่องชาฟท์คู่ห้องน้ำ)
  s += `<g class="cad-mep-drain bp-hit" data-part="drain-shafts">
    <polyline points="${px(-7.6)},${pz(-4.25)} ${px(-7.6)},${pz(-6.6)} ${px(5.2)},${pz(-6.6)} ${px(5.2)},${pz(-4.25)}" fill="none"/>
    <line x1="${px(-1.2)}" y1="${pz(-4.25)}" x2="${px(-1.2)}" y2="${pz(-6.6)}"/>
  </g>`;
  for (const sx of [-7.6, -1.2, 5.2]) s += `<circle cx="${px(sx)}" cy="${pz(-4.25)}" r="7" class="cad-mep-drain-fill bp-hit" data-part="drain-shafts"/>`;
  s += `<circle cx="${px(-1.2)}" cy="${pz(-6.6)}" r="22" class="cad-mep-drain-fill bp-hit" data-part="drain-wwtp"/>`;
  s += `<text x="${px(-1.2)}" y="${pz(-7.8)}" text-anchor="middle" class="cad-small">ถังบำบัดรวม 6,000L (WWTP)</text>`;

  // ไฟฟ้า MDB 3 เฟส 18 มิเตอร์ & รางไฟทางเดิน
  s += `<g class="cad-mep-elec bp-hit" data-part="elec-riser">
    <polyline points="${px(8.65)},${pz(1.5)} ${px(8.65)},${pz(3.6)} ${px(-9.6)},${pz(3.6)}" fill="none"/>
  </g>`;
  s += rect2(8.5, 0.7, 9.2, 2.35, 'cad-mep-elec-fill bp-hit', 'elec-mdb');
  s += `<text x="${px(10.2)}" y="${pz(1.6)}" text-anchor="middle" class="cad-small">MDB 18 มิเตอร์</text>`;

  // แอร์ 18 เครื่อง & คอยล์ร้อนหลังอาคาร
  for (let i = 0; i < 6; i++) {
    const ox = GX[i] + 1.6;
    s += `<rect x="${px(ox) - 10}" y="${pz(-5.15)}" width="20" height="9" class="cad-mep-hvac-fill bp-hit" data-part="hvac-odu-rear"/>`;
    s += `<rect x="${px(GX[i] + 0.2)}" y="${pz(-0.9)}" width="7" height="18" class="cad-mep-hvac-fill bp-hit" data-part="hvac-ac-units"/>`;
  }
  s += `<text x="${px(-1.2)}" y="${pz(6.5)}" text-anchor="middle" class="cad-rsub">น้ำเงิน: ประปา 18 มิเตอร์ · เขียว: 3 ชาฟท์ลงถังบำบัด 6,000L · เหลือง: MDB/รางไฟ · ส้ม: แอร์ 18 ชุด</text>`;
  return s;
}

export function renderBlueprint(meta, sheetId, hlPartId = null, hlPos = null) {
  const sheet = SHEETS.find((x) => x.id === sheetId) || SHEETS[0];
  let body = '';
  if (sheet.id === 'A-101') body = renderPlan(meta, 1);
  else if (sheet.id === 'A-102') body = renderPlan(meta, 2);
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