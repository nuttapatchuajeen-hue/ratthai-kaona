// ชุดแบบโครงสร้าง 2D (S-101, S-102, S-103) และผังงานระบบรวม (M-101)
import {
  SHEETS,
  px,
  pz,
  gridSystem,
  columnsSvg,
  rectM,
  roomLabel,
  northArrow,
  titleBlock,
  project3DToSheet,
  renderA101,
  renderA102,
  renderA201,
  renderA301,
} from './bp-arch.js';

export { SHEETS };

function renderS101(meta) {
  let s = gridSystem(meta, true);
  const xs = [-5.6, -2.0, 0.0, 2.8, 5.6];
  const zs = [-5.0, -1.6, 1.8, 5.0];

  // คานคอดิน GB1
  s += `<g class="cad-beam bp-hit" data-part="struct-footing">`;
  for (const z of zs) s += `<line x1="${px(-5.6)}" y1="${pz(z)}" x2="${px(5.6)}" y2="${pz(z)}"/>`;
  for (const x of xs) s += `<line x1="${px(x)}" y1="${pz(-5.0)}" x2="${px(x)}" y2="${pz(5.0)}"/>`;
  s += `<line x1="${px(-5.6)}" y1="${pz(8.2)}" x2="${px(-0.4)}" y2="${pz(8.2)}"/>`;
  s += `<line x1="${px(-5.6)}" y1="${pz(5.0)}" x2="${px(-5.6)}" y2="${pz(8.2)}"/>`;
  s += `<line x1="${px(-0.4)}" y1="${pz(5.0)}" x2="${px(-0.4)}" y2="${pz(8.2)}"/>`;
  for (const z of zs) s += `<text x="${px(1.4)}" y="${pz(z) - 5}" text-anchor="middle" class="cad-bmlabel">GB1 (20×46)</text>`;
  s += `</g>`;

  // ฐานราก F1/F2 + เสาเข็ม P1
  const pts = [];
  for (const x of xs) for (const z of zs) if (!(x === 2.8 && z === 1.8)) pts.push([x, z, 'F1']);
  pts.push([-5.6, 8.2, 'F2'], [-0.4, 8.2, 'F2']);

  for (const [x, z, mark] of pts) {
    const X = px(x), Z = pz(z);
    s += `<g class="bp-hit" data-part="struct-footing">
      <rect x="${X - 15}" y="${Z - 15}" width="30" height="30" class="cad-footing"/>
      <rect x="${X - 5}" y="${Z - 5}" width="10" height="10" class="cad-col"/>
      <text x="${X + 18}" y="${Z - 8}" class="cad-mark">${mark}</text>
    </g>`;
    s += `<circle cx="${X}" cy="${Z}" r="3.5" class="cad-pile-dot bp-hit" data-part="struct-pile"/>`;
  }

  s += `<g class="cad-legend" transform="translate(760, 110)">
    <rect x="0" y="0" width="285" height="175" class="tb-frame"/>
    <text x="12" y="24" class="tb-proj">รายการฐานราก &amp; เสาเข็ม (21 ต้น)</text>
    <text x="12" y="48" class="tb-meta">• P1: เสาเข็มอัดแรง I-26 ลึก 21 ม. (25 ตัน)</text>
    <text x="12" y="68" class="tb-meta">• F1: ฐานราก 0.85×0.85×0.50 ม. (19 ฐาน)</text>
    <text x="12" y="88" class="tb-meta">• F2: ฐานรากโรงจอดรถ 0.85×0.85 ม. (2 ฐาน)</text>
    <text x="12" y="108" class="tb-meta">• GB1: คานคอดิน 0.20×0.46 ม. คสล.280ksc</text>
    <text x="12" y="132" class="tb-meta">• เหล็กเสริม: SD40 (DB16/DB12) + SR24</text>
    <text x="12" y="156" class="tb-sub">คลิกที่ฐานราก/คานเพื่อดูตำแหน่งจริงใน 3D</text>
  </g>`;
  return s;
}

