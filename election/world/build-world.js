/* ============================================================================
   election/world/build-world.js
   สร้างชุดไฟล์แผนที่โลก 2 ชั้น (พิกัดเดียวกับ index-geo.js) + แผนที่/ผลเลือกตั้งญี่ปุ่น
   - election/world/world-geo.js      : แผนที่โลกครบทุกประเทศ (~176 ประเทศ, ไม่รวมแอนตาร์กติกา)
   - election/world/geo/jp.js         : แผนที่ 47 จังหวัดญี่ปุ่น (พิกัดเดียวกับโลก)
   - election/world/data/jp-2026.js   : ผลเลือกตั้ง ส.ส. ญี่ปุ่น 8 ก.พ. 2026 (ครบ 289 เขต + สัดส่วน 176)
   - election/world/data/jp-2024.js   : ผลเลือกตั้ง ส.ส. ญี่ปุ่น 27 ต.ค. 2024 (ครบ 289 เขต + สัดส่วน 176)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRATCH = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch';

/* ---------- 1) Web Mercator calibrated to election/index-geo.js (760 x 1377) ----------
   Thailand real bounds (GADM): lon [97.3452, 105.6394], lat [5.6129, 20.4648]
   index-geo.js SVG bounds:     x   [12.0, 748.0],       y   [12.0, 1364.7]
   Using uniform Web Mercator scale K = 88.60 px/deg (matches both dx and dy_merc within <0.2%) */
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
function mercY(lat) {
  const cl = Math.max(-62, Math.min(82, lat));
  return Math.log(Math.tan(Math.PI / 4 + (cl * DEG2RAD) / 2)) * RAD2DEG;
}
const TH_MIN_LON = 97.3452, TH_MAX_LON = 105.6394;
const TH_MIN_LAT = 5.6129,  TH_MAX_LAT = 20.4648;
const K = ((748 - 12) / (TH_MAX_LON - TH_MIN_LON) + (1364.7 - 12) / (mercY(TH_MAX_LAT) - mercY(TH_MIN_LAT))) / 2;
const OX = 380 - ((TH_MIN_LON + TH_MAX_LON) / 2) * K;
const OY = 688.35 + ((mercY(TH_MIN_LAT) + mercY(TH_MAX_LAT)) / 2) * K;

function project(lon, lat) {
  return [lon * K + OX, -mercY(lat) * K + OY];
}

/* ---------- 2) TopoJSON decoder + RDP simplifier ---------- */
function decodeTopo(topo, objName) {
  const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
  const decodedArcs = topo.arcs.map(arc => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => {
      x += dx; y += dy;
      return [x * sx + tx, y * sy + ty];
    });
  });
  function stitchRing(arcIdxs) {
    const pts = [];
    for (const idx of arcIdxs) {
      const rev = idx < 0;
      const a = decodedArcs[rev ? ~idx : idx];
      const seq = rev ? a.slice().reverse() : a;
      for (let i = (pts.length ? 1 : 0); i < seq.length; i++) pts.push(seq[i]);
    }
    return pts;
  }
  const obj = topo.objects[objName];
  return obj.geometries.map(g => {
    const rawPolys = g.type === 'Polygon' ? [g.arcs] : (g.type === 'MultiPolygon' ? g.arcs : []);
    const polys = rawPolys.map(poly => poly.map(stitchRing));
    return { id: g.id != null ? String(g.id) : null, props: g.properties || {}, polys };
  });
}

function rdp(pts, eps) {
  if (pts.length <= 3 || eps <= 0) return pts;
  const sqEps = eps * eps;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1; keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [x1, y1] = pts[a], [x2, y2] = pts[b];
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    let maxD = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      let d2;
      if (len2 === 0) {
        d2 = (px - x1) ** 2 + (py - y1) ** 2;
      } else {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        const cx = x1 + t * dx, cy = y1 + t * dy;
        d2 = (px - cx) ** 2 + (py - cy) ** 2;
      }
      if (d2 > maxD) { maxD = d2; idx = i; }
    }
    if (maxD > sqEps && idx !== -1) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  const out = [];
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
  return out;
}

