/* ============================================================================
   wind-city.js — อุโมงค์ลมเสมือน: ลมไหลผ่านตึกในเมือง (CFD 2 มิติ คำนวณสด)

   ใช้ที่ stats/explore.html — แผง "ลมไหลผ่านเมือง — จำลอง CFD"
   ภาพแบบเดียวกับงาน CFD ของสถาปนิก/วิศวกร (แผนที่สีความเร็วลมรอบตึก + เส้นกระแสลม)
   แต่คำนวณสดในเครื่องผู้ใช้ — วาด/ลบตึกเองได้ เปลี่ยนทิศลมได้

   ── ฟิสิกส์ ──────────────────────────────────────────────────────────────
   ใช้วิธี Lattice Boltzmann (LBM) แบบ D2Q9 + การชนแบบ BGK
   ซึ่งให้ผลเท่ากับสมการ Navier–Stokes ของของไหลอัดตัวไม่ได้เมื่อความเร็วต่ำกว่าเสียงมาก
     • ผนังตึก: bounce-back (ลมไม่ทะลุ ความเร็วที่ผิวเป็นศูนย์)
     • ขอบเหนือลม: บังคับเป็นลมอิสระตามทิศ/ความเร็วที่เลือก
     • ขอบใต้ลม: ปล่อยออก (ค่าเท่ากับช่องข้างใน)
     • ความปั่นป่วนระดับเล็กกว่าช่องกริด: Smagorinsky (Cs = 0.15) กันการคำนวณระเบิด

   ── ข้อจำกัดที่ต้องบอกตรง ๆ ────────────────────────────────────────────
   • เป็น "ระนาบเดียวที่ระดับคนเดิน" (2 มิติ) — ลมจริงข้ามหลังคาและม้วนลงจากตึกสูงได้
     (downwash) ซึ่งแบบ 2 มิติไม่มี ความเร็วรอบตึกสูงจริงจึงมักแรงกว่าที่เห็นที่นี่
   • เลขเรย์โนลด์ในกริดต่ำกว่าของจริงมาก (ราวหลักร้อย เทียบหลักล้านในเมืองจริง)
     รูปแบบการไหลรอบวัตถุเหลี่ยมคล้ายกัน แต่ตัวเลขเป็น "อัตราส่วนเทียบลมอิสระ" โดยประมาณ
   • ไม่มีโปรไฟล์ลมตามความสูง ไม่มีความร้อน/ต้นไม้ — เป็นสื่อการเรียนรู้ ไม่ใช่รายงานออกแบบ
   ========================================================================== */
