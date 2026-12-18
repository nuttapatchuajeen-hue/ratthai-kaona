/* ============================================================================
   wind-city-3d.js — อุโมงค์ลมเสมือน 3 มิติ: ลมข้ามหลังคา ม้วนลงจากตึกสูง

   ใช้ที่ stats/explore.html — แผง "ลมไหลผ่านเมือง — จำลอง CFD" (สลับเป็นโหมด 3 มิติ)
   ภาพแบบเดียวกับงาน CFD ของสถาปนิก: ตึกเป็นกล่อง 3 มิติ + เส้นกระแสลมไล่สีตามความเร็ว

   ── ฟิสิกส์ ──────────────────────────────────────────────────────────────
   Lattice Boltzmann แบบ D3Q19 + BGK + Smagorinsky คำนวณบนการ์ดจอ (WebGL2 fragment shader)
   ถ้าเครื่องไม่รองรับจะถอยไปใช้ CPU ใน Web Worker (สมการชุดเดียวกัน)
     • กริด 96×64×32 ช่อง · ช่องละ 6 ม. → พื้นที่ 576 × 384 ม. สูง 192 ม.
     • ผนังตึก: bounce-back (ลมไม่ทะลุ) · พื้นดิน: free-slip (กริดหยาบเกินจะจับแรงเสียดทานพื้น
       จึงใช้โปรไฟล์ลมขาเข้าแทนผลของพื้น)
     • ลมเข้าด้านเหนือลม: โปรไฟล์ลมตามความสูงแบบกฎยกกำลัง u(z) ∝ z^0.22
       (ค่า α ≈ 0.22 สำหรับพื้นที่ชานเมือง — ลมที่พื้นอ่อนกว่าลมข้างบน)
     • เพดานโดเมน: บังคับเป็นลมอิสระตามโปรไฟล์ · ด้านใต้ลม: ปล่อยออก
   สิ่งที่ 3 มิติเห็นแต่ 2 มิติไม่เห็น: ลมข้ามหลังคา, downwash (ตึกสูงดึงลมแรงข้างบน
   ม้วนลงมาที่พื้นหน้าตึก), กระแสวนรูปเกือกม้ารอบฐานตึก และลมอับหลังตึกที่ยาวตามความสูง

   ── ข้อจำกัด ─────────────────────────────────────────────────────────────
   กริดหยาบ (6 ม.) และเลขเรย์โนลด์ต่ำกว่าของจริงมาก — ใช้ดูรูปแบบการไหล
   ไม่ใช่ตัวเลขออกแบบ · ต้องโหลด three.js (r97) + OrbitControls ก่อน
   ========================================================================== */