function ringAreaAndCentroid(pts) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [x0, y0] = pts[j], [x1, y1] = pts[i];
    const f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-6) {
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return { area: 0, cx: mx, cy: my };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

function fmt(n, dec) {
  const f = Math.pow(10, dec);
  const v = Math.round(n * f) / f;
  return Object.is(v, -0) ? '0' : String(v);
}

/* ---------- 3) World Countries Thai Names + ISO-2 ---------- */
const COUNTRY_META = {
  '004': ['AF','อัฟกานิสถาน'], '008': ['AL','แอลเบเนีย'], '012': ['DZ','แอลจีเรีย'],
  '024': ['AO','แองโกลา'], '031': ['AZ','อาเซอร์ไบจาน'], '032': ['AR','อาร์เจนตินา'],
  '036': ['AU','ออสเตรเลีย'], '040': ['AT','ออสเตรีย'], '044': ['BS','บาฮามาส'],
  '050': ['BD','บังกลาเทศ'], '051': ['AM','อาร์เมเนีย'], '056': ['BE','เบลเยียม'],
  '064': ['BT','ภูฏาน'], '068': ['BO','โบลิเวีย'], '070': ['BA','บอสเนียและเฮอร์เซโกวีนา'],
  '072': ['BW','บอตสวานา'], '076': ['BR','บราซิล'], '084': ['BZ','เบลีซ'],
  '090': ['SB','หมู่เกาะโซโลมอน'], '096': ['BN','บรูไน'], '100': ['BG','บัลแกเรีย'],
  '104': ['MM','เมียนมา'], '108': ['BI','บุรุนดี'], '112': ['BY','เบลารุส'],
  '116': ['KH','กัมพูชา'], '120': ['CM','แคเมอรูน'], '124': ['CA','แคนาดา'],
  '140': ['CF','แอฟริกากลาง'], '144': ['LK','ศรีลังกา'], '148': ['TD','ชาด'],
  '152': ['CL','ชิลี'], '156': ['CN','จีน'], '158': ['TW','ไต้หวัน'],
  '170': ['CO','โคลอมเบีย'], '178': ['CG','คองโก'], '180': ['CD','ดีอาร์คองโก'],
  '188': ['CR','คอสตาริกา'], '191': ['HR','โครเอเชีย'], '192': ['CU','คิวบา'],
  '196': ['CY','ไซปรัส'], '203': ['CZ','เช็กเกีย'], '204': ['BJ','เบนิน'],
  '208': ['DK','เดนมาร์ก'], '214': ['DO','สาธารณรัฐโดมินิกัน'], '218': ['EC','เอกวาดอร์'],
  '222': ['SV','เอลซัลวาดอร์'], '226': ['GQ','อิเควทอเรียลกินี'], '231': ['ET','เอธิโอเปีย'],
  '232': ['ER','เอริเทรีย'], '233': ['EE','เอสโตเนีย'], '238': ['FK','หมู่เกาะฟอล์กแลนด์'],
  '242': ['FJ','ฟิจิ'], '246': ['FI','ฟินแลนด์'], '250': ['FR','ฝรั่งเศส'],
  '260': ['TF','ดินแดนตอนใต้ฝรั่งเศส'], '262': ['DJ','จิบูตี'], '266': ['GA','กาบอง'],
  '268': ['GE','จอร์เจีย'], '270': ['GM','แกมเบีย'], '275': ['PS','ปาเลสไตน์'],
  '276': ['DE','เยอรมนี'], '288': ['GH','กานา'], '300': ['GR','กรีซ'],
  '304': ['GL','กรีนแลนด์'], '320': ['GT','กัวเตมาลา'], '324': ['GN','กินี'],
  '328': ['GY','กายอานา'], '332': ['HT','เฮติ'], '340': ['HN','ฮอนดูรัส'],
  '348': ['HU','ฮังการี'], '352': ['IS','ไอซ์แลนด์'], '356': ['IN','อินเดีย'],
  '360': ['ID','อินโดนีเซีย'], '364': ['IR','อิหร่าน'], '368': ['IQ','อิรัก'],
  '372': ['IE','ไอร์แลนด์'], '376': ['IL','อิสราเอล'], '380': ['IT','อิตาลี'],
  '384': ['CI','โกตดิวัวร์'], '388': ['JM','จาเมกา'], '392': ['JP','ญี่ปุ่น'],
  '398': ['KZ','คาซัคสถาน'], '400': ['JO','จอร์แดน'], '404': ['KE','เคนยา'],
  '408': ['KP','เกาหลีเหนือ'], '410': ['KR','เกาหลีใต้'], '414': ['KW','คูเวต'],
  '417': ['KG','คีร์กีซสถาน'], '418': ['LA','ลาว'], '422': ['LB','เลบานอน'],
  '426': ['LS','เลโซโท'], '428': ['LV','ลัตเวีย'], '430': ['LR','ไลบีเรีย'],
  '434': ['LY','ลิเบีย'], '440': ['LT','ลิทัวเนีย'], '442': ['LU','ลักเซมเบิร์ก'],
  '450': ['MG','มาดากัสการ์'], '454': ['MW','มาลาวี'], '458': ['MY','มาเลเซีย'],
  '466': ['ML','มาลี'], '478': ['MR','มอริเตเนีย'], '484': ['MX','เม็กซิโก'],
  '496': ['MN','มองโกเลีย'], '498': ['MD','มอลโดวา'], '499': ['ME','มอนเตเนโกร'],
  '504': ['MA','โมร็อกโก'], '508': ['MZ','โมซัมบิก'], '512': ['OM','โอมาน'],
  '516': ['NA','นามิเบีย'], '524': ['NP','เนปาล'], '528': ['NL','เนเธอร์แลนด์'],
  '540': ['NC','นิวแคลิโดเนีย'], '548': ['VU','วานูอาตู'], '554': ['NZ','นิวซีแลนด์'],
  '558': ['NI','นิการากัว'], '562': ['NE','ไนเจอร์'], '566': ['NG','ไนจีเรีย'],
  '578': ['NO','นอร์เวย์'], '586': ['PK','ปากีสถาน'], '591': ['PA','ปานามา'],
  '598': ['PG','ปาปัวนิวกินี'], '600': ['PY','ปารากวัย'], '604': ['PE','เปรู'],
  '608': ['PH','ฟิลิปปินส์'], '616': ['PL','โปแลนด์'], '620': ['PT','โปรตุเกส'],
  '624': ['GW','กินี-บิสเซา'], '626': ['TL','ติมอร์-เลสเต'], '630': ['PR','เปอร์โตริโก'],
  '634': ['QA','กาตาร์'], '642': ['RO','โรมาเนีย'], '643': ['RU','รัสเซีย'],
  '646': ['RW','รวันดา'], '682': ['SA','ซาอุดีอาระเบีย'], '686': ['SN','เซเนกัล'],
  '688': ['RS','เซอร์เบีย'], '694': ['SL','เซียร์ราลีโอน'], '703': ['SK','สโลวาเกีย'],
  '704': ['VN','เวียดนาม'], '705': ['SI','สโลวีเนีย'], '706': ['SO','โซมาเลีย'],
  '710': ['ZA','แอฟริกาใต้'], '716': ['ZW','ซิมบับเว'], '724': ['ES','สเปน'],
  '728': ['SS','ซูดานใต้'], '729': ['SD','ซูดาน'], '732': ['EH','เวสเทิร์นสะฮารา'],
  '740': ['SR','ซูรินาม'], '748': ['SZ','เอสวาตินี'], '752': ['SE','สวีเดน'],
  '756': ['CH','สวิตเซอร์แลนด์'], '760': ['SY','ซีเรีย'], '762': ['TJ','ทาจิกิสถาน'],
  '764': ['TH','ประเทศไทย'], '768': ['TG','โตโก'], '780': ['TT','ตรินิแดดและโตเบโก'],
  '784': ['AE','สหรัฐอาหรับเอมิเรตส์'], '788': ['TN','ตูนิเซีย'], '792': ['TR','ตุรกี'],
  '795': ['TM','เติร์กเมนิสถาน'], '800': ['UG','ยูกันดา'], '804': ['UA','ยูเครน'],
  '807': ['MK','มาซิโดเนียเหนือ'], '818': ['EG','อียิปต์'], '826': ['GB','สหราชอาณาจักร'],
  '834': ['TZ','แทนซาเนีย'], '840': ['US','สหรัฐอเมริกา'], '854': ['BF','บูร์กินาฟาโซ'],
  '858': ['UY','อุรุกวัย'], '860': ['UZ','อุซเบกิสถาน'], '862': ['VE','เวเนซุเอลา'],
  '887': ['YE','เยเมน'], '894': ['ZM','แซมเบีย'],
  'N. Cyprus': ['CY-N','ไซปรัสเหนือ'], 'Somaliland': ['SO-SL','โซมาลิแลนด์'], 'Kosovo': ['XK','คอซอวอ']
};

/* ---------- 4) Build election/world/world-geo.js ---------- */

const NON_UN_IDS = new Set(['732','238','260','304','630','540','158','N. Cyprus','Somaliland','Kosovo','cy-n','so-sl','xk']);
const ASIA_IDS = new Set([
  '004','051','031','048','050','064','096','116','156','196','268','356','360','364','368','376',
  '392','400','398','408','410','414','417','418','422','458','462','496','104','524','512','586',
  '275','608','634','682','702','144','760','158','762','764','626','792','795','784','860','704','887'
]);
const MICROSTATES = [
  ['702','sg','Singapore','สิงคโปร์',103.82,1.35,'asia'],
  ['462','mv','Maldives','มัลดีฟส์',73.22,3.20,'asia'],
  ['048','bh','Bahrain','บาห์เรน',50.55,26.07,'asia'],
  ['470','mt','Malta','มอลตา',14.38,35.94,'europe'],
  ['020','ad','Andorra','อันดอร์รา',1.52,42.51,'europe'],
  ['492','mc','Monaco','โมนาโก',7.42,43.74,'europe'],
  ['438','li','Liechtenstein','ลิกเตนสไตน์',9.55,47.17,'europe'],
  ['674','sm','San Marino','ซานมารีโน',12.46,43.94,'europe'],
  ['336','va','Vatican City','นครรัฐวาติกัน',12.45,41.90,'europe'],
  ['174','km','Comoros','คอโมโรส',43.33,-11.65,'africa'],
  ['480','mu','Mauritius','มอริเชียส',57.55,-20.35,'africa'],
  ['690','sc','Seychelles','เซเชลส์',55.49,-4.68,'africa'],
  ['132','cv','Cabo Verde','กาบูเวร์ดี',-23.60,15.12,'africa'],
  ['678','st','São Tomé and Príncipe','เซาตูเมและปรินซิปี',6.61,0.19,'africa'],
  ['028','ag','Antigua and Barbuda','แอนติกาและบาร์บูดา',-61.80,17.06,'namerica'],
  ['052','bb','Barbados','บาร์เบโดส',-59.54,13.19,'namerica'],
  ['212','dm','Dominica','ดอมินีกา',-61.37,15.41,'namerica'],
  ['308','gd','Grenada','เกรเนดา',-61.68,12.12,'namerica'],
  ['659','kn','Saint Kitts and Nevis','เซนต์คิตส์และเนวิส',-62.78,17.36,'namerica'],
  ['662','lc','Saint Lucia','เซนต์ลูเชีย',-60.98,13.91,'namerica'],
  ['670','vc','Saint Vincent and the Grenadines','เซนต์วินเซนต์และเกรนาดีนส์',-61.29,13.25,'namerica'],
  ['296','ki','Kiribati','คิริบาส',173.02,1.33,'oceania'],
  ['584','mh','Marshall Islands','หมู่เกาะมาร์แชลล์',171.18,7.13,'oceania'],
  ['583','fm','Micronesia','ไมโครนีเซีย',150.55,7.43,'oceania'],
  ['520','nr','Nauru','นาอูรู',166.93,-0.52,'oceania'],
  ['585','pw','Palau','ปาเลา',134.58,7.51,'oceania'],
  ['882','ws','Samoa','ซามัว',187.90,-13.76,'oceania'],
  ['776','to','Tonga','ตองกา',184.80,-21.18,'oceania'],
  ['798','tv','Tuvalu','ตูวาลู',179.20,-8.52,'oceania']
];

/* จุดบอกตำแหน่ง = จุดศูนย์กลางมวลของก้อนใหญ่สุด · ประเทศรูปโค้ง (นอร์เวย์ เวียดนาม โครเอเชีย) จุดนั้นตกไปอยู่ในเพื่อนบ้าน
   → ใช้จุดในประเทศที่ใกล้จุดเดิมที่สุดแทน โดยต้องลึกจากขอบอย่างน้อยครึ่งหนึ่งของจุดที่ลึกที่สุด */
function depthIn(rings, x, y) {               // ระยะถึงขอบ: บวก = อยู่ข้างใน, ลบ = อยู่ข้างนอก
  let inside = false, best = Infinity;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[j], dx = ring[i][0] - ax, dy = ring[i][1] - ay;
      if ((ay > y) !== (ay + dy > y) && x < dx * (y - ay) / dy + ax) inside = !inside;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
  }
  return inside ? best : -best;
}
function dotPoint(rings, center, [x0, y0, x1, y1]) {
  if (depthIn(rings, center[0], center[1]) > 0) return center;
  const step = Math.max(x1 - x0, y1 - y0) / 120, spots = [];
  for (let x = x0; x <= x1; x += step) for (let y = y0; y <= y1; y += step) spots.push([x, y, depthIn(rings, x, y)]);
  const enough = Math.max(...spots.map(s => s[2])) / 2;
  const away = s => Math.hypot(s[0] - center[0], s[1] - center[1]);
  return spots.filter(s => s[2] >= enough).reduce((a, b) => away(b) < away(a) ? b : a).slice(0, 2);
}