window.WindCity = (function () {
  'use strict';

  var NX = 300, NY = 180;         // กริด 300×180 ช่อง
  var DX = 2;                     // 1 ช่อง = 2 เมตร → พื้นที่ 600 × 360 ม.
  var U0 = 0.08;                  // ความเร็วลมอิสระในหน่วยกริด (ต่ำกว่าเสียงมาก)
  var TAU0 = 0.53;                // ความหนืดพื้นฐาน ν = (τ−½)/3
  var CS2 = 0.15 * 0.15;          // ค่าคงที่ Smagorinsky ยกกำลังสอง

  var EX = [0, 1, 0, -1, 0, 1, -1, -1, 1];
  var EY = [0, 0, 1, 0, -1, 1, 1, -1, -1];      // y ชี้ลง (ทิศใต้บนจอ)
  var W  = [4/9, 1/9, 1/9, 1/9, 1/9, 1/36, 1/36, 1/36, 1/36];
  var OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6];

  /* ทิศ "ลมพัดมาจาก" — มุมของเวกเตอร์การไหล (x ขวา, y ลง) */
  var DIRS = [
    { id: 'W',  th: 'ลมตะวันตก (พัดไปทางตะวันออก)',              dx:  1, dy:  0 },
    { id: 'SW', th: 'ลมตะวันตกเฉียงใต้ (มรสุมฤดูฝน)',             dx:  1, dy: -1 },
    { id: 'S',  th: 'ลมใต้ (ลมทะเลหน้าร้อน กทม.)',                dx:  0, dy: -1 },
    { id: 'NE', th: 'ลมตะวันออกเฉียงเหนือ (มรสุมฤดูหนาว)',        dx: -1, dy:  1 },
    { id: 'N',  th: 'ลมเหนือ',                                    dx:  0, dy:  1 },
    { id: 'E',  th: 'ลมตะวันออก',                                 dx: -1, dy:  0 }
  ];

  /* ── เกณฑ์ความสบายของคนเดินเท้า (อิงแนวคิดเกณฑ์ Lawson/LDDC แบบย่อ) ──
     เกณฑ์จริงใช้ "ความถี่ที่ลมแรงเกินค่า" ตลอดปี ที่นี่ใช้ความเร็วเฉลี่ย ณ จุดนั้นแทน */
  var COMFORT = [
    { max: 2.5, col: '#2e7dd7', th: 'นั่งเล่นนาน ๆ ได้' },
    { max: 4,   col: '#22b3a6', th: 'นั่งพักสั้น ๆ' },
    { max: 6,   col: '#7cc84a', th: 'ยืน / รอรถ' },
    { max: 8,   col: '#f2c624', th: 'เดินผ่านสบาย' },
    { max: 10,  col: '#f2870f', th: 'เริ่มไม่สบาย' },
    { max: 15,  col: '#e0301e', th: 'ลมแรง เดินลำบาก' },
    { max: 1e9, col: '#9b1c6e', th: 'อันตราย (เกิน 15 ม./วิ)' }
  ];

  /* แถบสีความเร็วแบบ "jet" ที่โปรแกรม CFD ทั่วไปใช้ — จงใจใช้ให้อ่านคู่กับภาพ CFD จริงได้ */
  var JET = [[0, [0, 0, 140]], [0.15, [0, 40, 255]], [0.35, [0, 210, 255]], [0.5, [60, 230, 120]],
             [0.65, [230, 240, 40]], [0.82, [255, 130, 0]], [1, [200, 0, 0]]];
  function jet(t) {
    if (t <= 0) return JET[0][1]; if (t >= 1) return JET[JET.length - 1][1];
    for (var k = 1; k < JET.length; k++) if (t <= JET[k][0]) {
      var a = JET[k - 1], b = JET[k], s = (t - a[0]) / (b[0] - a[0]);
      return [a[1][0] + (b[1][0] - a[1][0]) * s, a[1][1] + (b[1][1] - a[1][1]) * s, a[1][2] + (b[1][2] - a[1][2]) * s];
    }
  }
  function hex2rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  var COMFORT_RGB = COMFORT.map(function (c) { return hex2rgb(c.col); });

  /* ── ผังเมืองตัวอย่าง (หน่วยเมตร: x, y, กว้าง, ยาว) ── */
  function presetGrid() {          // ย่านตึกแถวเป็นบล็อก + ตึกสูงกลางเมือง
    var r = [];
    for (var by = 0; by < 4; by++) for (var bx = 0; bx < 6; bx++) {
      var x = 150 + bx * 64, y = 60 + by * 64;
      if (bx === 2 && by === 1) continue;
      var w = (bx + by) % 3 === 0 ? 40 : 30, h = (bx * by) % 2 === 0 ? 40 : 26;
      r.push([x, y, w, h]);
    }
    r.push([278, 124, 46, 46]);     // ตึกสูงกลางบล็อก
    r.push([40, 250, 70, 70]);      // ห้างใหญ่มุมล่างซ้าย
    return r;
  }
  var PRESETS = [
    { id: 'grid',   th: 'ย่านบล็อกตึก + ตึกสูงกลางเมือง', rects: presetGrid() },
    { id: 'tower',  th: 'ตึกสูงเดี่ยวกลางที่โล่ง (ดูกระแสวนท้ายตึก)', rects: [[200, 150, 60, 60]] },
    { id: 'canyon', th: 'ช่องแคบระหว่างสองตึก (ลมเร่งแบบเวนทูรี)', rects: [[220, 60, 60, 112], [220, 188, 60, 112]] },
    { id: 'court',  th: 'ลานกลางล้อมด้วยตึก', rects: [[220, 90, 160, 30], [220, 240, 160, 30], [220, 120, 30, 120], [350, 120, 30, 50], [350, 200, 30, 40]] },
    { id: 'row',    th: 'ตึกแถวเรียงขวางลม (ลมอับหลังแถว)', rects: [[180, 40, 24, 70], [180, 125, 24, 70], [180, 210, 24, 70], [300, 70, 24, 70], [300, 160, 24, 70]] },
    { id: 'empty',  th: 'ว่างเปล่า — วาดตึกเอง', rects: [] }
  ];

  /* ===================================================================== */
  function Sim() {
    var N = NX * NY;
    this.f = new Float32Array(9 * N);
    this.g = new Float32Array(9 * N);
    this.rho = new Float32Array(N);
    this.ux = new Float32Array(N);
    this.uy = new Float32Array(N);
    this.solid = new Uint8Array(N);
    this.u0x = U0; this.u0y = 0;
    this.steps = 0;
    this.reset();
  }
  Sim.prototype.setWind = function (d) {
    var L = Math.sqrt(d.dx * d.dx + d.dy * d.dy);
    this.u0x = U0 * d.dx / L; this.u0y = U0 * d.dy / L;
  };
  Sim.prototype.feqAll = function (arr, i, r, ux, uy) {
    var usq = 1.5 * (ux * ux + uy * uy), N = NX * NY;
    for (var a = 0; a < 9; a++) {
      var eu = 3 * (EX[a] * ux + EY[a] * uy);
      arr[a * N + i] = W[a] * r * (1 + eu + 0.5 * eu * eu - usq);
    }
  };
  Sim.prototype.reset = function () {
    var N = NX * NY;
    for (var i = 0; i < N; i++) {
      var s = this.solid[i];
      this.feqAll(this.f, i, 1, s ? 0 : this.u0x, s ? 0 : this.u0y);
      this.rho[i] = 1; this.ux[i] = s ? 0 : this.u0x; this.uy[i] = s ? 0 : this.u0y;
    }
    this.steps = 0;
  };
  Sim.prototype.setSolid = function (i, v) {
    if (this.solid[i] === v) return;
    this.solid[i] = v;
    if (v) { this.feqAll(this.f, i, 1, 0, 0); this.ux[i] = 0; this.uy[i] = 0; }
    else this.feqAll(this.f, i, 1, 0, 0);
  };
  Sim.prototype.step = function () {
    var N = NX * NY, f = this.f, g = this.g, solid = this.solid;
    var rhoA = this.rho, uxA = this.ux, uyA = this.uy;
    var y, x, a, i, ci = this.CI || (this.CI = new Int32Array(9));
    var OFF = [0, 1, NX, -1, -NX, NX + 1, NX - 1, -NX - 1, -NX + 1];
    var C = 18 * 1.41421356 * CS2, T2 = TAU0 * TAU0;
    for (y = 0; y < NY; y++) for (x = 0; x < NX; x++) {
      i = y * NX + x;
      if (solid[i]) { for (a = 0; a < 9; a++) g[a * N + i] = f[a * N + i]; continue; }
      /* ดึงค่า (pull streaming) — ช่องในใช้ออฟเซ็ตตรง ๆ ช่องริมขอบหนีบพิกัด */
      if (x > 0 && y > 0 && x < NX - 1 && y < NY - 1) {
        for (a = 0; a < 9; a++) ci[a] = i - OFF[a];
      } else {
        for (a = 0; a < 9; a++) {
          var sx = x - EX[a], sy = y - EY[a];
          if (sx < 0) sx = 0; else if (sx >= NX) sx = NX - 1;
          if (sy < 0) sy = 0; else if (sy >= NY) sy = NY - 1;
          ci[a] = sy * NX + sx;
        }
      }
      /* bounce-back: ถ้าช่องต้นทางเป็นตึก ใช้ค่าที่สะท้อนกลับจากตัวเอง */
      var f0 = f[i];
      var f1 = solid[ci[1]] ? f[3 * N + i] : f[N + ci[1]];
      var f2 = solid[ci[2]] ? f[4 * N + i] : f[2 * N + ci[2]];
      var f3 = solid[ci[3]] ? f[N + i] : f[3 * N + ci[3]];
      var f4 = solid[ci[4]] ? f[2 * N + i] : f[4 * N + ci[4]];
      var f5 = solid[ci[5]] ? f[7 * N + i] : f[5 * N + ci[5]];
      var f6 = solid[ci[6]] ? f[8 * N + i] : f[6 * N + ci[6]];
      var f7 = solid[ci[7]] ? f[5 * N + i] : f[7 * N + ci[7]];
      var f8 = solid[ci[8]] ? f[6 * N + i] : f[8 * N + ci[8]];
      var r = f0 + f1 + f2 + f3 + f4 + f5 + f6 + f7 + f8;
      var ux = (f1 - f3 + f5 - f6 - f7 + f8) / r, uy = (f2 - f4 + f5 + f6 - f7 - f8) / r;
      var usq = 1.5 * (ux * ux + uy * uy), w0 = r * 4 / 9, w1 = r / 9, w2 = r / 36, t;
      var e0 = w0 * (1 - usq);
      t = 3 * ux;        var e1 = w1 * (1 + t + 0.5 * t * t - usq), e3 = w1 * (1 - t + 0.5 * t * t - usq);
      t = 3 * uy;        var e2 = w1 * (1 + t + 0.5 * t * t - usq), e4 = w1 * (1 - t + 0.5 * t * t - usq);
      t = 3 * (ux + uy); var e5 = w2 * (1 + t + 0.5 * t * t - usq), e7 = w2 * (1 - t + 0.5 * t * t - usq);
      t = 3 * (uy - ux); var e6 = w2 * (1 + t + 0.5 * t * t - usq), e8 = w2 * (1 - t + 0.5 * t * t - usq);
      /* Smagorinsky: ความหนืดเพิ่มตามความเค้นที่ไม่สมดุล */
      var n1 = f1 - e1, n2 = f2 - e2, n3 = f3 - e3, n4 = f4 - e4, n5 = f5 - e5, n6 = f6 - e6, n7 = f7 - e7, n8 = f8 - e8;
      var dg = n5 + n6 + n7 + n8;
      var pxx = n1 + n3 + dg, pyy = n2 + n4 + dg, pxy = n5 - n6 + n7 - n8;
      var Q = Math.sqrt(pxx * pxx + pyy * pyy + 2 * pxy * pxy);
      var om = 2 / (TAU0 + Math.sqrt(T2 + C * Q / r));
      g[i] = f0 + om * (e0 - f0);
      g[N + i] = f1 + om * (e1 - f1);         g[2 * N + i] = f2 + om * (e2 - f2);
      g[3 * N + i] = f3 + om * (e3 - f3);     g[4 * N + i] = f4 + om * (e4 - f4);
      g[5 * N + i] = f5 + om * (e5 - f5);     g[6 * N + i] = f6 + om * (e6 - f6);
      g[7 * N + i] = f7 + om * (e7 - f7);     g[8 * N + i] = f8 + om * (e8 - f8);
      rhoA[i] = r; uxA[i] = ux; uyA[i] = uy;
    }
    /* ขอบ: ฝั่งเหนือลม = ลมอิสระ · ฝั่งใต้ลม = ปล่อยออก */
    var u0x = this.u0x, u0y = this.u0y, self = this;
    function edge(i, j, nx, ny) {          // (nx,ny) = ทิศชี้เข้าโดเมน, j = ช่องข้างใน
      if (solid[i]) return;
      if (nx * u0x + ny * u0y > 1e-6) {
        self.feqAll(g, i, 1, u0x, u0y); rhoA[i] = 1; uxA[i] = u0x; uyA[i] = u0y;
      } else {
        for (var a = 0; a < 9; a++) g[a * N + i] = g[a * N + j];
        rhoA[i] = rhoA[j]; uxA[i] = uxA[j]; uyA[i] = uyA[j];
      }
    }
    for (y = 0; y < NY; y++) { edge(y * NX, y * NX + 1, 1, 0); edge(y * NX + NX - 1, y * NX + NX - 2, -1, 0); }
    for (x = 0; x < NX; x++) { edge(x, NX + x, 0, 1); edge((NY - 1) * NX + x, (NY - 2) * NX + x, 0, -1); }
    this.f = g; this.g = f;
    this.steps++;
  };
  Sim.prototype.bad = function () {
    var c = (NY >> 1) * NX + (NX >> 1);
    return !isFinite(this.rho[c]) || !isFinite(this.ux[c]);
  };

  /* ===================================================================== */
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function App(host) {
    this.host = host;
    this.sim = new Sim();
    this.preset = PRESETS[0];
    this.dir = DIRS[0];
    this.uref = 5;              // ความเร็วลมอิสระ (ม./วิ ที่ระดับคนเดิน)
    this.mode = 0;              // 0 ความเร็ว · 1 ความสบาย · 2 ความดัน · 3 การหมุนวน
    this.tool = 'add';
    this.particles = true;
    this.playing = true;
    this.raf = null;
    this.spf = 8;
    this.parts = null;
    this.build();
    this.loadPreset(this.preset);
  }

  App.prototype.build = function () {
    var self = this, h = this.host;
    h.innerHTML = '';
    var kp = el('div', 'kpis');
    kp.innerHTML =
      '<div class="kpi accent"><div class="k-top">ลมอิสระที่ตั้งไว้</div><div class="k-num"><span data-k="uref">5</span><span class="u">ม./วิ</span></div><div class="k-sub" data-k="dir">—</div></div>' +
      '<div class="kpi accent"><div class="k-top">ลมแรงสุดรอบตึก</div><div class="k-num"><span data-k="umax">—</span><span class="u">ม./วิ</span></div><div class="k-sub" data-k="amp">—</div></div>' +
      '<div class="kpi"><div class="k-top">พื้นที่ลมแรงจนเดินไม่สบาย</div><div class="k-num"><span data-k="windy">—</span><span class="u">%</span></div><div class="k-sub">ของพื้นที่โล่งที่ลมเกิน 10 ม./วิ</div></div>' +
      '<div class="kpi"><div class="k-top">พื้นที่ลมอับ</div><div class="k-num"><span data-k="calm">—</span><span class="u">%</span></div><div class="k-sub">ลมเหลือไม่ถึง 30% ของลมอิสระ — ร้อนอบ ฝุ่นค้าง</div></div>';
    h.appendChild(kp);

    var card = el('div', 'card full');
    card.innerHTML =
      '<div class="card-head"><h2><svg class="mdico"><use href="#i-wind"></use></svg> อุโมงค์ลมเสมือน — ลมไหลผ่านตึก คำนวณสดในเครื่องคุณ</h2><span class="tag">วาดตึกเองได้</span></div>' +
      '<p class="sub">เลือก <b>ผังเมือง</b> และ <b>ทิศลม</b> แล้วดูลมเร่งตัวที่มุมตึกและช่องแคบ (สีแดง) กับลมอับหลังตึก (สีน้ำเงินเข้ม) · ' +
      '<b>ลากบนแผนที่เพื่อวาดตึกใหม่</b> หรือสลับเป็นยางลบ · เส้นขาวที่วิ่งคือก้อนอากาศที่ลอยตามลมจริง · ชี้ที่จุดไหนก็ได้เพื่อดูความเร็วลม</p>';
    var tb = el('div', 'tl-toolbar');
    var sPre = el('select'); PRESETS.forEach(function (p, k) { var o = el('option', null, 'ผัง: ' + p.th); o.value = k; sPre.appendChild(o); });
    var sDir = el('select'); DIRS.forEach(function (d, k) { var o = el('option', null, d.th); o.value = k; sDir.appendChild(o); });
    var sMode = el('select');
    ['แสดง: ความเร็วลม', 'แสดง: ความสบายของคนเดินเท้า', 'แสดง: ความดันลม (Cp)', 'แสดง: กระแสวน (vorticity)'].forEach(function (t, k) { var o = el('option', null, t); o.value = k; sMode.appendChild(o); });
    var lab = el('label', 'tsu-mag', 'ลม <b data-k="ulab">5</b> ม./วิ <input type="range" min="1" max="15" step="0.5" value="5">');
    var bTool = el('button', 'tl-btn', '✏️ วาดตึก'); bTool.title = 'สลับระหว่างวาดตึกกับลบตึก';
    var bPart = el('button', 'tl-btn', '〰 เส้นลม: เปิด');
    var bPlay = el('button', 'tl-btn', '⏸ หยุด');
    var bReset = el('button', 'tl-btn', '↺ เริ่มใหม่');
    var eng = el('span', 'tl-year-lab'); eng.style.cssText = 'min-width:auto;color:var(--ink-soft);font-size:12px';
    [sPre, sDir, sMode, lab, bTool, bPart, bPlay, bReset, eng].forEach(function (n) { tb.appendChild(n); });
    card.appendChild(tb);

    var box = el('div', 'wc-map');
    var cv = el('canvas'); cv.width = NX; cv.height = NY;
    var ov = el('canvas', 'wc-ov');
    var tip = el('div', 'tsu-tip'); tip.hidden = true;
    box.appendChild(cv); box.appendChild(ov); box.appendChild(tip);
    card.appendChild(box);
    var leg = el('div', 'tl-legend wc-legend'); card.appendChild(leg);
    card.appendChild(el('div', 'src',
      'คำนวณด้วยวิธี <a href="https://en.wikipedia.org/wiki/Lattice_Boltzmann_methods" target="_blank" rel="noopener">Lattice Boltzmann (D2Q9) ↗</a> บนกริด ' + NX + '×' + NY + ' ช่อง (ช่องละ ' + DX + ' ม. รวม ' + NX * DX + '×' + NY * DX + ' ม.) · ' +
      'เกณฑ์ความสบายดัดแปลงจาก<a href="https://doi.org/10.1016/0167-6105(78)90002-8" target="_blank" rel="noopener">เกณฑ์ Lawson ↗</a> (ของจริงวัดจากความถี่ที่ลมแรงเกินค่าตลอดปี ที่นี่ใช้ความเร็วเฉลี่ยแทน) · ' +
      '<b>เป็นสื่อการเรียนรู้ ไม่ใช่รายงานออกแบบอาคาร</b> — งานจริงใช้ CFD 3 มิติหรืออุโมงค์ลมตามมาตรฐาน เช่น AIJ/COST 732'));
    h.appendChild(card);

    var notes = el('div', 'card full gt-notes');
    notes.innerHTML =
      '<div class="gt-two-col"><div><h3>อ่านภาพนี้ยังไง</h3><ul>' +
      '<li><b>มุมตึกด้านเหนือลม</b> — ลมแยกตัวและเร่งขึ้น 1.3–2 เท่า เป็นจุดที่ร่มปลิว ป้ายล้มบ่อย</li>' +
      '<li><b>ช่องแคบระหว่างตึก</b> — ลมถูกบีบจึงเร่งตัว (ปรากฏการณ์เวนทูรี) ซอยแคบระหว่างตึกสูงจึงลมแรงผิดปกติ</li>' +
      '<li><b>หลังตึก</b> — เกิดกระแสวนและลมอับ อากาศถ่ายเทไม่ดี ฝุ่น PM2.5 และความร้อนสะสม</li>' +
      '<li><b>หน้าตึก</b> — ความดันบวก (Cp &gt; 0) ลมดันเข้าหน้าต่าง · ด้านข้างและหลังเป็นความดันลบ ลมดูดออก — ใช้ออกแบบการระบายอากาศธรรมชาติ</li>' +
      '</ul><h3>ทิศลมของกรุงเทพฯ</h3><ul>' +
      '<li><b>มี.ค.–พ.ค.</b> ลมใต้ (ลมทะเลจากอ่าวไทย) ช่วยคลายร้อนช่วงบ่าย — ตึกสูงริมแม่น้ำที่เรียงขวางลมนี้ทำให้ย่านด้านหลังอับลม</li>' +
      '<li><b>พ.ค.–ต.ค.</b> มรสุมตะวันตกเฉียงใต้ · <b>พ.ย.–ก.พ.</b> มรสุมตะวันออกเฉียงเหนือ ลมอ่อน อากาศนิ่ง ฝุ่นสะสม</li>' +
      '</ul></div><div><h3>สิ่งที่แบบจำลองนี้<u>ทำไม่ได้</u></h3><ul>' +
      '<li><b>มิติความสูง</b> — เป็นระนาบเดียวที่ระดับคนเดิน ลมจริงข้ามหลังคาได้ และตึกสูงจะดึงลมแรงจากข้างบนม้วนลงมาที่พื้น (downwash) ซึ่งที่นี่ไม่มี ลมรอบตึกสูงจริงจึงมักแรงกว่าในภาพ</li>' +
      '<li><b>ขนาดจริงของความปั่นป่วน</b> — เลขเรย์โนลด์ในกริดอยู่ราวหลักร้อย ขณะที่เมืองจริงอยู่หลักล้าน รูปแบบการไหลรอบตึกเหลี่ยมคล้ายกัน แต่ตัวเลขเป็นค่าประมาณ</li>' +
      '<li><b>ต้นไม้ ความร้อนจากพื้นถนน และลมกระโชก</b> — ไม่ได้ใส่</li>' +
      '</ul><h3>ทำงานยังไง</h3><ul>' +
      '<li>แทนอากาศด้วย "กลุ่มอนุภาค" 9 ทิศในทุกช่องกริด แต่ละก้าวเวลาอนุภาคเคลื่อนไปช่องข้าง ๆ แล้วชนกันจนเข้าใกล้สมดุล — ผลรวมของทั้งหมดให้การไหลแบบเดียวกับสมการ Navier–Stokes</li>' +
      '<li>ผนังตึกสะท้อนอนุภาคกลับ (bounce-back) · ความปั่นป่วนเล็กกว่าช่องกริดใช้แบบจำลอง Smagorinsky</li>' +
      '<li>ความเร็วในกริดคิดเป็น "อัตราส่วนเทียบลมอิสระ" แล้วคูณด้วยความเร็วลมที่คุณตั้ง</li>' +
      '</ul></div></div>';
    h.appendChild(notes);

    this.ui = { sPre: sPre, sDir: sDir, sMode: sMode, range: lab.querySelector('input'), bTool: bTool, bPart: bPart, bPlay: bPlay, bReset: bReset,
                eng: eng, box: box, cv: cv, ov: ov, tip: tip, leg: leg, k: {} };
    [].forEach.call(h.querySelectorAll('[data-k]'), function (n) { self.ui.k[n.getAttribute('data-k')] = n; });
    this.ctx = cv.getContext('2d');
    this.img = this.ctx.createImageData(NX, NY);
    this.octx = ov.getContext('2d');

    sPre.onchange = function () { self.loadPreset(PRESETS[+sPre.value]); };
    sDir.onchange = function () { self.dir = DIRS[+sDir.value]; self.sim.setWind(self.dir); self.sim.reset(); self.parts = null; self.kpiDir(); };
    sMode.onchange = function () { self.mode = +sMode.value; self.legend(); self.draw(); };
    this.ui.range.oninput = function () { self.uref = +this.value; self.ui.k.ulab.textContent = self.uref; self.ui.k.uref.textContent = self.uref; self.legend(); self.draw(); };
    bTool.onclick = function () { self.tool = self.tool === 'add' ? 'erase' : 'add'; bTool.textContent = self.tool === 'add' ? '✏️ วาดตึก' : '🧽 ลบตึก'; };
    bPart.onclick = function () { self.particles = !self.particles; bPart.textContent = '〰 เส้นลม: ' + (self.particles ? 'เปิด' : 'ปิด'); self.octx.clearRect(0, 0, ov.width, ov.height); };
    bPlay.onclick = function () { self.setPlaying(!self.playing); };
    bReset.onclick = function () { self.sim.reset(); self.parts = null; };

    /* วาด/ลบตึกด้วยการลาก */
    var drawing = false;
    function cell(ev) {
      var r = box.getBoundingClientRect();
      return { x: Math.floor((ev.clientX - r.left) / r.width * NX), y: Math.floor((ev.clientY - r.top) / r.height * NY), px: ev.clientX - r.left, py: ev.clientY - r.top };
    }
    function paint(c) {
      var R = 4, v = self.tool === 'add' ? 1 : 0;
      for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
        var x = c.x + dx, y = c.y + dy;
        if (x < 3 || y < 3 || x >= NX - 3 || y >= NY - 3) continue;
        self.sim.setSolid(y * NX + x, v);
      }
    }
    box.addEventListener('pointerdown', function (ev) { drawing = true; box.setPointerCapture(ev.pointerId); paint(cell(ev)); });
    box.addEventListener('pointerup', function () { drawing = false; });
    box.addEventListener('pointercancel', function () { drawing = false; });
    box.addEventListener('pointerleave', function () { tip.hidden = true; });
    box.addEventListener('pointermove', function (ev) {
      var c = cell(ev);
      if (drawing) paint(c);
      if (c.x < 0 || c.y < 0 || c.x >= NX || c.y >= NY) { tip.hidden = true; return; }
      var i = c.y * NX + c.x;
      if (self.sim.solid[i]) { tip.innerHTML = '<b>ตึก</b>'; }
      else {
        var s = self.speedAt(i), cf = comfortOf(s);
        tip.innerHTML = '<b>' + s.toFixed(1) + ' ม./วิ</b> (' + (s / self.uref).toFixed(2) + '× ลมอิสระ)<br>' + cf.th;
      }
      tip.hidden = false;
      tip.style.left = Math.min(c.px + 14, box.clientWidth - 170) + 'px';
      tip.style.top = Math.max(c.py - 44, 4) + 'px';
    });
    this.kpiDir();
    this.legend();
  };

  function comfortOf(s) { for (var k = 0; k < COMFORT.length; k++) if (s < COMFORT[k].max) return COMFORT[k]; return COMFORT[COMFORT.length - 1]; }

  App.prototype.kpiDir = function () { this.ui.k.dir.textContent = this.dir.th; };
  App.prototype.speedAt = function (i) {
    var s = this.sim, u = Math.sqrt(s.ux[i] * s.ux[i] + s.uy[i] * s.uy[i]);
    return u / U0 * this.uref;
  };

  App.prototype.loadPreset = function (p) {
    this.preset = p;
    var s = this.sim; s.solid.fill(0);
    p.rects.forEach(function (r) {
      var x0 = Math.round(r[0] / DX), y0 = Math.round(r[1] / DX), x1 = Math.round((r[0] + r[2]) / DX), y1 = Math.round((r[1] + r[3]) / DX);
      for (var y = Math.max(3, y0); y < Math.min(NY - 3, y1); y++) for (var x = Math.max(3, x0); x < Math.min(NX - 3, x1); x++) s.solid[y * NX + x] = 1;
    });
    s.setWind(this.dir);
    s.reset();
    this.parts = null;
  };

  App.prototype.legend = function () {
    var h = '';
    if (this.mode === 1) {
      h = COMFORT.map(function (c) { return '<span class="wc-sw"><i style="background:' + c.col + '"></i>' + c.th + '</span>'; }).join('');
    } else {
      var lo, hi, unit, g = [];
      for (var k = 0; k <= 10; k++) { var c = jet(k / 10); g.push('rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ') ' + k * 10 + '%'); }
      if (this.mode === 0) { lo = '0'; hi = (this.uref * 2).toFixed(1); unit = 'ม./วิ (สีแดง = 2 เท่าของลมอิสระ)'; }
      else if (this.mode === 2) { lo = '−1.5'; hi = '+1'; unit = 'Cp — บวก = ลมดันเข้า · ลบ = ลมดูดออก'; }
      else { lo = 'หมุนตามเข็ม'; hi = 'ทวนเข็ม'; unit = 'กระแสวน'; }
      h = '<span>' + lo + '</span><span class="wc-bar" style="background:linear-gradient(90deg,' + g.join(',') + ')"></span><span>' + hi + '</span><span style="color:var(--ink-soft)">' + unit + '</span>';
    }
    this.ui.leg.innerHTML = h;
  };

  App.prototype.draw = function () {
    var s = this.sim, d = this.img.data, N = NX * NY, mode = this.mode, uref = this.uref;
    var dark = document.documentElement.getAttribute('data-theme') === 'dark' || document.body.classList.contains('dark');
    var bc = dark ? [225, 232, 238] : [250, 250, 252];
    var umax = 0, windy = 0, calm = 0, open = 0;
    for (var i = 0; i < N; i++) {
      var o = i * 4, c;
      if (s.solid[i]) { d[o] = bc[0]; d[o + 1] = bc[1]; d[o + 2] = bc[2]; d[o + 3] = 255; continue; }
      var ux = s.ux[i], uy = s.uy[i], u = Math.sqrt(ux * ux + uy * uy) / U0;   // อัตราส่วนเทียบลมอิสระ
      var x = i % NX, y = (i / NX) | 0;
      if (x > 4 && y > 4 && x < NX - 5 && y < NY - 5) {
        open++; if (u > umax) umax = u;
        if (u * uref > 10) windy++;
        if (u < 0.3) calm++;
      }
      if (mode === 0) c = jet(u / 2);
      else if (mode === 1) c = COMFORT_RGB[COMFORT.indexOf(comfortOf(u * uref))];
      else if (mode === 2) { var cp = (s.rho[i] - 1) / 3 / (0.5 * U0 * U0); c = jet((cp + 1.5) / 2.5); }
      else {
        var xl = x > 0 ? i - 1 : i, xr = x < NX - 1 ? i + 1 : i, yu = y > 0 ? i - NX : i, yd = y < NY - 1 ? i + NX : i;
        var w = ((s.uy[xr] - s.uy[xl]) - (s.ux[yd] - s.ux[yu])) / U0;
        c = jet(0.5 - w * 0.6);
      }
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
    this.ctx.putImageData(this.img, 0, 0);
    if (s.steps % 10 < 2 || !this.playing) {
      var k = this.ui.k;
      k.umax.textContent = (umax * uref).toFixed(1);
      k.amp.textContent = 'แรงกว่าลมอิสระ ' + umax.toFixed(2) + ' เท่า (มุมตึก/ช่องแคบ)';
      k.windy.textContent = open ? (windy / open * 100).toFixed(1) : '0';
      k.calm.textContent = open ? (calm / open * 100).toFixed(1) : '0';
      var tsec = s.steps * U0 * DX / uref;
      this.ui.eng.textContent = 'ก้าวที่ ' + s.steps.toLocaleString() + ' · เวลาจำลอง ' + (tsec < 60 ? tsec.toFixed(0) + ' วิ' : (tsec / 60).toFixed(1) + ' นาที');
    }
  };

  /* ก้อนอากาศลอยตามลม — วาดเป็นริ้วจาง ๆ แบบเส้นกระแสในภาพ CFD */
  App.prototype.drawParticles = function (nsteps) {
    var ov = this.ui.ov, w = ov.clientWidth, h = ov.clientHeight, dpr = window.devicePixelRatio || 1;
    if (ov.width !== Math.round(w * dpr) || ov.height !== Math.round(h * dpr)) { ov.width = Math.round(w * dpr); ov.height = Math.round(h * dpr); this.parts = null; }
    var ctx = this.octx, s = this.sim, sx = ov.width / NX, sy = ov.height / NY, P = 1400;
    var self = this;
    function spawn(p, anywhere) {
      for (var t = 0; t < 20; t++) {
        var x, y;
        if (anywhere) { x = Math.random() * NX; y = Math.random() * NY; }
        else {
          /* เกิดใหม่ที่ขอบเหนือลม */
          var ux = s.u0x, uy = s.u0y, ax = Math.abs(ux), ay = Math.abs(uy);
          if (Math.random() * (ax + ay) < ax) { x = ux > 0 ? 1 : NX - 2; y = Math.random() * NY; }
          else { y = uy > 0 ? 1 : NY - 2; x = Math.random() * NX; }
        }
        if (!s.solid[(y | 0) * NX + (x | 0)]) { p.x = x; p.y = y; p.age = 0; return; }
      }
      p.x = -1;
    }
    if (!this.parts) {
      this.parts = [];
      for (var k = 0; k < P; k++) { var p = { x: 0, y: 0, age: 0 }; spawn(p, true); p.age = Math.random() * 300 | 0; this.parts.push(p); }
      ctx.clearRect(0, 0, ov.width, ov.height);
    }
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, 0, ov.width, ov.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1, dpr);
    ctx.beginPath();
    var adv = nsteps * 1.0;
    for (var j = 0; j < this.parts.length; j++) {
      var q = this.parts[j];
      if (q.x < 0) { spawn(q, false); continue; }
      var i = (q.y | 0) * NX + (q.x | 0);
      var nx = q.x + s.ux[i] * adv, ny = q.y + s.uy[i] * adv;
      q.age++;
      if (nx < 0 || ny < 0 || nx >= NX || ny >= NY || s.solid[(ny | 0) * NX + (nx | 0)] || q.age > 400) { spawn(q, q.age > 400); continue; }
      ctx.moveTo(q.x * sx, q.y * sy); ctx.lineTo(nx * sx, ny * sy);
      q.x = nx; q.y = ny;
    }
    ctx.stroke();
    void self;
  };

  App.prototype.frame = function () {
    var self = this;
    this.raf = null;
    if (!this.host.isConnected) return;
    var t0 = performance.now(), n = 0;
    if (this.playing) {
      for (n = 0; n < this.spf; n++) this.sim.step();
      var dt = performance.now() - t0;
      /* ปรับจำนวนก้าวต่อเฟรมให้ใช้เวลา ~10 มิลลิวินาที */
      if (dt > 14 && this.spf > 2) this.spf--; else if (dt < 8 && this.spf < 30) this.spf++;
      if (this.sim.bad()) { this.sim.reset(); this.parts = null; }
    }
    this.draw();
    if (this.particles && this.playing) this.drawParticles(n);
    this.raf = requestAnimationFrame(function () { self.frame(); });
  };
  App.prototype.start = function () { var self = this; if (!this.raf) this.raf = requestAnimationFrame(function () { self.frame(); }); };
  App.prototype.stop = function () { if (this.raf) cancelAnimationFrame(this.raf); this.raf = null; };
  App.prototype.setPlaying = function (on) { this.playing = on; this.ui.bPlay.textContent = on ? '⏸ หยุด' : '▶ เล่น'; };

  /* ===================================================================== */
  var app = null;
  /* เรียกทุกครั้งที่หน้าวาดใหม่ — ถ้าแผงเปิดอยู่ให้เริ่ม/เดินต่อ ถ้าปิดให้หยุด (ไม่กินเครื่อง) */
  function render(host, visible) {
    if (!host) return;
    if (!visible) { if (app) app.stop(); return; }
    if (!app) app = new App(host);
    app.start();
  }

  return { render: render, Sim: Sim, NX: NX, NY: NY, U0: U0, PRESETS: PRESETS, DIRS: DIRS };
})();