window.WindCity3D = (function () {
  'use strict';

  var NX = 96, NY = 64, NZ = 32, DX = 6;
  var U0 = 0.1;                     // ความเร็วลมที่ความสูงอ้างอิง (หน่วยกริด)
  var ZREF = NZ * 0.75;             // ความสูงอ้างอิงของโปรไฟล์ (ช่อง)
  var ALPHA = 0.22;
  var Z10 = 10 / DX - 0.5;          // ตำแหน่งความสูง 10 ม. (ช่อง) — ใช้เป็นฐานความเร็ว "ลมที่ 10 ม."

  function prof(z) { var h = Math.max(z + 0.5, 0.5); return U0 * Math.pow(h / ZREF, ALPHA); }
  var U10 = prof(Z10);

  var DIRS = [
    { id: 'W',  th: 'ลมตะวันตก',                          dx:  1, dy:  0 },
    { id: 'SW', th: 'ลมตะวันตกเฉียงใต้ (มรสุมฤดูฝน)',    dx:  1, dy: -1 },
    { id: 'S',  th: 'ลมใต้ (ลมทะเลหน้าร้อน กทม.)',       dx:  0, dy: -1 },
    { id: 'NE', th: 'ลมตะวันออกเฉียงเหนือ (มรสุมฤดูหนาว)', dx: -1, dy:  1 },
    { id: 'E',  th: 'ลมตะวันออก',                          dx: -1, dy:  0 }
  ];

  /* ผังตัวอย่าง: [x, y, กว้าง, ยาว, สูง] หน่วยเมตร · main = ตึกที่แถบเลื่อนปรับความสูงได้ */
  function blockCity() {
    var r = [];
    for (var by = 0; by < 4; by++) for (var bx = 0; bx < 6; bx++) {
      if (bx === 2 && by === 1) continue;
      var h = [18, 24, 12, 30, 15, 21][(bx * 3 + by * 5) % 6];
      r.push({ x: 120 + bx * 60, y: 70 + by * 64, w: (bx + by) % 2 ? 36 : 30, d: (bx * by) % 2 ? 36 : 30, h: h });
    }
    r.push({ x: 237, y: 133, w: 42, d: 42, h: 120, main: true });
    return r;
  }
  var PRESETS = [
    { id: 'city',   th: 'ย่านบล็อกตึกเตี้ย + ตึกสูงกลางเมือง', rects: blockCity() },
    { id: 'tower',  th: 'ตึกสูงเดี่ยวกลางที่โล่ง', rects: [{ x: 216, y: 168, w: 48, d: 48, h: 120, main: true }] },
    { id: 'podium', th: 'ตึกสูงหลังตึกเตี้ย (ลมม้วนลงพื้น — downwash)', rects: [
        { x: 150, y: 150, w: 30, d: 84, h: 18 }, { x: 222, y: 162, w: 48, d: 60, h: 132, main: true }] },
    { id: 'twin',   th: 'สองตึกสูงกับช่องแคบตรงกลาง', rects: [
        { x: 216, y: 108, w: 54, d: 66, h: 108, main: true }, { x: 216, y: 210, w: 54, d: 66, h: 108, main: true }] }
  ];

  var JET = [[0, [0, 0, 140]], [0.15, [0, 40, 255]], [0.35, [0, 210, 255]], [0.5, [60, 230, 120]],
             [0.65, [230, 240, 40]], [0.82, [255, 130, 0]], [1, [200, 0, 0]]];
  function jet(t) {
    if (!(t > 0)) return JET[0][1]; if (t >= 1) return JET[JET.length - 1][1];
    for (var k = 1; k < JET.length; k++) if (t <= JET[k][0]) {
      var a = JET[k - 1], b = JET[k], s = (t - a[0]) / (b[0] - a[0]);
      return [a[1][0] + (b[1][0] - a[1][0]) * s, a[1][1] + (b[1][1] - a[1][1]) * s, a[1][2] + (b[1][2] - a[1][2]) * s];
    }
  }

  /* ===================================================================
     เอนจิน LBM D3Q19 — โค้ดนี้ถูกแปลงเป็นสตริงไปรันใน Web Worker
     (ใช้ได้ทั้งใน Worker และเรียกตรงใน Node เพื่อทดสอบ)
     =================================================================== */
  function engineFactory() {
    var EX = [0, 1, -1, 0, 0, 0, 0, 1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0];
    var EY = [0, 0, 0, 1, -1, 0, 0, 1, -1, -1, 1, 0, 0, 0, 0, 1, -1, 1, -1];
    var EZ = [0, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 1, -1, -1, 1, 1, -1, -1, 1];
    var W = [1 / 3, 1 / 18, 1 / 18, 1 / 18, 1 / 18, 1 / 18, 1 / 18,
             1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
    var OPP = [0, 2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 18, 17];
    var MZ  = [0, 1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 13, 14, 11, 12, 17, 18, 15, 16];   // กลับทิศแกน z
    var TAU0 = 0.515, CS2 = 0.17 * 0.17;

    function Eng(nx, ny, nz, u0, zref, alpha) {
      this.nx = nx; this.ny = ny; this.nz = nz;
      var N = this.N = nx * ny * nz;
      this.f = new Float32Array(19 * N); this.g = new Float32Array(19 * N);
      this.ux = new Float32Array(N); this.uy = new Float32Array(N); this.uz = new Float32Array(N);
      this.solid = new Uint8Array(N);
      this.prof = new Float32Array(nz);
      for (var z = 0; z < nz; z++) this.prof[z] = u0 * Math.pow(Math.max(z + 0.5, 0.5) / zref, alpha);
      this.dx = 1; this.dy = 0; this.steps = 0;
      this.OFF = new Int32Array(19);
      for (var a = 0; a < 19; a++) this.OFF[a] = EX[a] + EY[a] * nx + EZ[a] * nx * ny;
      this.fl = new Float64Array(19);
    }
    Eng.prototype.setWind = function (dx, dy) { var L = Math.sqrt(dx * dx + dy * dy); this.dx = dx / L; this.dy = dy / L; };
    Eng.prototype.eq = function (arr, i, r, ux, uy, uz) {
      var usq = 1.5 * (ux * ux + uy * uy + uz * uz), N = this.N;
      for (var a = 0; a < 19; a++) {
        var eu = 3 * (EX[a] * ux + EY[a] * uy + EZ[a] * uz);
        arr[a * N + i] = W[a] * r * (1 + eu + 0.5 * eu * eu - usq);
      }
    };
    Eng.prototype.reset = function () {
      var nx = this.nx, ny = this.ny, nz = this.nz, N = this.N;
      for (var z = 0; z < nz; z++) for (var y = 0; y < ny; y++) for (var x = 0; x < nx; x++) {
        var i = x + y * nx + z * nx * ny, s = this.solid[i], u = s ? 0 : this.prof[z];
        this.eq(this.f, i, 1, u * this.dx, u * this.dy, 0);
        this.ux[i] = u * this.dx; this.uy[i] = u * this.dy; this.uz[i] = 0;
      }
      void N;
      this.steps = 0;
    };
    Eng.prototype.step = function () {
      var nx = this.nx, ny = this.ny, nz = this.nz, N = this.N, nxy = nx * ny;
      var f = this.f, g = this.g, solid = this.solid, OFF = this.OFF, fl = this.fl;
      var uxA = this.ux, uyA = this.uy, uzA = this.uz;
      var C = 18 * 1.41421356 * CS2, T2 = TAU0 * TAU0;
      var a, x, y, z, i;
      for (z = 0; z < nz; z++) for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) {
        i = x + y * nx + z * nxy;
        if (solid[i]) continue;
        var inner = x > 0 && y > 0 && z > 0 && x < nx - 1 && y < ny - 1 && z < nz - 1;
        var r = 0, mx = 0, my = 0, mz = 0;
        for (a = 0; a < 19; a++) {
          var v, si;
          if (inner) si = i - OFF[a];
          else {
            var sx = x - EX[a], sy = y - EY[a], sz = z - EZ[a];
            if (sz < 0) {
              /* พื้นดินแบบลื่น (free-slip): สะท้อนกระจกเฉพาะแกนดิ่ง — กริด 6 ม. หยาบเกินจะจับ
                 ชั้นเสียดทานที่พื้นได้ถูก (no-slip ทำให้ลมช่องล่างเหลือ 30%) จึงให้โปรไฟล์ขาเข้าแทนชั้นนี้ */
              if (sx < 0) sx = 0; else if (sx >= nx) sx = nx - 1;
              if (sy < 0) sy = 0; else if (sy >= ny) sy = ny - 1;
              si = sx + sy * nx;
              v = solid[si] ? f[OPP[a] * N + i] : f[MZ[a] * N + si];
              fl[a] = v; r += v; mx += EX[a] * v; my += EY[a] * v; mz += EZ[a] * v;
              continue;
            } else {
              if (sx < 0) sx = 0; else if (sx >= nx) sx = nx - 1;
              if (sy < 0) sy = 0; else if (sy >= ny) sy = ny - 1;
              if (sz >= nz) sz = nz - 1;
              si = sx + sy * nx + sz * nxy;
            }
          }
          if (si < 0 || solid[si]) v = f[OPP[a] * N + i];          // bounce-back
          else v = f[a * N + si];
          fl[a] = v; r += v; mx += EX[a] * v; my += EY[a] * v; mz += EZ[a] * v;
        }
        var ux = mx / r, uy = my / r, uz = mz / r, usq = 1.5 * (ux * ux + uy * uy + uz * uz);
        var pxx = 0, pyy = 0, pzz = 0, pxy = 0, pxz = 0, pyz = 0;
        for (a = 0; a < 19; a++) {
          var eu = 3 * (EX[a] * ux + EY[a] * uy + EZ[a] * uz);
          var fe = W[a] * r * (1 + eu + 0.5 * eu * eu - usq), ne = fl[a] - fe;
          var ex = EX[a], ey = EY[a], ez = EZ[a];
          pxx += ex * ex * ne; pyy += ey * ey * ne; pzz += ez * ez * ne;
          pxy += ex * ey * ne; pxz += ex * ez * ne; pyz += ey * ez * ne;
          g[a * N + i] = fe;                                        // เก็บ feq ไว้ก่อน
        }
        var Q = Math.sqrt(pxx * pxx + pyy * pyy + pzz * pzz + 2 * (pxy * pxy + pxz * pxz + pyz * pyz));
        var om = 2 / (TAU0 + Math.sqrt(T2 + C * Q / r));
        for (a = 0; a < 19; a++) { var k = a * N + i; g[k] = fl[a] + om * (g[k] - fl[a]); }
        uxA[i] = ux; uyA[i] = uy; uzA[i] = uz;
      }
      /* ขอบ: เหนือลมและเพดาน = โปรไฟล์ลมอิสระ · ใต้ลม = ปล่อยออก */
      var dxw = this.dx, dyw = this.dy, prof = this.prof, self = this;
      function edge(i, j, z, inflow) {
        if (solid[i]) return;
        if (inflow) { var u = prof[z]; self.eq(g, i, 1, u * dxw, u * dyw, 0); uxA[i] = u * dxw; uyA[i] = u * dyw; uzA[i] = 0; }
        else { for (var a = 0; a < 19; a++) g[a * N + i] = g[a * N + j]; uxA[i] = uxA[j]; uyA[i] = uyA[j]; uzA[i] = uzA[j]; }
      }
      for (z = 0; z < nz; z++) {
        for (y = 0; y < ny; y++) {
          var b = y * nx + z * nxy;
          edge(b, b + 1, z, dxw > 1e-6);
          edge(b + nx - 1, b + nx - 2, z, dxw < -1e-6);
        }
        for (x = 0; x < nx; x++) {
          var c = x + z * nxy;
          edge(c, c + nx, z, dyw > 1e-6);
          edge(c + (ny - 1) * nx, c + (ny - 2) * nx, z, dyw < -1e-6);
        }
      }
      for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) edge(x + y * nx + (nz - 1) * nxy, 0, nz - 1, true);
      this.f = g; this.g = f;
      this.steps++;
    };
    Eng.prototype.bad = function () { var i = (this.nx >> 1) + (this.ny >> 1) * this.nx + (this.nz >> 1) * this.nx * this.ny; return !isFinite(this.ux[i]); };
    return Eng;
  }

  /* ตัวเรียกใน Worker: รับคำสั่ง init/play/pause แล้วส่ง snapshot ความเร็วกลับเป็นระยะ */
  function workerMain() {
    var Eng = engineFactory(), e = null, playing = true, timer = null, lastPost = 0;
    function post() {
      self.postMessage({ type: 'snap', steps: e.steps, ux: e.ux.slice(), uy: e.uy.slice(), uz: e.uz.slice(),
                         ms: e._ms || 0 });
    }
    function loop() {
      timer = null;
      if (!e || !playing) return;
      var t0 = Date.now(), n = 0;
      while (Date.now() - t0 < 60) { e.step(); n++; }
      e._ms = (Date.now() - t0) / n;
      if (e.bad()) e.reset();
      if (Date.now() - lastPost > 350) { lastPost = Date.now(); post(); }
      timer = setTimeout(loop, 0);
    }
    self.onmessage = function (m) {
      var d = m.data;
      if (d.type === 'init') {
        e = new Eng(d.nx, d.ny, d.nz, d.u0, d.zref, d.alpha);
        e.solid.set(d.solid); e.setWind(d.dx, d.dy); e.reset(); post();
        if (!timer && playing) timer = setTimeout(loop, 0);
      } else if (d.type === 'play') {
        playing = d.on; if (playing && !timer) timer = setTimeout(loop, 0);
      }
    };
  }


  /* ===================================================================
     เอนจิน GPU (WebGL2) — สมการชุดเดียวกับ engineFactory ทุกบรรทัด แต่รันใน fragment shader
     ทำเร็วกว่า CPU หลายสิบเท่า ถ้าเครื่องไม่รองรับจะถอยไปใช้ Web Worker เอง

     เก็บข้อมูลเป็น "แผนที่ภาพ" (atlas) แบบ RGBA32F:
       • ชั้นความสูง z แต่ละชั้น (NX×NY) วางเป็นแผ่นเรียง 8 แผ่นต่อแถว × 4 แถว → 768×256
       • ค่ากระจาย 19 ทิศ อัดลง 4 ช่องสี × 5 กลุ่ม วางซ้อนแนวตั้ง → ภาพเต็ม 768×1280
     แต่ละพิกเซลคำนวณการชนของช่องตัวเองครบ 19 ทิศ แล้วเขียนออกเฉพาะ 4 ทิศของกลุ่มตน
     (คำนวณซ้ำ 5 รอบต่อช่อง แต่ไม่ต้องพึ่ง multiple render targets จึงใช้ได้ทุกเครื่องที่มี WebGL2)
     =================================================================== */
  var TXA = 8, WA = NX * TXA, HA = NY * Math.ceil(NZ / TXA), NG = 5;
  var GL_EX = [0, 1, -1, 0, 0, 0, 0, 1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0];
  var GL_EY = [0, 0, 0, 1, -1, 0, 0, 1, -1, -1, 1, 0, 0, 0, 0, 1, -1, 1, -1];
  var GL_EZ = [0, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 1, -1, -1, 1, 1, -1, -1, 1];
  var GL_W = [1 / 3, 1 / 18, 1 / 18, 1 / 18, 1 / 18, 1 / 18, 1 / 18,
              1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36, 1 / 36];

  function glsl() {
    function arr(t, a) { return t + '[19](' + a.map(function (v) { return t === 'float' ? v.toFixed(10) : String(v); }).join(',') + ')'; }
    var E = 'ivec3[19](' + GL_EX.map(function (x, a) { return 'ivec3(' + x + ',' + GL_EY[a] + ',' + GL_EZ[a] + ')'; }).join(',') + ')';
    var head = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n' +
      'const int NX=' + NX + ',NY=' + NY + ',NZ=' + NZ + ',TX=' + TXA + ',HA=' + HA + ';\n' +
      'const ivec3 E[19]=' + E + ';\n' +
      'const float WQ[19]=' + arr('float', GL_W) + ';\n' +
      'uniform sampler2D uF;\nuniform sampler2D uS;\nout vec4 o;\n' +
      'ivec2 cellPx(int x,int y,int z){return ivec2((z%TX)*NX+x,(z/TX)*NY+y);}\n' +
      'float fget(int a,ivec2 p){vec4 t=texelFetch(uF,p+ivec2(0,(a/4)*HA),0);return t[a%4];}\n';
    var step = head +
      'const int OPP[19]=' + arr('int', [0, 2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 18, 17]) + ';\n' +
      'const int MZ[19]=' + arr('int', [0, 1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 13, 14, 11, 12, 17, 18, 15, 16]) + ';\n' +
      'uniform vec2 uWind;uniform float uU0,uZref,uAlpha,uTau0,uC;\n' +
      'bool solidAt(ivec2 p){return texelFetch(uS,p,0).r>0.5;}\n' +
      'float feq(int a,float r,vec3 u){float eu=3.0*dot(vec3(E[a]),u);return WQ[a]*r*(1.0+eu+0.5*eu*eu-1.5*dot(u,u));}\n' +
      'void main(){\n' +
      ' ivec2 P=ivec2(gl_FragCoord.xy);int grp=P.y/HA,ly=P.y-grp*HA;\n' +
      ' int tx=P.x/NX,x=P.x-tx*NX,ty=ly/NY,y=ly-ty*NY,z=ty*TX+tx;\n' +
      ' if(solidAt(ivec2(P.x,ly))){o=texelFetch(uF,P,0);return;}\n' +
      ' bool inflow=z==NZ-1||(x==0&&uWind.x>1e-6)||(x==NX-1&&uWind.x<-1e-6)||(y==0&&uWind.y>1e-6)||(y==NY-1&&uWind.y<-1e-6);\n' +
      ' if(inflow){float pu=uU0*pow(max(float(z)+0.5,0.5)/uZref,uAlpha);vec3 u=vec3(uWind*pu,0.0);\n' +
      '   vec4 q;for(int k=0;k<4;k++){int a=grp*4+k;q[k]=a<19?feq(a,1.0,u):0.0;}o=q;return;}\n' +
      /* ขอบใต้ลม = ค่าเท่าช่องข้างใน → คำนวณช่องข้างในแทน (ผลเท่ากับคัดลอก) */
      ' if(x==0)x=1;else if(x==NX-1)x=NX-2;if(y==0)y=1;else if(y==NY-1)y=NY-2;\n' +
      ' ivec2 me=cellPx(x,y,z);\n' +
      ' float fl[19];float r=0.0;vec3 m=vec3(0.0);\n' +
      ' for(int a=0;a<19;a++){ivec3 e=E[a];int sx=clamp(x-e.x,0,NX-1),sy=clamp(y-e.y,0,NY-1),sz=z-e.z;float v;\n' +
      '  if(sz<0){ivec2 sp=cellPx(sx,sy,0);v=solidAt(sp)?fget(OPP[a],me):fget(MZ[a],sp);}\n' +
      '  else{ivec2 sp=cellPx(sx,sy,min(sz,NZ-1));v=solidAt(sp)?fget(OPP[a],me):fget(a,sp);}\n' +
      '  fl[a]=v;r+=v;m+=v*vec3(e);}\n' +
      ' vec3 u=m/r;float pxx=0.0,pyy=0.0,pzz=0.0,pxy=0.0,pxz=0.0,pyz=0.0;\n' +
      ' for(int a=0;a<19;a++){vec3 e=vec3(E[a]);float ne=fl[a]-feq(a,r,u);\n' +
      '  pxx+=e.x*e.x*ne;pyy+=e.y*e.y*ne;pzz+=e.z*e.z*ne;pxy+=e.x*e.y*ne;pxz+=e.x*e.z*ne;pyz+=e.y*e.z*ne;}\n' +
      ' float Q=sqrt(pxx*pxx+pyy*pyy+pzz*pzz+2.0*(pxy*pxy+pxz*pxz+pyz*pyz));\n' +
      ' float om=2.0/(uTau0+sqrt(uTau0*uTau0+uC*Q/r));\n' +
      ' vec4 q;for(int k=0;k<4;k++){int a=grp*4+k;q[k]=a<19?fl[a]+om*(feq(a,r,u)-fl[a]):0.0;}o=q;\n' +
      '}\n';
    var vel = head +
      'void main(){ivec2 P=ivec2(gl_FragCoord.xy);float r=0.0;vec3 m=vec3(0.0);\n' +
      ' if(texelFetch(uS,P,0).r>0.5){o=vec4(0.0,0.0,0.0,1.0);return;}\n' +
      ' for(int a=0;a<19;a++){float v=fget(a,P);r+=v;m+=v*vec3(E[a]);}\n' +
      ' o=vec4(m/r,r);}\n';
    var vs = '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}\n';
    return { vs: vs, step: step, vel: vel };
  }

  function GpuEngine() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 1;
    var gl = cv.getContext('webgl2', { antialias: false, depth: false, preserveDrawingBuffer: false });
    if (!gl) throw new Error('ไม่มี WebGL2');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('การ์ดจอเขียนพื้นผิวทศนิยมไม่ได้');
    if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < HA * NG) throw new Error('พื้นผิวใหญ่เกินการ์ดจอ');
    this.gl = gl;
    var src = glsl();
    function prog(fs) {
      function sh(t, c) { var s = gl.createShader(t); gl.shaderSource(s, c); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, src.vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }
    this.pStep = prog(src.step); this.pVel = prog(src.vel);
    function tex(w, h, ifmt, fmt, type) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); });
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
      return t;
    }
    function fbo(t) { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer ใช้ไม่ได้'); return f; }
    this.tF = [tex(WA, HA * NG, gl.RGBA32F, gl.RGBA, gl.FLOAT), tex(WA, HA * NG, gl.RGBA32F, gl.RGBA, gl.FLOAT)];
    this.fF = [fbo(this.tF[0]), fbo(this.tF[1])];
    this.tS = tex(WA, HA, gl.R8, gl.RED, gl.UNSIGNED_BYTE);
    this.tV = tex(WA, HA, gl.RGBA32F, gl.RGBA, gl.FLOAT); this.fV = fbo(this.tV);
    this.vao = gl.createVertexArray();
    this.cur = 0; this.steps = 0;
    this.velBuf = new Float32Array(WA * HA * 4);
    this.prof = new Float32Array(NZ);
    for (var z = 0; z < NZ; z++) this.prof[z] = U0 * Math.pow(Math.max(z + 0.5, 0.5) / ZREF, ALPHA);
  }
  function atlasIdx(x, y, z) { return ((z % TXA) * NX + x) + ((z / TXA | 0) * NY + y) * WA; }
  GpuEngine.prototype.init = function (solid, dx, dy) {
    var gl = this.gl, L = Math.sqrt(dx * dx + dy * dy);
    this.dx = dx / L; this.dy = dy / L; this.solid = solid;
    var S = new Uint8Array(WA * HA), F = new Float32Array(WA * HA * NG * 4);
    for (var z = 0; z < NZ; z++) for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var i = x + y * NX + z * NX * NY, p = atlasIdx(x, y, z), sd = solid[i];
      S[p] = sd ? 255 : 0;
      var u = sd ? 0 : this.prof[z], ux = u * this.dx, uy = u * this.dy, usq = 1.5 * (ux * ux + uy * uy);
      for (var a = 0; a < 19; a++) {
        var eu = 3 * (GL_EX[a] * ux + GL_EY[a] * uy);
        F[(p + (a >> 2) * HA * WA) * 4 + (a & 3)] = GL_W[a] * (1 + eu + 0.5 * eu * eu - usq);
      }
    }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.bindTexture(gl.TEXTURE_2D, this.tS); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WA, HA, gl.RED, gl.UNSIGNED_BYTE, S);
    gl.bindTexture(gl.TEXTURE_2D, this.tF[0]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WA, HA * NG, gl.RGBA, gl.FLOAT, F);
    this.cur = 0; this.steps = 0;
  };
  GpuEngine.prototype.step = function (n) {
    var gl = this.gl, p = this.pStep;
    gl.useProgram(p); gl.bindVertexArray(this.vao); gl.viewport(0, 0, WA, HA * NG);
    gl.uniform1i(gl.getUniformLocation(p, 'uF'), 0); gl.uniform1i(gl.getUniformLocation(p, 'uS'), 1);
    gl.uniform2f(gl.getUniformLocation(p, 'uWind'), this.dx, this.dy);
    gl.uniform1f(gl.getUniformLocation(p, 'uU0'), U0); gl.uniform1f(gl.getUniformLocation(p, 'uZref'), ZREF);
    gl.uniform1f(gl.getUniformLocation(p, 'uAlpha'), ALPHA); gl.uniform1f(gl.getUniformLocation(p, 'uTau0'), 0.515);
    gl.uniform1f(gl.getUniformLocation(p, 'uC'), 18 * 1.41421356 * 0.17 * 0.17);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tS);
    for (var k = 0; k < n; k++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fF[1 - this.cur]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tF[this.cur]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.cur = 1 - this.cur; this.steps++;
    }
  };
  /* วัดความเร็วจริง (บังคับรอการ์ดจอด้วย readPixels 1 จุด) — มิลลิวินาทีต่อก้าว */
  GpuEngine.prototype.bench = function (n) {
    var gl = this.gl, px = new Float32Array(4);
    this.step(1); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fF[this.cur]); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px);
    var t0 = performance.now();
    this.step(n); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fF[this.cur]); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px);
    return (performance.now() - t0) / n;
  };
  /* อ่านความเร็วกลับมาที่ CPU (สำหรับวาดเส้นลม/แผ่นสี) — คืนรูปแบบเดียวกับ snapshot ของ Worker */
  GpuEngine.prototype.read = function () {
    var gl = this.gl, p = this.pVel;
    gl.useProgram(p); gl.bindVertexArray(this.vao); gl.viewport(0, 0, WA, HA);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fV);
    gl.uniform1i(gl.getUniformLocation(p, 'uF'), 0); gl.uniform1i(gl.getUniformLocation(p, 'uS'), 1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tS);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tF[this.cur]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, WA, HA, gl.RGBA, gl.FLOAT, this.velBuf);
    var N = NX * NY * NZ, ux = new Float32Array(N), uy = new Float32Array(N), uz = new Float32Array(N), b = this.velBuf, bad = false;
    for (var z = 0; z < NZ; z++) for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var i = x + y * NX + z * NX * NY, q = atlasIdx(x, y, z) * 4;
      ux[i] = b[q]; uy[i] = b[q + 1]; uz[i] = b[q + 2];
    }
    var c = (NX >> 1) + (NY >> 1) * NX + (NZ >> 1) * NX * NY; if (!isFinite(ux[c])) bad = true;
    return { type: 'snap', steps: this.steps, ux: ux, uy: uy, uz: uz, bad: bad };
  };

  /* ===================================================================== */
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function App(host, loadThree) {
    this.host = host; this.loadThree = loadThree;
    this.preset = PRESETS[0]; this.dir = DIRS[0];
    this.uref = 5; this.towerH = 120; this.sliceZ = 0;
    this.showSlice = true; this.showLines = true; this.playing = true;
    this.snap = null; this.worker = null; this.three = null; this.raf = null;
    this.build();
  }

  App.prototype.build = function () {
    var self = this, h = this.host;
    var kp = el('div', 'kpis');
    kp.innerHTML =
      '<div class="kpi accent"><div class="k-top">ลมที่ความสูง 10 ม.</div><div class="k-num"><span data-k="uref">5</span><span class="u">ม./วิ</span></div><div class="k-sub" data-k="dir">—</div></div>' +
      '<div class="kpi accent"><div class="k-top">ลมแรงสุดที่ระดับคนเดิน</div><div class="k-num"><span data-k="umax">—</span><span class="u">ม./วิ</span></div><div class="k-sub" data-k="amp">—</div></div>' +
      '<div class="kpi"><div class="k-top">ลมพุ่งลงพื้นแรงสุด (downwash)</div><div class="k-num"><span data-k="down">—</span><span class="u">ม./วิ</span></div><div class="k-sub">ความเร็วลมแนวดิ่งขาลงใกล้ผนังตึก ช่วงความสูง 6–60 ม.</div></div>' +
      '<div class="kpi"><div class="k-top">พื้นที่ลมอับระดับคนเดิน</div><div class="k-num"><span data-k="calm">—</span><span class="u">%</span></div><div class="k-sub">ลมเหลือไม่ถึง 30% ของลมที่ 10 ม.</div></div>';
    h.appendChild(kp);
    var card = el('div', 'card full');
    card.innerHTML =
      '<div class="card-head"><h2><svg class="mdico"><use href="#i-wind"></use></svg> อุโมงค์ลม 3 มิติ — ลมข้ามหลังคาและม้วนลงจากตึกสูง</h2><span class="tag">ลากหมุน · หมุนล้อซูม</span></div>' +
      '<p class="sub">เส้นสีคือ<b>เส้นกระแสลม</b> ไล่สีตามความเร็ว (แดง = แรง) · แผ่นสีบนพื้นคือความเร็วลมที่<b>ระดับคนเดิน</b> (เลื่อนขึ้นไปดูชั้นสูงได้) · ' +
      'ลองปรับ<b>ความสูงตึกหลัก</b>แล้วดูลมแรงที่พื้นรอบฐานตึกเปลี่ยนไป — นี่คือสิ่งที่แบบ 2 มิติจับไม่ได้ · การไหลจะนิ่งภายในไม่กี่วินาทีบนการ์ดจอ (ถ้าใช้ CPU ราว 30–60 วินาที)</p>';
    var tb = el('div', 'tl-toolbar');
    var sPre = el('select'); PRESETS.forEach(function (p, k) { var o = el('option', null, 'ผัง: ' + p.th); o.value = k; sPre.appendChild(o); });
    var sDir = el('select'); DIRS.forEach(function (d, k) { var o = el('option', null, d.th); o.value = k; sDir.appendChild(o); });
    var lu = el('label', 'tsu-mag', 'ลม <b data-k="ulab">5</b> ม./วิ <input type="range" min="1" max="15" step="0.5" value="5">');
    var lh = el('label', 'tsu-mag', 'ตึกหลักสูง <b data-k="hlab">120</b> ม. <input type="range" min="30" max="162" step="6" value="120">');
    var ls = el('label', 'tsu-mag', 'แผ่นสีสูง <b data-k="zlab">3</b> ม. <input type="range" min="0" max="' + (NZ - 2) + '" step="1" value="0">');
    var bLines = el('button', 'tl-btn', '〰 เส้นลม: เปิด');
    var bSlice = el('button', 'tl-btn', '▦ แผ่นสี: เปิด');
    var bPlay = el('button', 'tl-btn', '⏸ หยุด');
    var eng = el('span', 'tl-year-lab'); eng.style.cssText = 'min-width:auto;color:var(--ink-soft);font-size:12px';
    [sPre, sDir, lu, lh, ls, bLines, bSlice, bPlay, eng].forEach(function (n) { tb.appendChild(n); });
    card.appendChild(tb);
    var box = el('div', 'wc3-view');
    var st = el('div', 'tsu-state', 'กำลังโหลดเอนจิน 3 มิติ…');
    box.appendChild(st);
    card.appendChild(box);
    var leg = el('div', 'tl-legend wc-legend'); card.appendChild(leg);
    card.appendChild(el('div', 'src',
      'Lattice Boltzmann แบบ D3Q19 บนกริด ' + NX + '×' + NY + '×' + NZ + ' ช่อง (ช่องละ ' + DX + ' ม.) คำนวณบนการ์ดจอด้วย WebGL2 (ถ้าเครื่องไม่รองรับจะใช้ CPU ใน Web Worker) · ' +
      'โปรไฟล์ลมตามความสูงแบบกฎยกกำลัง α = ' + ALPHA + ' · แสดงผลด้วย three.js · ' +
      '<b>กริดหยาบ 6 ม. ใช้ดูรูปแบบการไหล ไม่ใช่ตัวเลขออกแบบ</b> — งานจริงใช้กริดละเอียดระดับเมตรตามแนวทาง AIJ/COST 732'));
    h.appendChild(card);

    this.ui = { sPre: sPre, sDir: sDir, ru: lu.querySelector('input'), rh: lh.querySelector('input'), rs: ls.querySelector('input'),
                bLines: bLines, bSlice: bSlice, bPlay: bPlay, eng: eng, box: box, st: st, leg: leg, k: {} };
    [].forEach.call(h.querySelectorAll('[data-k]'), function (n) { self.ui.k[n.getAttribute('data-k')] = n; });

    sPre.onchange = function () { self.preset = PRESETS[+sPre.value]; self.restart(); };
    sDir.onchange = function () { self.dir = DIRS[+sDir.value]; self.restart(); };
    this.ui.ru.oninput = function () { self.uref = +this.value; self.ui.k.ulab.textContent = self.uref; self.ui.k.uref.textContent = self.uref; self.legend(); self.applySnap(); };
    this.ui.rh.oninput = function () { self.ui.k.hlab.textContent = this.value; };
    this.ui.rh.onchange = function () { self.towerH = +this.value; self.restart(); };
    this.ui.rs.oninput = function () { self.sliceZ = +this.value; self.ui.k.zlab.textContent = Math.round((self.sliceZ + 0.5) * DX); self.drawSlice(); };
    bLines.onclick = function () { self.showLines = !self.showLines; bLines.textContent = '〰 เส้นลม: ' + (self.showLines ? 'เปิด' : 'ปิด'); if (self.three) { self.three.lines.visible = self.showLines; self.three.pts.visible = self.showLines; } };
    bSlice.onclick = function () { self.showSlice = !self.showSlice; bSlice.textContent = '▦ แผ่นสี: ' + (self.showSlice ? 'เปิด' : 'ปิด'); if (self.three) self.three.slice.visible = self.showSlice; };
    bPlay.onclick = function () { self.playing = !self.playing; bPlay.textContent = self.playing ? '⏸ หยุด' : '▶ เล่น'; if (self.worker) self.worker.postMessage({ type: 'play', on: self.playing }); };
    this.ui.k.dir.textContent = this.dir.th;
    this.legend();
  };

  App.prototype.legend = function () {
    var g = [];
    for (var k = 0; k <= 10; k++) { var c = jet(k / 10); g.push('rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ') ' + k * 10 + '%'); }
    this.ui.leg.innerHTML = '<span>0</span><span class="wc-bar" style="background:linear-gradient(90deg,' + g.join(',') + ')"></span><span>' + (this.uref * 2).toFixed(1) +
      '</span><span style="color:var(--ink-soft)">ม./วิ (สีแดง = 2 เท่าของลมที่ความสูง 10 ม.)</span>';
  };

  /* แปลงผังเป็นช่องทึบในกริด 3 มิติ */
  App.prototype.solidMask = function () {
    var s = new Uint8Array(NX * NY * NZ), self = this;
    this.rects().forEach(function (b) {
      var x0 = Math.round(b.x / DX), x1 = Math.round((b.x + b.w) / DX), y0 = Math.round(b.y / DX), y1 = Math.round((b.y + b.d) / DX);
      var z1 = Math.min(NZ - 4, Math.round(b.h / DX));
      for (var z = 0; z < z1; z++) for (var y = Math.max(2, y0); y < Math.min(NY - 2, y1); y++) for (var x = Math.max(2, x0); x < Math.min(NX - 2, x1); x++)
        s[x + y * NX + z * NX * NY] = 1;
    });
    void self;
    return s;
  };
  App.prototype.rects = function () {
    var H = this.towerH;
    return this.preset.rects.map(function (b) { return { x: b.x, y: b.y, w: b.w, d: b.d, h: b.main ? H : b.h, main: !!b.main }; });
  };

  App.prototype.start = function () {
    var self = this;
    if (this.started) { this.resume(); return; }
    this.started = true;
    this.loadThree().then(function () { self.initThree(); self.restart(); self.resume(); })
      .catch(function (e) { self.ui.st.className = 'tsu-state err'; self.ui.st.textContent = 'เปิดโหมด 3 มิติไม่ได้: ' + (e && e.message ? e.message : e); });
  };

  App.prototype.restart = function () {
    if (!this.three) return;
    this.solid = this.solidMask();
    this.buildCity();
    this.snap = null;
    this.ui.k.dir.textContent = this.dir.th;
    if (this.gpu === undefined) {
      try {
        this.gpu = new GpuEngine();
        /* การ์ดจอซอฟต์แวร์/อ่อนมากอาจช้ากว่า CPU — ลองวัดก่อน ถ้าช้ากว่า 25 มิลลิวินาที/ก้าวให้ใช้ CPU */
        this.gpu.init(this.solid, this.dir.dx, this.dir.dy);
        var ms = this.gpu.bench(6);
        if (ms > 25 && !window.WC3_FORCE_GPU) { this.gpuErr = 'การ์ดจอช้ากว่า CPU (' + ms.toFixed(0) + ' มิลลิวินาที/ก้าว)'; this.gpu = null; }
      } catch (err) { this.gpu = null; this.gpuErr = err && err.message; }
    }
    if (this.gpu) {
      this.gpu.init(this.solid, this.dir.dx, this.dir.dy);
      this.spf = 8; this.lastRead = 0;
      this.ui.st.hidden = false; this.ui.st.className = 'tsu-state'; this.ui.st.textContent = 'กำลังคำนวณการไหลบนการ์ดจอ…';
      return;
    }
    if (!this.worker) {
      var src = '(' + workerMain.toString().replace('engineFactory()', '(' + engineFactory.toString() + ')()') + ')();';
      this.worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'application/javascript' })));
      var self = this;
      this.worker.onmessage = function (m) { if (m.data.type === 'snap') { self.snap = m.data; self.applySnap(); } };
    }
    this.worker.postMessage({ type: 'init', nx: NX, ny: NY, nz: NZ, u0: U0, zref: ZREF, alpha: ALPHA,
                              solid: this.solid, dx: this.dir.dx, dy: this.dir.dy });
    this.worker.postMessage({ type: 'play', on: this.playing });
    this.ui.st.hidden = false; this.ui.st.className = 'tsu-state'; this.ui.st.textContent = 'กำลังคำนวณการไหล…';
  };

  /* ---------- ฉาก three.js (r97) — พิกัดฉาก: x = ตะวันออก, y = ความสูง, z = ใต้ (หน่วยช่องกริด) ---------- */
  App.prototype.initThree = function () {
    var T = window.THREE, box = this.ui.box;
    var r = new T.WebGLRenderer({ antialias: true, alpha: false });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.setClearColor(0xe9eef3);
    box.appendChild(r.domElement);
    var scene = new T.Scene();
    scene.fog = new T.Fog(0xe9eef3, 220, 420);
    var cam = new T.PerspectiveCamera(40, 1.6, 1, 2000);
    cam.position.set(-6, 46, 96);
    var ctl = new T.OrbitControls(cam, r.domElement);
    ctl.target.set(NX / 2, 4, NY / 2); ctl.enableDamping = true; ctl.dampingFactor = 0.12;
    ctl.maxPolarAngle = Math.PI * 0.49; ctl.minDistance = 30; ctl.maxDistance = 400;
    ctl.update();
    scene.add(new T.HemisphereLight(0xffffff, 0x8899aa, 0.85));
    var sun = new T.DirectionalLight(0xffffff, 0.55); sun.position.set(-60, 120, 40); scene.add(sun);
    var ground = new T.Mesh(new T.PlaneBufferGeometry(NX, NY), new T.MeshLambertMaterial({ color: 0xcfd8df }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(NX / 2, -0.02, NY / 2); scene.add(ground);
    /* แผ่นสีความเร็วลม (texture จาก canvas) */
    var cv = document.createElement('canvas'); cv.width = NX; cv.height = NY;
    var tex = new T.CanvasTexture(cv); tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearFilter;
    var slice = new T.Mesh(new T.PlaneBufferGeometry(NX, NY), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: T.DoubleSide, depthWrite: false }));
    slice.rotation.x = -Math.PI / 2; slice.position.set(NX / 2, 0.05, NY / 2); scene.add(slice);
    var city = new T.Group(); scene.add(city);
    var MAXL = 220, MAXS = 260;
    var lg = new T.BufferGeometry();
    lg.addAttribute('position', new T.BufferAttribute(new Float32Array(MAXL * MAXS * 6), 3));
    lg.addAttribute('color', new T.BufferAttribute(new Float32Array(MAXL * MAXS * 6), 3));
    var lines = new T.LineSegments(lg, new T.LineBasicMaterial({ vertexColors: T.VertexColors, transparent: true, opacity: 0.85 }));
    lines.frustumCulled = false; scene.add(lines);
    var NP = 1800, pg = new T.BufferGeometry();
    pg.addAttribute('position', new T.BufferAttribute(new Float32Array(NP * 3), 3));
    pg.addAttribute('color', new T.BufferAttribute(new Float32Array(NP * 3), 3));
    var pts = new T.Points(pg, new T.PointsMaterial({ size: 1.1, vertexColors: T.VertexColors }));
    pts.frustumCulled = false; scene.add(pts);
    this.three = { T: T, r: r, scene: scene, cam: cam, ctl: ctl, slice: slice, cv: cv, ctx: cv.getContext('2d'), tex: tex, city: city,
                   lines: lines, MAXL: MAXL, MAXS: MAXS, pts: pts, NP: NP, parts: null };
    this.resize();
    var self = this;
    this._onResize = function () { self.resize(); };
    window.addEventListener('resize', this._onResize);
  };
  App.prototype.resize = function () {
    if (!this.three) return;
    var w = this.ui.box.clientWidth || 800, h = this.ui.box.clientHeight || 500;
    this.three.r.setSize(w, h); this.three.cam.aspect = w / h; this.three.cam.updateProjectionMatrix();
  };
  App.prototype.buildCity = function () {
    var t = this.three, T = t.T, g = t.city;
    while (g.children.length) { var c = g.children.pop(); c.geometry.dispose(); }
    var matLow = new T.MeshLambertMaterial({ color: 0xf4f6f8 });
    var matMain = new T.MeshLambertMaterial({ color: 0x2fbf71, transparent: true, opacity: 0.78 });
    var edgeMat = new T.LineBasicMaterial({ color: 0x6b7c88 });
    this.rects().forEach(function (b) {
      var w = b.w / DX, d = b.d / DX, h = Math.min(NZ - 4, Math.round(b.h / DX));
      var geo = new T.BoxBufferGeometry(w, h, d);
      var m = new T.Mesh(geo, b.main ? matMain : matLow);
      m.position.set(b.x / DX + w / 2, h / 2, b.y / DX + d / 2);
      g.add(m);
      var e = new T.LineSegments(new T.EdgesGeometry(geo), edgeMat); e.position.copy(m.position); g.add(e);
    });
  };

  /* ความเร็วแบบ trilinear ที่จุดใดก็ได้ (หน่วยช่อง) — ใช้ลากเส้นกระแสลมและอนุภาค */
  App.prototype.vel = function (px, py, pz, out) {
    var s = this.snap, x = px - 0.5, y = py - 0.5, z = pz - 0.5;
    if (x < 0) x = 0; if (y < 0) y = 0; if (z < 0) z = 0;
    if (x > NX - 1.001) x = NX - 1.001; if (y > NY - 1.001) y = NY - 1.001; if (z > NZ - 1.001) z = NZ - 1.001;
    var x0 = x | 0, y0 = y | 0, z0 = z | 0, fx = x - x0, fy = y - y0, fz = z - z0, nxy = NX * NY;
    var i = x0 + y0 * NX + z0 * nxy, vx = 0, vy = 0, vz = 0;
    for (var c = 0; c < 8; c++) {
      var ox = c & 1, oy = (c >> 1) & 1, oz = c >> 2, w = (ox ? fx : 1 - fx) * (oy ? fy : 1 - fy) * (oz ? fz : 1 - fz);
      var k = i + ox + oy * NX + oz * nxy;
      vx += s.ux[k] * w; vy += s.uy[k] * w; vz += s.uz[k] * w;
    }
    out[0] = vx; out[1] = vy; out[2] = vz;
  };
  App.prototype.isSolid = function (px, py, pz) {
    var x = px | 0, y = py | 0, z = pz | 0;
    if (x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ) return true;
    return this.solid[x + y * NX + z * NX * NY] === 1;
  };

  App.prototype.applySnap = function () {
    if (!this.snap || !this.three) return;
    this.ui.st.hidden = true;
    this.drawSlice(); this.traceLines(); this.kpis();
    var s = this.snap, tsec = s.steps * U10 * DX / this.uref;
    this.ui.eng.textContent = 'ก้าวที่ ' + s.steps.toLocaleString() + ' · เวลาจำลอง ' + (tsec / 60).toFixed(1) + ' นาที' +
      (this.gpu ? ' · การ์ดจอ (WebGL2) ~' + Math.round(s.sps || 0) + ' ก้าว/วิ' :
        ' · CPU' + (s.ms ? ' ' + s.ms.toFixed(0) + ' มิลลิวินาที/ก้าว' : '') + (this.gpuErr ? ' (ใช้การ์ดจอไม่ได้: ' + this.gpuErr + ')' : '')) + (s.steps < 900 ? ' · การไหลยังไม่นิ่ง' : '');
  };

  App.prototype.drawSlice = function () {
    if (!this.snap || !this.three) return;
    var t = this.three, s = this.snap, z = this.sliceZ, nxy = NX * NY;
    var img = t.ctx.createImageData(NX, NY), d = img.data;
    for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var i = x + y * NX + z * nxy, o = (x + y * NX) * 4;
      if (this.solid[i]) { d[o + 3] = 0; continue; }
      var u = Math.sqrt(s.ux[i] * s.ux[i] + s.uy[i] * s.uy[i] + s.uz[i] * s.uz[i]) / U10, c = jet(u / 2);
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 235;
    }
    t.ctx.putImageData(img, 0, 0); t.tex.needsUpdate = true;
    t.slice.position.y = z === 0 ? 0.05 : z + 0.5;
  };

  App.prototype.seeds = function () {
    /* วางจุดเริ่มเส้นกระแสลมบนผนังเหนือลม ไล่ความสูงหลายระดับ */
    var out = [], dx = this.dir.dx, dy = this.dir.dy, hs = [0.6, 1.5, 3, 5, 8, 12, 17, 22];
    var n = 26;
    for (var k = 0; k < n; k++) for (var j = 0; j < hs.length; j++) {
      var t = (k + 0.5 + (j % 2) * 0.5) / n, x, y;
      if (Math.abs(dx) >= Math.abs(dy) || (dx !== 0 && dy !== 0 && (k + j) % 2 === 0)) { x = dx > 0 ? 1 : NX - 1; y = t * NY; }
      else { y = dy > 0 ? 1 : NY - 1; x = t * NX; }
      out.push([x, y, hs[j]]);
    }
    return out;
  };

  App.prototype.traceLines = function () {
    var t = this.three; if (!t || !this.showLines) return;
    var pos = t.lines.geometry.attributes.position.array, col = t.lines.geometry.attributes.color.array;
    var seeds = this.seeds().slice(0, t.MAXL), v = [0, 0, 0], v2 = [0, 0, 0], n = 0, H = 0.9;
    for (var s = 0; s < seeds.length; s++) {
      var x = seeds[s][0], y = seeds[s][1], z = seeds[s][2];
      for (var k = 0; k < t.MAXS; k++) {
        this.vel(x, y, z, v);
        var sp = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); if (sp < 1e-5) break;
        var hx = x + v[0] / sp * H * 0.5, hy = y + v[1] / sp * H * 0.5, hz = z + v[2] / sp * H * 0.5;   // RK2 ก้าวยาวคงที่
        this.vel(hx, hy, hz, v2);
        var s2 = Math.sqrt(v2[0] * v2[0] + v2[1] * v2[1] + v2[2] * v2[2]) || sp;
        var nx = x + v2[0] / s2 * H, ny = y + v2[1] / s2 * H, nz = Math.max(0.3, z + v2[2] / s2 * H);
        if (nx < 0 || ny < 0 || nx >= NX || ny >= NY || nz >= NZ - 0.5 || this.isSolid(nx, ny, nz)) break;
        var c = jet(sp / U10 / 2), o = n * 6;
        pos[o] = x; pos[o + 1] = z; pos[o + 2] = y; pos[o + 3] = nx; pos[o + 4] = nz; pos[o + 5] = ny;
        col[o] = col[o + 3] = c[0] / 255; col[o + 1] = col[o + 4] = c[1] / 255; col[o + 2] = col[o + 5] = c[2] / 255;
        n++; x = nx; y = ny; z = nz;
      }
    }
    t.lines.geometry.setDrawRange(0, n * 2);
    t.lines.geometry.attributes.position.needsUpdate = true; t.lines.geometry.attributes.color.needsUpdate = true;
  };

  App.prototype.kpis = function () {
    var s = this.snap, nxy = NX * NY, umax = 0, calm = 0, open = 0, down = 0, i, x, y, z;
    for (y = 3; y < NY - 3; y++) for (x = 3; x < NX - 3; x++) {
      i = x + y * NX; if (this.solid[i]) continue;
      var u = Math.sqrt(s.ux[i] * s.ux[i] + s.uy[i] * s.uy[i] + s.uz[i] * s.uz[i]) / U10;
      open++; if (u > umax) umax = u; if (u < 0.3) calm++;
    }
    for (z = 1; z < Math.min(NZ, 10); z++) for (y = 3; y < NY - 3; y++) for (x = 3; x < NX - 3; x++) {
      i = x + y * NX + z * nxy; if (this.solid[i]) continue;
      if (-s.uz[i] > down) down = -s.uz[i];
    }
    var k = this.ui.k;
    k.umax.textContent = (umax * this.uref).toFixed(1);
    k.amp.textContent = 'แรงกว่าลมที่ 10 ม. ' + umax.toFixed(2) + ' เท่า';
    k.down.textContent = (down / U10 * this.uref).toFixed(1);
    k.calm.textContent = open ? (calm / open * 100).toFixed(1) : '0';
  };

  /* อนุภาคลอยตามลม — ให้ภาพเคลื่อนไหวระหว่างรอ snapshot ใหม่ */
  App.prototype.animParticles = function () {
    var t = this.three; if (!t || !this.snap || !this.showLines || !this.playing) return;
    var P = t.NP, pos = t.pts.geometry.attributes.position.array, col = t.pts.geometry.attributes.color.array, v = [0, 0, 0], self = this;
    var seeds = this._seeds || (this._seeds = this.seeds());
    if (!t.parts || t.partsDir !== this.dir) {
      t.parts = []; t.partsDir = this.dir; this._seeds = this.seeds(); seeds = this._seeds;
      for (var q = 0; q < P; q++) t.parts.push(respawn({}, true));
    }
    function respawn(p, any) {
      if (any) { p.x = Math.random() * NX; p.y = Math.random() * NY; p.z = Math.random() * 20 + 0.3; }
      else { var s = seeds[(Math.random() * seeds.length) | 0]; p.x = s[0]; p.y = s[1] + (Math.random() - 0.5); p.z = s[2] * (0.6 + Math.random() * 0.8); }
      if (self.isSolid(p.x, p.y, p.z)) { p.x = 1; p.z = 25; }
      p.age = 0; return p;
    }
    var spd = 6;
    for (var j = 0; j < P; j++) {
      var p = t.parts[j];
      this.vel(p.x, p.y, p.z, v);
      p.x += v[0] * spd; p.y += v[1] * spd; p.z = Math.max(0.3, p.z + v[2] * spd); p.age++;
      if (p.x < 0 || p.y < 0 || p.x >= NX || p.y >= NY || p.z >= NZ - 0.5 || p.age > 900 || this.isSolid(p.x, p.y, p.z)) respawn(p, false);
      var c = jet(Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) / U10 / 2);
      pos[j * 3] = p.x; pos[j * 3 + 1] = p.z; pos[j * 3 + 2] = p.y;
      col[j * 3] = Math.min(1, c[0] / 255 + 0.35); col[j * 3 + 1] = Math.min(1, c[1] / 255 + 0.35); col[j * 3 + 2] = Math.min(1, c[2] / 255 + 0.35);
    }
    t.pts.geometry.attributes.position.needsUpdate = true; t.pts.geometry.attributes.color.needsUpdate = true;
  };

  App.prototype.frame = function () {
    var self = this; this.raf = null;
    if (!this.three) return;
    if (this.gpu && this.playing) {
      var now = performance.now(), dtf = this._lastF ? now - this._lastF : 16; this._lastF = now;
      /* ปรับจำนวนก้าวต่อเฟรมตามความลื่นของเฟรม (การ์ดจอทำงานแบบอะซิงก์ จึงวัดจากช่วงห่างเฟรม) */
      if (dtf > 34 && this.spf > 2) this.spf = Math.max(2, this.spf - 2); else if (dtf < 22 && this.spf < 60) this.spf++;
      this.gpu.step(this.spf);
      if (now - this.lastRead > 300) {
        var sn = this.gpu.read(); this.lastRead = now;
        if (sn.bad) this.gpu.init(this.solid, this.dir.dx, this.dir.dy);
        else { sn.sps = this.spf * 1000 / Math.max(dtf, 1); this.snap = sn; this.applySnap(); }
      }
    }
    this.animParticles();
    this.three.ctl.update();
    this.three.r.render(this.three.scene, this.three.cam);
    this.raf = requestAnimationFrame(function () { self.frame(); });
  };
  App.prototype.resume = function () {
    var self = this;
    if (this.worker) this.worker.postMessage({ type: 'play', on: this.playing });
    this.resize();
    if (!this.raf && this.three) this.raf = requestAnimationFrame(function () { self.frame(); });
  };
  App.prototype.stop = function () {
    if (this.raf) cancelAnimationFrame(this.raf); this.raf = null;
    if (this.worker) this.worker.postMessage({ type: 'play', on: false });   // ปิดแผง = หยุดคำนวณ
  };

  var app = null;
  /* loadThree = ฟังก์ชันคืน Promise ที่โหลด THREE + OrbitControls (หน้า explore ใช้ loadThreeShared) */
  function render(host, visible, loadThree) {
    if (!host) return;
    if (!visible) { if (app) app.stop(); return; }
    if (!app) app = new App(host, loadThree);
    app.start();
  }

  return { render: render, Engine: engineFactory, GpuEngine: GpuEngine, NX: NX, NY: NY, NZ: NZ, U0: U0, ZREF: ZREF, ALPHA: ALPHA, DX: DX, PRESETS: PRESETS };
})();