function buildWorldGeo() {
  const topo = JSON.parse(fs.readFileSync(path.join(ROOT, 'stats/climate-data/countries-110m.json'), 'utf8'));
  const feats = decodeTopo(topo, 'countries');
  const countries = [];
  let gMinX = Infinity, gMinY = Infinity, gMaxX = -Infinity, gMaxY = -Infinity;

  for (const f of feats) {
    if (f.id === '010') continue; // Skip Antarctica
    const en = f.props.name || '';
    const key = f.id || en;
    const meta = COUNTRY_META[key] || [null, en];
    const iso2 = meta[0] ? meta[0].toLowerCase() : '';
    const th = meta[1] || en;

    const pathParts = [];
    let bestArea = -1, bestC = [0, 0], totalArea = 0;
    let bMinX = Infinity, bMinY = Infinity, bMaxX = -Infinity, bMaxY = -Infinity;
    let mainBB = null, mainRings = null;

    for (const poly of f.polys) {
      let polyMainArea = 0;
      const polyRings = [];
      let pMinX = Infinity, pMinY = Infinity, pMaxX = -Infinity, pMaxY = -Infinity;
      for (let rIdx = 0; rIdx < poly.length; rIdx++) {
        const ring = poly[rIdx];
        // Unwrap antimeridian-crossing rings (Russia, Fiji) onto the eastern side (> 180 deg) instead of dropping!
        let crosses = false;
        for (let i = 1; i < ring.length; i++) {
          if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) { crosses = true; break; }
        }
        const fixedRing = crosses ? ring.map(([lon, lat]) => [lon < 0 ? lon + 360 : lon, lat]) : ring;
        // Project
        const proj = fixedRing.map(([lon, lat]) => project(lon, lat));
        if (proj.length < 3) continue;
        polyRings.push(proj);
        const rc = ringAreaAndCentroid(proj);
        if (rIdx === 0) {
          polyMainArea = rc.area;
          totalArea += rc.area;
        }
        for (const [x, y] of proj) {
          if (x < pMinX) pMinX = x; if (x > pMaxX) pMaxX = x;
          if (y < pMinY) pMinY = y; if (y > pMaxY) pMaxY = y;
          if (x < bMinX) bMinX = x; if (x > bMaxX) bMaxX = x;
          if (y < bMinY) bMinY = y; if (y > bMaxY) bMaxY = y;
        }
        if (rIdx === 0 && rc.area > bestArea) {
          bestArea = rc.area;
          bestC = [rc.cx, rc.cy];
          mainBB = [pMinX, pMinY, pMaxX, pMaxY];
          mainRings = polyRings;
        }
        let d = 'M' + fmt(proj[0][0], 0) + ',' + fmt(proj[0][1], 0);
        for (let i = 1; i < proj.length; i++) {
          d += 'L' + fmt(proj[i][0], 0) + ',' + fmt(proj[i][1], 0);
        }
        d += 'Z';
        pathParts.push(d);
      }
    }
    if (!pathParts.length) continue;
    if (bMinX < gMinX) gMinX = bMinX; if (bMaxX > gMaxX) gMaxX = bMaxX;
    if (bMinY < gMinY) gMinY = bMinY; if (bMaxY > gMaxY) gMaxY = bMaxY;

    // For countries with overseas territories (France, US, Russia, Norway, etc.), use main landmass bbox for neat camera framing
    const useBB = (['250', '840', '643', '578', '528', '208', '826'].includes(f.id) && mainBB) ? mainBB : [bMinX, bMinY, bMaxX, bMaxY];
    const cid = f.id || iso2 || en;
    countries.push({
      id: cid,
      iso2,
      en,
      th,
      un: !NON_UN_IDS.has(cid) && !NON_UN_IDS.has(en),
      asia: ASIA_IDS.has(cid),
      d: pathParts.join(''),
      c: dotPoint(mainRings, bestC, mainBB).map(v => Math.round(v)),
      bb: useBB.map(v => Math.round(v)),
      a: Math.round(totalArea)
    });
  }

  // Append all 29 UN microstates/island nations omitted by 110m so total UN states = exact 195!
  for (const [id, iso2, en, th, lon, lat, cont] of MICROSTATES) {
    const [cx, cy] = project(lon, lat);
    const r = 46; // visible clickable hexagon in world space
    const pts = [];
    for (let k = 0; k < 6; k++) {
      const ang = (Math.PI / 3) * k;
      pts.push([Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r)]);
    }
    const d = 'M' + pts[0][0] + ',' + pts[0][1] + pts.slice(1).map(p => 'L' + p[0] + ',' + p[1]).join('') + 'Z';
    countries.push({
      id, iso2, en, th, un: true, micro: true, asia: cont === 'asia',
      d, c: [Math.round(cx), Math.round(cy)],
      bb: [Math.round(cx - 260), Math.round(cy - 260), Math.round(cx + 260), Math.round(cy + 260)],
      a: 6000
    });
  }
  const unCount = countries.filter(c => c.un).length;
  const asiaCount = countries.filter(c => c.asia).length;
  console.log('  UN states:', unCount, '| Asia (incl. TW):', asiaCount);

  const out = {
    proj: { K: +K.toFixed(4), OX: +OX.toFixed(2), OY: +OY.toFixed(2) },
    bounds: [Math.round(gMinX), Math.round(gMinY), Math.round(gMaxX), Math.round(gMaxY)],
    countries
  };
  const js = '/* world-geo.js — แผนที่โลกครบทุกประเทศ (Natural Earth 110m) ฉายพิกัดเดียวกับ index-geo.js */\nwindow.EWORLD_GEO=' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/world-geo.js'), js, 'utf8');
  const thC = countries.find(c => c.id === '764');
  const jpC = countries.find(c => c.id === '392');
  console.log('world-geo.js:', countries.length, 'countries,', (js.length / 1024).toFixed(1), 'KB');
  console.log('  World bounds:', out.bounds);
  console.log('  TH aligned bb:', thC.bb, '(index-geo.js is [12, 12, 748, 1365])');
  console.log('  JP aligned bb:', jpC.bb, 'c:', jpC.c);
}