function renderS102(meta) {
  let s = gridSystem(meta, true);
  s += rectM(0.0, -1.6, 5.6, 5.0, 'cad-slab-ps bp-hit', 'struct-slab');
  s += rectM(-5.6, -1.6, -2.0, 5.0, 'cad-slab-ps bp-hit', 'struct-slab');
  s += rectM(0.0, -5.0, 5.6, -1.6, 'cad-slab-gs bp-hit', 'struct-slab');
  s += rectM(-5.6, -5.0, 0.0, -1.6, 'cad-slab-gs bp-hit', 'struct-slab');
  s += rectM(-0.4, 5.0, 5.6, 6.4, 'cad-slab-cb bp-hit', 'arch-balcony');
  s += rectM(-5.6, 5.0, -0.4, 8.2, 'cad-slab-cb bp-hit', 'arch-carport-roof');

  s += `<g class="cad-void bp-hit" data-part="fit-stair">${rectM(-2.35, -1.9, -0.05, 2.05, 'cad-void-box')}
    <line x1="${px(-2.35)}" y1="${pz(-1.9)}" x2="${px(-0.05)}" y2="${pz(2.05)}"/>
    <line x1="${px(-0.05)}" y1="${pz(-1.9)}" x2="${px(-2.35)}" y2="${pz(2.05)}"/>
    <text x="${px(-1.2)}" y="${pz(0.1)}" text-anchor="middle" class="cad-mark">VOID บันได</text></g>`;

  const xs = [-5.6, -2.0, 0.0, 2.8, 5.6];
  const zs = [-5.0, -1.6, 1.8, 5.0];
  s += `<g class="cad-beam bp-hit" data-part="struct-column">`;
  for (const z of zs) s += `<line x1="${px(-5.6)}" y1="${pz(z)}" x2="${px(5.6)}" y2="${pz(z)}"/>`;
  for (const x of xs) s += `<line x1="${px(x)}" y1="${pz(-5.0)}" x2="${px(x)}" y2="${pz(5.0)}"/>`;
  s += `<line x1="${px(-5.6)}" y1="${pz(8.2)}" x2="${px(-0.4)}" y2="${pz(8.2)}"/>`;
  s += `<line x1="${px(-5.6)}" y1="${pz(5.0)}" x2="${px(-5.6)}" y2="${pz(8.2)}"/>`;
  s += `<line x1="${px(-0.4)}" y1="${pz(5.0)}" x2="${px(-0.4)}" y2="${pz(8.2)}"/>`;
  s += `</g>`;
  s += columnsSvg(true);

  s += roomLabel(2.8, 1.8, 'PS-1 พื้นสำเร็จรูป', 'หนา 12+5 ซม. · คาน B1 (22×34)', 'struct-slab');
  s += roomLabel(2.8, -3.3, 'GS-1 พื้นห้องน้ำหล่อในที่', 'ลดระดับ −0.05 ม. ผสมน้ำยากันซึม', 'struct-slab');
  s += roomLabel(-3.8, 1.8, 'PS-2 พื้นสำเร็จรูป', 'หนา 12+5 ซม.', 'struct-slab');
  s += roomLabel(-3.0, 6.6, 'S-CP พื้นดาดฟ้าโรงรถ', 'กันซึม Sika · ลาดเอียง 1:100', 'arch-carport-roof');
  s += roomLabel(2.6, 5.7, 'CB-1 คานยื่นระเบียง', 'ยื่น 1.40 ม.', 'arch-balcony');
  return s;
}

function renderS103(meta) {
  let s = gridSystem(meta, false);
  s += rectM(-6.65, -6.12, 6.65, 6.12, 'cad-roof-outline bp-hit', 'arch-roof-main');
  s += `<g class="cad-purlin bp-hit" data-part="struct-truss">`;
  for (const pzVal of [-5.5, -4.3, -3.1, -2.0, -0.9, 0.9, 2.0, 3.1, 4.3, 5.5]) {
    s += `<line x1="${px(-6.3)}" y1="${pz(pzVal)}" x2="${px(6.3)}" y2="${pz(pzVal)}"/>`;
  }
  s += `<line x1="${px(-6.65)}" y1="${pz(0)}" x2="${px(6.65)}" y2="${pz(0)}" class="cad-ridge"/>`;
  [-5.6, -2.8, 0.0, 2.8, 5.6].forEach((x, idx) => {
    s += `<line x1="${px(x)}" y1="${pz(-6.0)}" x2="${px(x)}" y2="${pz(6.0)}" class="cad-truss-plan"/>`;
    s += `<text x="${px(x) + 4}" y="${pz(-3.6)}" class="cad-mark">TR-${idx + 1}</text>`;
  });
  s += `</g>`;

  s += `<g class="bp-hit" data-part="elec-solar-panel">`;
  for (const [z0, z1] of [[1.05, 2.75], [2.95, 4.65]]) {
    for (let i = 0; i < 5; i++) {
      const x0 = -4.95 + i * 1.18;
      s += rectM(x0, z0, x0 + 1.08, z1, 'cad-solar');
    }
  }
  s += `<text x="${px(-2.0)}" y="${pz(5.35)}" text-anchor="middle" class="cad-mark">SOLAR PV 5.5 kWp (10 × 550W · ทิศใต้)</text></g>`;

  s += `<line x1="${px(-6.68)}" y1="${pz(6.2)}" x2="${px(6.68)}" y2="${pz(6.2)}" class="cad-mep-rain bp-hit" data-part="drain-gutter"/>`;
  s += `<line x1="${px(-6.68)}" y1="${pz(-6.2)}" x2="${px(6.68)}" y2="${pz(-6.2)}" class="cad-mep-rain bp-hit" data-part="drain-gutter"/>`;
  s += `<text x="${px(3.5)}" y="${pz(-2.2)}" text-anchor="middle" class="cad-rsub">ลาดเอียง 20° ↑ (ทิศเหนือ)</text>`;
  s += `<text x="${px(3.5)}" y="${pz(2.8)}" text-anchor="middle" class="cad-rsub">ลาดเอียง 20° ↓ (ทิศใต้)</text>`;
  s += northArrow(990, 95);
  return s;
}