/* ---------- 5) Japan 47 Prefectures Meta ---------- */
const JP_PREFS = {
  1:  ['Hokkaido',  'ฮอกไกโด',      '北海道', 'Hokkaido'],
  2:  ['Aomori',    'อาโอโมริ',      '青森県', 'Tohoku'],
  3:  ['Iwate',     'อิวาเตะ',       '岩手県', 'Tohoku'],
  4:  ['Miyagi',    'มิยางิ',        '宮城県', 'Tohoku'],
  5:  ['Akita',     'อากิตะ',        '秋田県', 'Tohoku'],
  6:  ['Yamagata',  'ยามากาตะ',      '山形県', 'Tohoku'],
  7:  ['Fukushima', 'ฟุกุชิมะ',      '福島県', 'Tohoku'],
  8:  ['Ibaraki',   'อิบารากิ',      '茨城県', 'Northern Kanto'],
  9:  ['Tochigi',   'โทจิงิ',        '栃木県', 'Northern Kanto'],
  10: ['Gunma',     'กุนมะ',         '群馬県', 'Northern Kanto'],
  11: ['Saitama',   'ไซตามะ',        '埼玉県', 'Northern Kanto'],
  12: ['Chiba',     'ชิบะ',          '千葉県', 'Southern Kanto'],
  13: ['Tokyo',     'โตเกียว',       '東京都', 'Tokyo'],
  14: ['Kanagawa',  'คานางาวะ',      '神奈川県', 'Southern Kanto'],
  15: ['Niigata',   'นีงาตะ',        '新潟県', 'Hokuriku-Shinetsu'],
  16: ['Toyama',    'โทยามะ',        '富山県', 'Hokuriku-Shinetsu'],
  17: ['Ishikawa',  'อิชิกาวะ',      '石川県', 'Hokuriku-Shinetsu'],
  18: ['Fukui',     'ฟุกุอิ',        '福井県', 'Hokuriku-Shinetsu'],
  19: ['Yamanashi', 'ยามานาชิ',      '山梨県', 'Southern Kanto'],
  20: ['Nagano',    'นางาโนะ',       '長野県', 'Hokuriku-Shinetsu'],
  21: ['Gifu',      'กิฟุ',          '岐阜県', 'Tokai'],
  22: ['Shizuoka',  'ชิซูโอกะ',      '静岡県', 'Tokai'],
  23: ['Aichi',     'ไอจิ',          '愛知県', 'Tokai'],
  24: ['Mie',       'มิเอะ',         '三重県', 'Tokai'],
  25: ['Shiga',     'ชิงะ',          '滋賀県', 'Kinki'],
  26: ['Kyoto',     'เกียวโต',       '京都府', 'Kinki'],
  27: ['Osaka',     'โอซาก้า',       '大阪府', 'Kinki'],
  28: ['Hyogo',     'เฮียวโงะ',      '兵庫県', 'Kinki'],
  29: ['Nara',      'นารา',          '奈良県', 'Kinki'],
  30: ['Wakayama',  'วากายามะ',      '和歌山県', 'Kinki'],
  31: ['Tottori',   'ทตโตริ',        '鳥取県', 'Chugoku'],
  32: ['Shimane',   'ชิมาเนะ',       '島根県', 'Chugoku'],
  33: ['Okayama',   'โอกายามะ',      '岡山県', 'Chugoku'],
  34: ['Hiroshima', 'ฮิโรชิมะ',      '広島県', 'Chugoku'],
  35: ['Yamaguchi', 'ยามางุจิ',      '山口県', 'Chugoku'],
  36: ['Tokushima', 'โทคุชิมะ',      '徳島県', 'Shikoku'],
  37: ['Kagawa',    'คางาวะ',        '香川県', 'Shikoku'],
  38: ['Ehime',     'เอฮิเมะ',       '愛媛県', 'Shikoku'],
  39: ['Kochi',     'โคจิ',          '高知県', 'Shikoku'],
  40: ['Fukuoka',   'ฟุกุโอกะ',      '福岡県', 'Kyushu'],
  41: ['Saga',      'ซางะ',          '佐賀県', 'Kyushu'],
  42: ['Nagasaki',  'นางาซากิ',      '長崎県', 'Kyushu'],
  43: ['Kumamoto',  'คุมาโมโตะ',     '熊本県', 'Kyushu'],
  44: ['Oita',      'โออิตะ',        '大分県', 'Kyushu'],
  45: ['Miyazaki',  'มิยาซากิ',      '宮崎県', 'Kyushu'],
  46: ['Kagoshima', 'คาโงชิมะ',      '鹿児島県', 'Kyushu'],
  47: ['Okinawa',   'โอกินาวะ',      '沖縄県', 'Kyushu']
};

/* ---------- 6) Build election/world/geo/jp.js ---------- */
function buildJapanGeo() {
  const topo = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'japan.topojson'), 'utf8'));
  const feats = decodeTopo(topo, 'japan');
  const regions = [];
  let jMinX = Infinity, jMinY = Infinity, jMaxX = -Infinity, jMaxY = -Infinity;

  for (const f of feats) {
    const pid = +f.props.id;
    const meta = JP_PREFS[pid];
    if (!meta) throw new Error('Unknown JP pref id ' + pid);
    const [en, th, ja, block] = meta;

    const polyData = [];
    for (const poly of f.polys) {
      const rings = [];
      let mainArea = 0, mainC = [0, 0];
      let pMinX = Infinity, pMinY = Infinity, pMaxX = -Infinity, pMaxY = -Infinity;
      for (let rIdx = 0; rIdx < poly.length; rIdx++) {
        // Filter distant Pacific islets of Tokyo (lat < 35.0) so Tokyo stays clean!
        const raw = poly[rIdx];
        if (pid === 13 && raw.every(p => p[1] < 35.0)) continue;
        const proj = raw.map(([lon, lat]) => project(lon, lat));
        const simp = rdp(proj, 1.4);
        if (simp.length < 3) continue;
        const rc = ringAreaAndCentroid(simp);
        if (rIdx === 0) {
          if (rc.area < 4 && f.polys.length > 1) continue; // drop tiny pixel specks
          mainArea = rc.area; mainC = [rc.cx, rc.cy];
        }
        for (const [x, y] of simp) {
          if (x < pMinX) pMinX = x; if (x > pMaxX) pMaxX = x;
          if (y < pMinY) pMinY = y; if (y > pMaxY) pMaxY = y;
        }
        let d = 'M' + fmt(simp[0][0], 1) + ',' + fmt(simp[0][1], 1);
        for (let i = 1; i < simp.length; i++) d += 'L' + fmt(simp[i][0], 1) + ',' + fmt(simp[i][1], 1);
        d += 'Z';
        rings.push(d);
      }
      if (rings.length) polyData.push({ d: rings.join(''), area: mainArea, c: mainC, bb: [pMinX, pMinY, pMaxX, pMaxY] });
    }
    polyData.sort((a, b) => b.area - a.area);
    const main = polyData[0];
    const totalArea = polyData.reduce((s, p) => s + p.area, 0);
    // For bbox of prefecture (clicking to zoom), use polygons that are >= 3% of main polygon or near main
    let bMinX = main.bb[0], bMinY = main.bb[1], bMaxX = main.bb[2], bMaxY = main.bb[3];
    for (const p of polyData) {
      const near = Math.hypot(p.c[0] - main.c[0], p.c[1] - main.c[1]) < 350;
      if (near || p.area >= main.area * 0.15) {
        if (p.bb[0] < bMinX) bMinX = p.bb[0]; if (p.bb[2] > bMaxX) bMaxX = p.bb[2];
        if (p.bb[1] < bMinY) bMinY = p.bb[1]; if (p.bb[3] > bMaxY) bMaxY = p.bb[3];
      }
    }
    if (bMinX < jMinX) jMinX = bMinX; if (bMaxX > jMaxX) jMaxX = bMaxX;
    if (bMinY < jMinY) jMinY = bMinY; if (bMaxY > jMaxY) jMaxY = bMaxY;

    regions.push({
      id: en, pid, en, th, ja, block,
      d: polyData.map(p => p.d).join(''),
      c: [+main.c[0].toFixed(1), +main.c[1].toFixed(1)],
      bb: [bMinX, bMinY, bMaxX, bMaxY].map(v => +v.toFixed(1)),
      a: Math.round(totalArea)
    });
  }
  regions.sort((a, b) => a.pid - b.pid);
  // Compute nice Japan main-archipelago bbox (Hokkaido to Kyushu + Okinawa visible)
  const out = {
    code: 'jp',
    bbox: [Math.round(jMinX), Math.round(jMinY), Math.round(jMaxX), Math.round(jMaxY)],
    regions
  };
  const js = '/* world/geo/jp.js — แผนที่ 47 จังหวัดญี่ปุ่น (dataofjapan/land · ฉายพิกัดเดียวกับแผนที่โลก) */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.jp=' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/jp.js'), js, 'utf8');
  console.log('world/geo/jp.js:', regions.length, 'prefectures,', (js.length / 1024).toFixed(1), 'KB, bbox:', out.bbox);
  return out.bbox;
}