function renderM101(meta) {
  let s = gridSystem(meta, true);
  s += rectM(-5.6, -5.0, 5.6, 5.0, 'cad-ghost-wall');
  s += rectM(-5.6, 5.0, -0.4, 8.2, 'cad-ghost-wall');

  // 1. ประปา
  s += `<g class="cad-mep-water bp-hit" data-part="w-pipes">
    <polyline points="${px(-7.2)},${pz(9.0)} ${px(-7.2)},${pz(-6.1)} ${px(-4.6)},${pz(-6.1)} ${px(-3.1)},${pz(-6.1)} ${px(-0.2)},${pz(-5.35)} ${px(-0.2)},${pz(-4.75)} ${px(5.15)},${pz(-4.75)} ${px(5.15)},${pz(-3.4)}" fill="none"/>
  </g>`;
  s += `<circle cx="${px(-4.6)}" cy="${pz(-6.1)}" r="16" class="cad-mep-water-fill bp-hit" data-part="w-tank"/>`;
  s += `<rect x="${px(-3.55)}" y="${pz(-6.35)}" width="20" height="16" class="cad-mep-water-fill bp-hit" data-part="w-pump"/>`;
  s += `<text x="${px(-4.6)}" y="${pz(-6.85)}" text-anchor="middle" class="cad-small">ถังน้ำ 1,500L</text>`;
  s += `<text x="${px(-3.2)}" y="${pz(-5.35)}" text-anchor="middle" class="cad-small">ปั๊ม 350W</text>`;

  // 2. ระบายน้ำ & บำบัด
  s += `<g class="cad-mep-drain bp-hit" data-part="drain-stack">
    <polyline points="${px(5.0)},${pz(-3.4)} ${px(3.6)},${pz(-6.1)} ${px(-1.4)},${pz(-6.7)} ${px(-6.8)},${pz(-6.7)} ${px(-6.8)},${pz(9.0)}" fill="none"/>
  </g>`;
  s += `<circle cx="${px(-1.4)}" cy="${pz(-6.7)}" r="18" class="cad-mep-drain-fill bp-hit" data-part="drain-septic"/>`;
  s += `<rect x="${px(3.25)}" y="${pz(-6.4)}" width="22" height="22" class="cad-mep-drain-fill bp-hit" data-part="drain-grease"/>`;
  s += `<text x="${px(-1.4)}" y="${pz(-7.5)}" text-anchor="middle" class="cad-small">ถังบำบัด 1,600L</text>`;
  s += `<text x="${px(3.6)}" y="${pz(-6.85)}" text-anchor="middle" class="cad-small">บ่อดักไขมัน 60L</text>`;

  // 3. ไฟฟ้า โซลาร์ & EV
  s += `<g class="cad-mep-elec bp-hit" data-part="elec-cu">
    <polyline points="${px(-6.6)},${pz(9.0)} ${px(-6.6)},${pz(2.3)} ${px(-2.35)},${pz(2.3)} ${px(2.8)},${pz(2.3)} ${px(2.8)},${pz(-3.2)}" fill="none"/>
    <polyline points="${px(-2.35)},${pz(2.3)} ${px(-2.45)},${pz(5.15)}" fill="none"/>
    <polyline points="${px(-5.78)},${pz(3.2)} ${px(-2.35)},${pz(2.3)}" fill="none"/>
  </g>`;
  s += `<rect x="${px(-2.65)}" y="${pz(2.0)}" width="18" height="20" class="cad-mep-elec-fill bp-hit" data-part="elec-cu"/>`;
  s += `<rect x="${px(-2.7)}" y="${pz(5.0)}" width="18" height="14" class="cad-mep-elec-fill bp-hit" data-part="elec-ev"/>`;
  s += `<rect x="${px(-6.1)}" y="${pz(2.95)}" width="16" height="18" class="cad-mep-elec-fill bp-hit" data-part="elec-solar-inv"/>`;
  s += `<text x="${px(-2.3)}" y="${pz(1.6)}" text-anchor="middle" class="cad-small">ตู้เมน CU 14 ช่อง</text>`;
  s += `<text x="${px(-2.4)}" y="${pz(5.8)}" text-anchor="middle" class="cad-small">EV 7.4kW</text>`;
  s += `<text x="${px(-6.9)}" y="${pz(3.3)}" text-anchor="end" class="cad-small">Inverter 5kW</text>`;

  // 4. ปรับอากาศ
  s += `<g class="cad-mep-hvac">
    <polyline points="${px(5.4)},${pz(2.2)} ${px(5.95)},${pz(2.2)} ${px(5.95)},${pz(-2.2)}" fill="none" class="bp-hit" data-part="hvac-ac-liv"/>
    <polyline points="${px(-5.4)},${pz(2.6)} ${px(-5.95)},${pz(2.6)} ${px(-5.95)},${pz(-2.6)}" fill="none" class="bp-hit" data-part="hvac-ac-bed2"/>
    <rect x="${px(5.15)}" y="${pz(1.75)}" width="12" height="32" class="cad-mep-hvac-fill bp-hit" data-part="hvac-ac-liv"/>
    <rect x="${px(-5.55)}" y="${pz(2.15)}" width="12" height="32" class="cad-mep-hvac-fill bp-hit" data-part="hvac-ac-bed2"/>
    <rect x="${px(5.78)}" y="${pz(-2.6)}" width="14" height="28" class="cad-mep-hvac-fill bp-hit" data-part="hvac-odu-rack"/>
    <rect x="${px(-6.12)}" y="${pz(-3.0)}" width="14" height="28" class="cad-mep-hvac-fill bp-hit" data-part="hvac-odu-rack"/>
  </g>`;

  s += `<g class="cad-legend" transform="translate(760, 110)">
    <rect x="0" y="0" width="285" height="175" class="tb-frame"/>
    <text x="12" y="24" class="tb-proj">สัญลักษณ์ผังงานระบบรวม (MEP)</text>
    <line x1="14" y1="46" x2="44" y2="46" class="cad-mep-water"/><text x="54" y="50" class="tb-meta">ระบบประปา (PPR/PVC + ปั๊ม + ถัง 1,500L)</text>
    <line x1="14" y1="72" x2="44" y2="72" class="cad-mep-drain"/><text x="54" y="76" class="tb-meta">ระบายน้ำ &amp; ถังบำบัด 1,600L + บ่อดักไขมัน</text>
    <line x1="14" y1="98" x2="44" y2="98" class="cad-mep-elec"/><text x="54" y="102" class="tb-meta">ไฟฟ้าเมน + โซลาร์ 5.5kW + EV 7.4kW</text>
    <line x1="14" y1="124" x2="44" y2="124" class="cad-mep-hvac"/><text x="54" y="128" class="tb-meta">แอร์ 4 เครื่อง (66,000 BTU) + ท่อน้ำยา</text>
    <text x="12" y="156" class="tb-sub">คลิกอุปกรณ์บนผังเพื่อบินกล้องไปดูจุดจริงใน 3D</text>
  </g>`;
  return s;
}

export function renderSheetSVG(meta, sheetId, highlightPartId = null, highlightPos = null) {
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
  if (highlightPos) {
    const pt = project3DToSheet(sheet.id, highlightPos);
    if (pt) {
      marker = `<g class="cad-sync-pin" transform="translate(${pt.x},${pt.y})">
        <circle r="15" class="sync-ring"/><circle r="5" class="sync-dot"/>
      </g>`;
    }
  }

  return `<svg class="cad-svg" viewBox="0 0 1080 760" xmlns="http://www.w3.org/2000/svg" data-sheet="${sheet.id}" data-hl="${highlightPartId || ''}">
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/>
      </marker>
    </defs>
    <rect x="14" y="14" width="1052" height="732" class="cad-border"/>
    <rect x="20" y="20" width="1040" height="720" class="cad-border-inner"/>
    <g id="cad-content">${body}${marker}<g id="cad-measure-layer"></g></g>
    ${titleBlock(meta, sheet)}
  </svg>`;
}