/* ---------- 7) Parse Japan 2024 & 2026 Wikipedia SMD + Official National Data ---------- */
function cleanWiki(s) {
  return s
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/\{\{efn\|[^}]*\}\}/g, '')
    .replace(/\{\{ill\|([^|}]+)(?:\|[^}]*)?\}\}/g, (_, first, full) => first)
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitRowExpanded(line) {
  const parts = [];
  let cur = '', depth = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '[' && line[i + 1] === '[') { depth++; cur += '[['; i++; }
    else if (line[i] === ']' && line[i + 1] === ']') { depth = Math.max(0, depth - 1); cur += ']]'; i++; }
    else if (line[i] === '{' && line[i + 1] === '{') { depth++; cur += '{{'; i++; }
    else if (line[i] === '}' && line[i + 1] === '}') { depth = Math.max(0, depth - 1); cur += '}}'; i++; }
    else if (depth === 0 && line[i] === '|' && line[i + 1] === '|') { parts.push(cur); cur = ''; i++; }
    else { cur += line[i]; }
  }
  parts.push(cur);

  const cols = [];
  for (const raw of parts) {
    const t = raw.trim();
    let colspan = 1;
    let val = t;
    if (/^(align|bgcolor|style|class|colspan|rowspan)\s*=/i.test(t)) {
      let d = 0, splitAt = -1;
      for (let i = 0; i < t.length; i++) {
        if (t[i] === '[' && t[i + 1] === '[') { d++; i++; }
        else if (t[i] === ']' && t[i + 1] === ']') { d = Math.max(0, d - 1); i++; }
        else if (t[i] === '{' && t[i + 1] === '{') { d++; i++; }
        else if (t[i] === '}' && t[i + 1] === '}') { d = Math.max(0, d - 1); i++; }
        else if (d === 0 && t[i] === '|') { splitAt = i; break; }
      }
      const attrs = splitAt >= 0 ? t.slice(0, splitAt) : t;
      const cm = attrs.match(/colspan\s*=\s*"?(\d+)"?/i);
      if (cm) colspan = parseInt(cm[1], 10);
      val = splitAt >= 0 ? t.slice(splitAt + 1) : '';
    }
    // Special handle {{ill|Name|ja|...|lt=Display}}
    val = val.replace(/\{\{ill\|([^}]+)\}\}/g, (_, inner) => {
      const segs = inner.split('|');
      const lt = segs.find(x => /^lt=/i.test(x.trim()));
      return lt ? lt.trim().slice(3) : segs[0].trim();
    });
    const cleaned = cleanWiki(val);
    cols.push(cleaned);
    for (let k = 1; k < colspan; k++) cols.push('');
  }
  return cols;
}

const PARTY_NORM = {
  'LDP': 'LDP',
  'CDP': 'CDP',
  'CRA': 'CRA',
  'Ishin': 'ISHIN',
  'DPFP': 'DPP',
  'DPP': 'DPP',
  'Komei': 'KOMEI',
  'Komeito': 'KOMEI',
  'Kōmeitō': 'KOMEI',
  'Reiwa': 'REIWA',
  'JCP': 'JCP',
  'Sanseitō': 'SANSEI',
  'Sanseito': 'SANSEI',
  'Sansei': 'SANSEI',
  'CPJ': 'CPJ',
  'SDP': 'SDP',
  'Genyu': 'GENYU',
  'Mirai': 'MIRAI',
  'Ind.': 'IND',
  'Independent': 'IND'
};

const PARTY_META = {
  LDP:    { short: 'LDP (เสรีประชาธิปไตย)', en: 'Liberal Democratic Party', ja: '自民党', color: '#E63946' },
  CDP:    { short: 'CDP (ประชาธิปไตยรัฐธรรมนูญ)', en: 'Constitutional Democratic Party', ja: '立憲民主党', color: '#1D70B8' },
  CRA:    { short: 'CRA (พันธมิตรปฏิรูปสายกลาง)', en: 'Centrist Reform Alliance', ja: '中道改革連合', color: '#0073BD' },
  ISHIN:  { short: 'Ishin (นวัตกรรมญี่ปุ่น)', en: 'Japan Innovation Party', ja: '日本維新の会', color: '#38B000' },
  DPP:    { short: 'DPP (ประชาธิปไตยเพื่อประชาชน)', en: 'Democratic Party For the People', ja: '国民民主党', color: '#F59E0B' },
  KOMEI:  { short: 'Komeito (โคเมโตะ)', en: 'Komeito', ja: '公明党', color: '#EC4899' },
  REIWA:  { short: 'Reiwa (เรวะ ชินเซ็งกุมิ)', en: 'Reiwa Shinsengumi', ja: 'れいわ新選組', color: '#E83E8C' },
  JCP:    { short: 'JCP (คอมมิวนิสต์ญี่ปุ่น)', en: 'Japanese Communist Party', ja: '日本共産党', color: '#991B1B' },
  SANSEI: { short: 'Sanseitō (ซันเซโตะ)', en: 'Sanseitō', ja: '参政党', color: '#EA580C' },
  MIRAI:  { short: 'Team Mirai (ทีมมิไร)', en: 'Team Mirai', ja: 'チームみらい', color: '#06B6D4' },
  CPJ:    { short: 'CPJ (อนุรักษนิยมญี่ปุ่น)', en: 'Conservative Party of Japan', ja: '日本保守党', color: '#3B82F6' },
  GENYU:  { short: 'Genzei–Yukoku', en: 'Tax Cuts Japan & Yukoku', ja: '減税・憂国', color: '#8B5CF6' },
  SDP:    { short: 'SDP (สังคมประชาธิปไตย)', en: 'Social Democratic Party', ja: '社民党', color: '#0EA5E9' },
  IND:    { short: 'อิสระ', en: 'Independent', ja: '無所属', color: '#64748B' }
};

// วิกิพีเดียอังกฤษพิมพ์ชื่อ/ตัวเลขผิดหลายเขต จึงยึดสองอันดับแรกจากรายงานทางการใน data/jp-<ปี>-cand.js
// (ไม่แตะพรรคของผู้ชนะ: ฟุกุอิ เขต 2 ปี 2026 ลงอิสระแล้ว LDP รับเข้าพรรคหลังชนะ)
function applyOfficialTopTwo(year, districts) {
  const win = {};
  new Function('window', fs.readFileSync(path.join(ROOT, `election/world/data/jp-${year}-cand.js`), 'utf8'))(win);
  const cand = win.EWORLD_CAND['jp-' + year].d;
  for (const d of districts) {
    const { v, c: [a, b] } = cand[d.region + '|' + d.no];
    const pct = n => Math.round(n / v * 1000) / 10;
    Object.assign(d, { winner: a[0], votes: Math.floor(a[3]), pct: pct(a[3]), runner: b[0], runnerCode: b[2], runnerPct: pct(b[3]) });
  }
}

function parseJapanYear(year, wikiFile, nationalInfo) {
  const txt = fs.readFileSync(path.join(SCRATCH, wikiFile), 'utf8');
  const cut = txt.search(/==\s*Leaders'\s*races|==\s*Closest\s*races/);
  const body = cut > 0 ? txt.slice(0, cut) : txt;
  const lines = body.split('\n');
  const districts = [];
  const validPrefs = new Set(Object.values(JP_PREFS).map(v => v[0]));

  for (const line of lines) {
    if (!line.startsWith('|')) continue;
    if (!line.includes('district|') && !line.includes('district]]')) continue;
    if (line.includes('Seat abolished')) continue;
    const cols = splitRowExpanded(line.slice(1));
    if (cols.length < 13) continue;
    const dist = cols[0];
    const m = dist.match(/^([A-Za-zōūŌŪ\- ]+?)\s+(\d+)(?:st|nd|rd|th)$/);
    if (!m) continue;
    const pref = m[1].replace(/ō/g, 'o').replace(/ū/g, 'u').replace(/Ō/g, 'O').replace(/Ū/g, 'U').trim();
    if (!validPrefs.has(pref)) throw new Error('Invalid pref: ' + pref + ' from ' + dist);
    const no = +m[2];
    const winner = cols[5];
    const rawParty = cols[6];
    const code = PARTY_NORM[rawParty] || 'IND';
    const votes = parseInt((cols[7] || '').replace(/,/g, ''), 10) || null;
    const pct = parseFloat(cols[8]) || null;
    const runner = cols[11] || '';
    const runnerCode = PARTY_NORM[cols[12]] || (cols[12] || '');
    const runnerPct = parseFloat(cols[13]) || null;
    const status = cols[14] || '';
    if (!winner) throw new Error('Empty winner in ' + year + ' ' + dist + ' cols=' + JSON.stringify(cols));
    districts.push({
      region: pref, no, winner, code,
      votes, pct,
      runner, runnerCode, runnerPct, status
    });
  }

  if (districts.length !== 289) throw new Error(year + ': expected 289 SMD districts, got ' + districts.length);
  applyOfficialTopTwo(year, districts);

  // Verify SMD totals against nationalInfo.standings
  const smdCount = {};
  for (const d of districts) smdCount[d.code] = (smdCount[d.code] || 0) + 1;
  console.log('JP ' + year + ' parsed 289 SMD districts:', smdCount);
  for (const st of nationalInfo.standings) {
    const parsed = smdCount[st.code] || 0;
    if (parsed !== st.smd) {
      throw new Error(`JP ${year} SMD mismatch for ${st.code}: parsed=${parsed}, official=${st.smd}`);
    }
  }

  // Build national priority order for tie-breaking coloring
  const natRank = {};
  nationalInfo.standings.forEach((s, i) => { natRank[s.code] = i; });

  // Build prefStats for all 47 prefectures
  const prefStats = {};
  for (const pref of validPrefs) {
    const list = districts.filter(d => d.region === pref).sort((a, b) => a.no - b.no);
    const byParty = {};
    const votesByParty = {};
    for (const d of list) {
      byParty[d.code] = (byParty[d.code] || 0) + 1;
      votesByParty[d.code] = (votesByParty[d.code] || 0) + (d.votes || 0);
    }
    const sorted = Object.entries(byParty).sort((a, b) =>
      b[1] - a[1] || (votesByParty[b[0]] || 0) - (votesByParty[a[0]] || 0) || (natRank[a[0]] ?? 99) - (natRank[b[0]] ?? 99)
    );
    const topSeats = sorted[0][1];
    const tied = sorted.filter(x => x[1] === topSeats).map(x => x[0]);
    prefStats[pref] = {
      seats: list.length,
      winner: sorted[0][0],
      tie: tied.length > 1 ? tied : null,
      mix: sorted.map(([code, seats]) => ({ code, seats }))
    };
  }

  const usedCodes = new Set([
    ...nationalInfo.standings.map(s => s.code),
    ...districts.map(d => d.code)
  ]);
  const partyMeta = {};
  for (const c of usedCodes) if (PARTY_META[c]) partyMeta[c] = PARTY_META[c];

  const payload = {
    code: 'jp',
    year: String(year),
    ...nationalInfo,
    partyMeta,
    regionStats: prefStats,
    districts
  };
  const js = `/* world/data/jp-${year}.js — ผลเลือกตั้ง ส.ส. ญี่ปุ่น ค.ศ. ${year} (ครบ 47 จังหวัด / 289 เขต + 176 สัดส่วน = 465 ที่นั่ง) */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['jp-${year}']=` + JSON.stringify(payload) + ';\n';
  fs.writeFileSync(path.join(ROOT, `election/world/data/jp-${year}.js`), js, 'utf8');
  console.log(`  wrote world/data/jp-${year}.js (${(js.length / 1024).toFixed(1)} KB)`);
}

/* ---------- Run all builds ---------- */
buildWorldGeo();
buildJapanGeo();

parseJapanYear(2026, 'Results_of_the_2026_Japanese_general_election.wiki', {
  titleTh: 'เลือกตั้ง ส.ส. ญี่ปุ่น 2026',
  titleEn: '2026 Japanese General Election',
  dateTh: '8 กุมภาพันธ์ 2026 (ครั้งที่ 51)',
  dateEn: '8 February 2026 (51st General Election)',
  systemTh: 'สภาผู้แทนราษฎร 465 ที่นั่ง · แบ่งเขต 289 + สัดส่วน 176 (เกณฑ์เสียงข้างมาก 233)',
  systemEn: 'House of Representatives: 465 seats (289 SMD + 176 PR · 233 for majority)',
  noteTh: 'พรรคเสรีประชาธิปไตย (LDP) นำโดยนายกฯ ซานาเอะ ทาคาอิจิ ชนะถล่มทลาย 316 ที่นั่ง เกิน 2 ใน 3 ของสภา สูงสุดในประวัติศาสตร์หลังสงครามโลกครั้งที่ 2',
  noteEn: 'Led by PM Sanae Takaichi, the LDP won a historic landslide of 316 seats — a two-thirds supermajority and its largest postwar victory.',
  sourceUrl: 'https://en.wikipedia.org/wiki/2026_Japanese_general_election',
  sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยญี่ปุ่น (Soumu) & NHK',
  sourceLabelEn: 'Wikipedia / Ministry of Internal Affairs (Soumu) & NHK',
  totalSeats: 465,
  smdSeats: 289,
  prSeats: 176,
  majority: 233,
  standings: [
    { code: 'LDP',    total: 316, smd: 249, pr: 67, delta: '+125' },
    { code: 'CRA',    total: 49,  smd: 7,   pr: 42, delta: '-123' },
    { code: 'ISHIN',  total: 36,  smd: 20,  pr: 16, delta: '-2' },
    { code: 'DPP',    total: 28,  smd: 8,   pr: 20, delta: '0' },
    { code: 'SANSEI', total: 15,  smd: 0,   pr: 15, delta: '+12' },
    { code: 'MIRAI',  total: 11,  smd: 0,   pr: 11, delta: 'ใหม่' },
    { code: 'JCP',    total: 4,   smd: 0,   pr: 4,  delta: '-4' },
    { code: 'IND',    total: 4,   smd: 4,   pr: 0,  delta: '-8' },
    { code: 'REIWA',  total: 1,   smd: 0,   pr: 1,  delta: '-8' },
    { code: 'GENYU',  total: 1,   smd: 1,   pr: 0,  delta: 'ใหม่' }
  ]
});

parseJapanYear(2024, 'Results_of_the_2024_Japanese_general_election.wiki', {
  titleTh: 'เลือกตั้ง ส.ส. ญี่ปุ่น 2024',
  titleEn: '2024 Japanese General Election',
  dateTh: '27 ตุลาคม 2024 (ครั้งที่ 50)',
  dateEn: '27 October 2024 (50th General Election)',
  systemTh: 'สภาผู้แทนราษฎร 465 ที่นั่ง · แบ่งเขต 289 + สัดส่วน 176 (เกณฑ์เสียงข้างมาก 233)',
  systemEn: 'House of Representatives: 465 seats (289 SMD + 176 PR · 233 for majority)',
  noteTh: 'พรรคร่วมรัฐบาล LDP–Komeito สูญเสียเสียงข้างมากในสภาผู้แทนฯ เป็นครั้งแรกตั้งแต่ปี 2009 ขณะที่พรรคฝ่ายค้านหลัก CDP พุ่งขึ้นเป็น 148 ที่นั่ง',
  noteEn: 'The ruling LDP–Komeito coalition lost its lower house majority for the first time since 2009, while the opposition CDP surged to 148 seats.',
  sourceUrl: 'https://en.wikipedia.org/wiki/2024_Japanese_general_election',
  sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยญี่ปุ่น (Soumu)',
  sourceLabelEn: 'Wikipedia / Ministry of Internal Affairs (Soumu)',
  totalSeats: 465,
  smdSeats: 289,
  prSeats: 176,
  majority: 233,
  turnout: 53.85,
  standings: [
    { code: 'LDP',    total: 191, smd: 132, pr: 59, delta: '-68' },
    { code: 'CDP',    total: 148, smd: 104, pr: 44, delta: '+52' },
    { code: 'ISHIN',  total: 38,  smd: 23,  pr: 15, delta: '-3' },
    { code: 'DPP',    total: 28,  smd: 11,  pr: 17, delta: '+17' },
    { code: 'KOMEI',  total: 24,  smd: 4,   pr: 20, delta: '-8' },
    { code: 'IND',    total: 12,  smd: 12,  pr: 0,  delta: '0' },
    { code: 'REIWA',  total: 9,   smd: 0,   pr: 9,  delta: '+6' },
    { code: 'JCP',    total: 8,   smd: 1,   pr: 7,  delta: '-2' },
    { code: 'SANSEI', total: 3,   smd: 0,   pr: 3,  delta: 'ใหม่' },
    { code: 'CPJ',    total: 3,   smd: 1,   pr: 2,  delta: 'ใหม่' },
    { code: 'SDP',    total: 1,   smd: 1,   pr: 0,  delta: '0' }
  ]
});
