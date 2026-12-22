/* ═══════════════════════════════════════════════════════════════════════════
   anatomy-meshes.js — เครื่องยนต์สร้างแบบจำลองกายวิภาค 3 มิติ (Three.js)
   สร้างโครงสร้างอวัยวะครบ 15 ระบบ · 114 โครงสร้างคลิกแยกได้อิสระ ·
   รองรับทั้งเพศชาย/หญิง · แยกชั้น (Explode) · ตัดระนาบจริง (Clipping) ·
   โหมด X-Ray / Wireframe · แอนิเมชันหัวใจเต้น ปอดหายใจ และอนุภาคไหลเวียนเลือด
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';

window.AnatomyBuilder = (function () {
  const T = window.THREE;

  /* ── 1. Procedural Organic Textures (Canvas Bump & Grain) ────────────── */
  function makeTextures() {
    function gen(size, drawFn) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      drawFn(ctx, size);
      const tex = new T.CanvasTexture(c);
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      return tex;
    }

    // Striated muscle fibers
    const muscle = gen(256, (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 90; i++) {
        const x = (i / 90) * s;
        const v = 95 + Math.floor(Math.sin(i * 1.7) * 30 + (Math.random() - 0.5) * 40);
        ctx.strokeStyle = `rgb(${v},${v},${v})`;
        ctx.lineWidth = 1.5 + Math.random() * 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + (Math.random() - 0.5) * 6, s * 0.33, x + (Math.random() - 0.5) * 6, s * 0.66, x, s);
        ctx.stroke();
      }
    });
    muscle.repeat.set(2, 3);

    // Brain cortical gyri & sulci
    const brain = gen(256, (ctx, s) => {
      ctx.fillStyle = '#a0a0a0';
      ctx.fillRect(0, 0, s, s);
      ctx.lineCap = 'round';
      for (let i = 0; i < 42; i++) {
        const x0 = Math.random() * s, y0 = Math.random() * s;
        ctx.strokeStyle = 'rgba(30,30,30,0.55)';
        ctx.lineWidth = 5 + Math.random() * 4;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(
          x0 + (Math.random() - 0.5) * 90, y0 + (Math.random() - 0.5) * 90,
          x0 + (Math.random() - 0.5) * 90, y0 + (Math.random() - 0.5) * 90,
          x0 + (Math.random() - 0.5) * 110, y0 + (Math.random() - 0.5) * 110
        );
        ctx.stroke();
        ctx.strokeStyle = 'rgba(230,230,230,0.45)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    });
    brain.repeat.set(2, 2);

    // Bone porous micro-grain
    const bone = gen(128, (ctx, s) => {
      ctx.fillStyle = '#888';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 600; i++) {
        const v = 100 + Math.floor(Math.random() * 55);
        ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 2, 6 + Math.random() * 10);
      }
    });

    // Parenchyma organic lobules (lung, liver, kidney)
    const organ = gen(128, (ctx, s) => {
      ctx.fillStyle = '#828282';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 160; i++) {
        const x = Math.random() * s, y = Math.random() * s, r = 3 + Math.random() * 9;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(215,215,215,0.28)');
        g.addColorStop(1, 'rgba(55,55,55,0.18)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    organ.repeat.set(3, 3);

    return { muscle, brain, bone, organ };
  }

  /* ── 2. Sculpted Geometry Primitives ─────────────────────────────────── */
  function taperedTube(points, rStart, rEnd, tubularSegs = 28, radialSegs = 10, pulseAmp = 0) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(p[0], p[1], p[2])));
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= tubularSegs; i++) {
      const u = i / tubularSegs;
      const P = curve.getPointAt(u);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      let r = rStart + (rEnd - rStart) * u;
      if (pulseAmp) r *= 1 + pulseAmp * Math.sin(u * Math.PI * 16);

      for (let j = 0; j <= radialSegs; j++) {
        const v = (j / radialSegs) * Math.PI * 2;
        const cos = Math.cos(v), sin = Math.sin(v);
        const nx = cos * N.x + sin * B.x;
        const ny = cos * N.y + sin * B.y;
        const nz = cos * N.z + sin * B.z;
        positions.push(P.x + r * nx, P.y + r * ny, P.z + r * nz);
        normals.push(nx, ny, nz);
        uvs.push(u, j / radialSegs);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geom = new T.BufferGeometry();
    geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    geom.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
  }

  function sculptedBlob(rx, ry, rz, segW, segH, deformFn) {
    const geom = new T.SphereGeometry(1, segW || 24, segH || 18);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (deformFn) {
        const res = deformFn(x, y, z);
        x = res[0]; y = res[1]; z = res[2];
      }
      pos.setXYZ(i, x * rx, y * ry, z * rz);
    }
    geom.computeVertexNormals();
    return geom;
  }

  function longBone(p1, p2, rMid, rTop, rBot) {
    const a = new T.Vector3(p1[0], p1[1], p1[2]);
    const b = new T.Vector3(p2[0], p2[1], p2[2]);
    const dir = new T.Vector3().subVectors(b, a);
    const len = dir.length();
    const pts = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Flared epiphyses at both ends, slender diaphysis shaft in center
      let r;
      if (t < 0.16) {
        const k = t / 0.16;
        r = rBot * Math.sin(k * Math.PI * 0.52) + rMid * 0.15;
      } else if (t > 0.84) {
        const k = (1 - t) / 0.16;
        r = rTop * Math.sin(k * Math.PI * 0.52) + rMid * 0.15;
      } else {
        const k = (t - 0.16) / 0.68;
        const flare = Math.pow(Math.abs(k - 0.5) * 2, 2.2);
        r = rMid + flare * ((rTop + rBot) * 0.28 - rMid * 0.35);
      }
      pts.push(new T.Vector2(Math.max(0.001, r), t * len));
    }
    const geom = new T.LatheGeometry(pts, 14);
    const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
    geom.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(quat));
    geom.translate(a.x, a.y, a.z);
    return geom;
  }

  function fusiformMuscle(p1, p2, rx, rz, bend = [0, 0, 0]) {
    const a = new T.Vector3(p1[0], p1[1], p1[2]);
    const b = new T.Vector3(p2[0], p2[1], p2[2]);
    const mid = new T.Vector3().addVectors(a, b).multiplyScalar(0.5).add(new T.Vector3(bend[0], bend[1], bend[2]));
    const curve = new T.CatmullRomCurve3([a, mid, b]);
    const tSegs = 20, rSegs = 12;
    const frames = curve.computeFrenetFrames(tSegs, false);
    const pos = [], norm = [], uv = [], idx = [];
    for (let i = 0; i <= tSegs; i++) {
      const u = i / tSegs;
      const P = curve.getPointAt(u);
      const env = Math.sin(u * Math.PI);
      const bulge = Math.pow(env, 0.72);
      const N = frames.normals[i], B = frames.binormals[i];
      for (let j = 0; j <= rSegs; j++) {
        const th = (j / rSegs) * Math.PI * 2;
        const c = Math.cos(th), s = Math.sin(th);
        const lx = c * rx * (0.2 + 0.85 * bulge);
        const lz = s * rz * (0.2 + 0.85 * bulge);
        const vx = P.x + lx * N.x + lz * B.x;
        const vy = P.y + lx * N.y + lz * B.y;
        const vz = P.z + lx * N.z + lz * B.z;
        pos.push(vx, vy, vz);
        const nl = Math.hypot(c / Math.max(0.001, rx), s / Math.max(0.001, rz)) || 1;
        const nx = (c / rx / nl) * N.x + (s / rz / nl) * B.x;
        const ny = (c / rx / nl) * N.y + (s / rz / nl) * B.y;
        const nz = (c / rx / nl) * N.z + (s / rz / nl) * B.z;
        norm.push(nx, ny, nz);
        uv.push(u, j / rSegs);
      }
    }
    const st = rSegs + 1;
    for (let i = 0; i < tSegs; i++) {
      for (let j = 0; j < rSegs; j++) {
        const A = i * st + j, B1 = (i + 1) * st + j, C = (i + 1) * st + j + 1, D = i * st + j + 1;
        idx.push(A, B1, D, B1, C, D);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function makeSkinEnvelope(isFemale) {
    // Sculpted full-body human silhouette shell (torso + neck + head + limbs)
    const group = new T.Group();
    const sW = isFemale ? 0.90 : 1.04;
    const hW = isFemale ? 1.10 : 0.95;
    const wW = isFemale ? 0.80 : 0.95;

    // Torso & Neck lofted from custom elliptical cross-sections (y = 0.86 to 1.56)
    const slices = [
      { y: 0.86, rx: 0.145 * hW, rz: 0.105, zOff: -0.005 },
      { y: 0.92, rx: 0.168 * hW, rz: 0.115, zOff: -0.004 },
      { y: 0.98, rx: 0.160 * hW, rz: 0.110, zOff: 0.002 },
      { y: 1.05, rx: 0.135 * wW, rz: 0.098, zOff: 0.005 },
      { y: 1.13, rx: 0.130 * wW, rz: 0.098, zOff: 0.004 },
      { y: 1.22, rx: 0.148 * sW, rz: 0.108, zOff: 0.003 },
      { y: 1.31, rx: 0.165 * sW, rz: isFemale ? 0.125 : 0.116, zOff: 0.006 },
      { y: 1.39, rx: 0.188 * sW, rz: 0.108, zOff: -0.002 },
      { y: 1.44, rx: 0.175 * sW, rz: 0.088, zOff: -0.008 },
      { y: 1.48, rx: 0.062,      rz: 0.058, zOff: -0.008 },
      { y: 1.56, rx: 0.056,      rz: 0.056, zOff: -0.004 }
    ];
    const segs = 32;
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i < slices.length; i++) {
      const sl = slices[i];
      for (let j = 0; j <= segs; j++) {
        const a = (j / segs) * Math.PI * 2;
        let x = Math.cos(a) * sl.rx;
        let z = Math.sin(a) * sl.rz + sl.zOff;
        // Subtle spinal furrow at back, pectoral/breast contour at front
        if (Math.sin(a) < -0.5) z += 0.012 * Math.pow(-Math.sin(a), 2);
        if (isFemale && sl.y > 1.25 && sl.y < 1.37 && Math.sin(a) > 0.35) {
          const bPeak = Math.exp(-Math.pow((Math.abs(x) - 0.075) / 0.055, 2));
          z += 0.022 * bPeak * Math.sin(a);
        }
        pos.push(x, sl.y, z);
        uvs.push(j / segs, i / (slices.length - 1));
      }
    }
    const st = segs + 1;
    for (let i = 0; i < slices.length - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const A = i * st + j, B = (i + 1) * st + j, C = (i + 1) * st + j + 1, D = i * st + j + 1;
        idx.push(A, D, B, B, D, C);
      }
    }
    const torsoG = new T.BufferGeometry();
    torsoG.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    torsoG.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    torsoG.setIndex(idx);
    torsoG.computeVertexNormals();
    group.add(new T.Mesh(torsoG));

    // Sculpted Head shell
    const headG = sculptedBlob(0.082, 0.106, 0.095, 24, 20, (x, y, z) => {
      let nx = x, ny = y, nz = z;
      if (y < 0) { // jaw taper
        nx *= 1 + y * 0.28;
        nz *= 1 + y * 0.12;
        if (z > 0.25) nz += 0.08 * (1 + y);
      }
      if (y > 0.1 && z > 0.5) nz *= 0.94; // face plane
      return [nx, ny, nz];
    });
    headG.translate(0, 1.645, 0.005);
    group.add(new T.Mesh(headG));

    // Sculpted Arms & Legs envelopes
    const shX = 0.195 * sW;
    [-1, 1].forEach(side => {
      // Upper arm + Forearm + Hand shell
      group.add(new T.Mesh(taperedTube([
        [side * (shX + 0.01), 1.40, -0.005],
        [side * (shX + 0.045), 1.24, -0.005],
        [side * (shX + 0.068), 1.09, 0.004],
        [side * (shX + 0.092), 0.93, 0.018],
        [side * (shX + 0.108), 0.82, 0.025]
      ], 0.048 * (isFemale ? 0.9 : 1.02), 0.026, 22, 12)));
      // Hand paddle
      const handG = sculptedBlob(0.032, 0.072, 0.016, 12, 10);
      handG.translate(side * (shX + 0.115), 0.77, 0.028);
      group.add(new T.Mesh(handG));

      // Thigh + Calf + Foot shell
      const hipX = side * 0.092 * hW;
      group.add(new T.Mesh(taperedTube([
        [hipX, 0.89, 0.00],
        [side * 0.092, 0.70, 0.006],
        [side * 0.082, 0.50, 0.002],
        [side * 0.080, 0.34, -0.012],
        [side * 0.078, 0.11, -0.005]
      ], 0.076 * (isFemale ? 1.02 : 0.98), 0.036, 26, 14)));
      // Foot shell
      const footG = sculptedBlob(0.040, 0.030, 0.105, 14, 12, (x, y, z) => [x, y < 0 ? y * 0.45 : y, z]);
      footG.translate(side * 0.080, 0.030, 0.048);
      group.add(new T.Mesh(footG));
    });
    return group;
  }

  /* ── 3. Main Builder: Builds ALL 114 Anatomical Structures ───────────── */
  function buildHumanBody(clippingPlanes) {
    const root = new T.Group();
    const textures = makeTextures();
    const registry = {}; // id -> entry
    const systemGroups = {};
    const animRefs = {
      heartGroup: [],
      lungsLeft: [],
      lungsRight: [],
      diaphragm: null,
      ribCage: null,
      flowParticles: null,
      flowTracks: [],
      skinMale: null,
      skinFemale: null,
      pelvisGroup: null,
      shoulderGroups: []
    };

    (window.ATLAS_SYSTEMS || []).forEach(sys => {
      const g = new T.Group();
      g.name = 'sys_' + sys.id;
      systemGroups[sys.id] = g;
      root.add(g);
    });

    function makeMat(hex, opts = {}) {
      const m = new T.MeshStandardMaterial({
        color: new T.Color(hex),
        roughness: opts.roughness !== undefined ? opts.roughness : 0.48,
        metalness: opts.metalness !== undefined ? opts.metalness : 0.04,
        transparent: !!opts.transparent,
        opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
        bumpMap: opts.bump || null,
        bumpScale: opts.bumpScale || 0.003,
        side: opts.doubleSide ? T.DoubleSide : T.FrontSide,
        depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : !opts.transparent,
        clippingPlanes: clippingPlanes || [],
        clipShadows: true
      });
      return m;
    }

    // Helper to register each anatomical structure (id -> group + explode vector)
    function register(id, explodeVec, buildFn) {
      const meta = window.ATLAS_STRUCT_MAP[id];
      if (!meta) return null;
      const g = new T.Group();
      g.name = id;
      const meshes = [];
      const add = (geom, mat, pos, rot, scale) => {
        const mesh = (geom instanceof T.Object3D) ? geom : new T.Mesh(geom, mat);
        if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
        if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
        if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
        mesh.traverse(obj => {
          if (obj.isMesh) {
            if (!obj.material && mat) obj.material = mat;
            else if (mat && geom instanceof T.Object3D) obj.material = mat;
            obj.userData.structId = id;
            obj.userData.system = meta.system;
            obj.castShadow = meta.system !== 'integumentary';
            obj.receiveShadow = true;
            meshes.push(obj);
          }
        });
        g.add(mesh);
        return mesh;
      };
      buildFn(add, g);

      const box = new T.Box3().setFromObject(g);
      const center = new T.Vector3();
      const size = new T.Vector3();
      box.getCenter(center);
      box.getSize(size);
      const radius = Math.max(0.06, size.length() * 0.5);

      const ev = explodeVec
        ? new T.Vector3(explodeVec[0], explodeVec[1], explodeVec[2])
        : new T.Vector3(center.x * 0.8, (center.y - 1.05) * 0.18, center.z * 1.4);

      systemGroups[meta.system].add(g);
      registry[id] = {
        id,
        meta,
        group: g,
        meshes,
        baseMats: meshes.map(m => m.material),
        baseOpacities: meshes.map(m => m.material.opacity),
        center,
        radius,
        explodeVec: ev,
        hidden: false,
        faded: false,
        sex: meta.sex || 'both'
      };
      return g;
    }

    // Shared material factories
    const matBone = () => makeMat('#E9E0CE', { roughness: 0.44, bump: textures.bone, bumpScale: 0.0025 });
    const matCart = () => makeMat('#C4D6DC', { roughness: 0.35 });
    const matMuscle = (hex = '#A83F3D') => makeMat(hex, { roughness: 0.52, bump: textures.muscle, bumpScale: 0.004 });
    const matArtery = (hex = '#CE2E34') => makeMat(hex, { roughness: 0.32, metalness: 0.06 });
    const matVein = (hex = '#2D6BA6') => makeMat(hex, { roughness: 0.36, metalness: 0.04 });
    const matNerve = (hex = '#DFA82A') => makeMat(hex, { roughness: 0.38, metalness: 0.05 });
    const matBrain = (hex = '#E0B5A8') => makeMat(hex, { roughness: 0.46, bump: textures.brain, bumpScale: 0.0045 });
    const matOrgan = (hex, r = 0.42) => makeMat(hex, { roughness: r, bump: textures.organ, bumpScale: 0.003 });
    const matLymph = (hex = '#4FA06E') => makeMat(hex, { roughness: 0.44, bump: textures.organ, bumpScale: 0.0025 });
    const matEndo = (hex = '#8B5CF6') => makeMat(hex, { roughness: 0.38, bump: textures.organ, bumpScale: 0.0025 });
    const matRepro = (hex = '#C9638E') => makeMat(hex, { roughness: 0.44, bump: textures.organ, bumpScale: 0.0025 });
    const matConn = (hex = '#C8D3D8', op = 0.88) => makeMat(hex, { roughness: 0.42, transparent: op < 1, opacity: op, doubleSide: op < 1 });

    /* ════════════════════════════════════════════════════════════════════
       1. SKELETAL SYSTEM (18)
       ════════════════════════════════════════════════════════════════════ */
    register('skull_cranium', [0, 0.16, 0.02], add => {
      const m = matBone();
      // Cranial vault
      add(sculptedBlob(0.074, 0.086, 0.088, 26, 20, (x, y, z) => {
        let nx = x, ny = y, nz = z;
        if (y < -0.25 && z > 0.2) { nx *= 0.84; nz *= 0.90; } // maxilla taper
        if (y > 0.05 && y < 0.38 && z > 0.55) { // orbital indentations
          const eyeD = Math.hypot(Math.abs(x) - 0.34, y - 0.18);
          if (eyeD < 0.24) nz -= (0.24 - eyeD) * 0.72;
        }
        if (y > -0.25 && y < 0.06 && Math.abs(x) < 0.12 && z > 0.65) nz -= 0.12; // nasal piriform aperture
        return [nx, ny, nz];
      }), m, [0, 1.662, -0.002]);
      // Zygomatic arches & upper dental arch
      add(new T.TorusGeometry(0.036, 0.008, 8, 18, Math.PI), m, [0, 1.592, 0.034], [Math.PI / 2, 0, Math.PI]);
      [-1, 1].forEach(s => {
        add(taperedTube([[s * 0.055, 1.622, 0.048], [s * 0.066, 1.620, 0.02], [s * 0.062, 1.626, -0.015]], 0.007, 0.006, 10, 8), m);
      });
    });

    register('mandible', [0, 0.09, 0.08], add => {
      const m = matBone();
      add(taperedTube([
        [-0.054, 1.618, 0.002], [-0.050, 1.572, 0.012], [-0.026, 1.558, 0.054],
        [0, 1.555, 0.064],
        [0.026, 1.558, 0.054], [0.050, 1.572, 0.012], [0.054, 1.618, 0.002]
      ], 0.011, 0.011, 22, 10), m);
    });

    // Helper for vertebral segments along physiological S-curve
    function spineZ(y) {
      // Cervical lordosis (1.47–1.56), Thoracic kyphosis (1.20–1.47), Lumbar lordosis (0.99–1.20)
      if (y > 1.47) return -0.028 + 0.008 * Math.sin(((y - 1.47) / 0.09) * Math.PI);
      if (y > 1.20) return -0.028 - 0.022 * Math.sin(((y - 1.20) / 0.27) * Math.PI);
      return -0.028 + 0.015 * Math.sin(((y - 0.99) / 0.21) * Math.PI);
    }

    function buildVertebrae(add, m, count, yTop, yBot, rBody) {
      for (let i = 0; i < count; i++) {
        const y = yTop - (i / Math.max(1, count - 1)) * (yTop - yBot);
        const z = spineZ(y);
        const r = rBody * (0.9 + 0.22 * (i / count));
        add(new T.CylinderGeometry(r, r * 1.04, (yTop - yBot) / count * 0.68, 12), m, [0, y, z]);
        // Spinous process pointing posteriorly
        add(new T.BoxGeometry(0.007, 0.011, 0.026), m, [0, y - 0.004, z - r - 0.012], [-0.35, 0, 0]);
        // Transverse processes
        add(new T.BoxGeometry(r * 2.9, 0.007, 0.008), m, [0, y, z - r * 0.55]);
      }
    }

    register('cervical_spine', [0, 0.08, -0.08], add => buildVertebrae(add, matBone(), 7, 1.565, 1.472, 0.015));
    register('thoracic_spine', [0, 0.02, -0.10], add => buildVertebrae(add, matBone(), 12, 1.456, 1.205, 0.019));
    register('lumbar_spine',   [0, -0.02, -0.10], add => buildVertebrae(add, matBone(), 5, 1.182, 1.008, 0.024));

    register('sacrum_coccyx', [0, -0.06, -0.11], add => {
      const m = matBone();
      add(sculptedBlob(0.052, 0.058, 0.024, 16, 12, (x, y, z) => [x * (0.55 + (y + 1) * 0.35), y, z + y * y * 0.18]), m, [0, 0.942, -0.044], [0.22, 0, 0]);
      add(new T.ConeGeometry(0.014, 0.032, 8), m, [0, 0.878, -0.048], [Math.PI - 0.35, 0, 0]);
    });

    register('sternum', [0, 0.04, 0.24], add => {
      const m = matBone();
      add(new T.BoxGeometry(0.044, 0.042, 0.012), m, [0, 1.425, 0.085], [-0.12, 0, 0]); // Manubrium
      add(new T.BoxGeometry(0.030, 0.095, 0.011), m, [0, 1.352, 0.094], [-0.04, 0, 0]); // Body
      add(new T.ConeGeometry(0.010, 0.028, 6), m, [0, 1.290, 0.092], [Math.PI, 0, 0]);   // Xiphoid
    });

    animRefs.ribCage = register('rib_cage', [0, 0.03, 0.16], add => {
      const mb = matBone();
      const mc = matCart();
      for (let i = 0; i < 12; i++) {
        const yBack = 1.452 - i * 0.022;
        const yFront = yBack - 0.025 - i * 0.002;
        const zBack = spineZ(yBack) - 0.008;
        const width = 0.095 + Math.sin(((i + 1.3) / 11.5) * Math.PI) * 0.058;
        const depth = 0.088 + Math.sin(((i + 1) / 11) * Math.PI) * 0.022;
        [-1, 1].forEach(s => {
          if (i < 10) {
            // Bony rib shaft
            const ptsBone = [
              [s * 0.018, yBack, zBack],
              [s * width * 0.62, yBack - 0.005, zBack - 0.016],
              [s * width, (yBack + yFront) * 0.5, 0.008],
              [s * width * 0.72, yFront + 0.004, depth * 0.78]
            ];
            add(taperedTube(ptsBone, 0.0052, 0.0046, 16, 7), mb);
            // Costal cartilage joining sternum / costal arch
            const targetY = i < 7 ? yFront + 0.006 : 1.298;
            const targetX = i < 7 ? s * 0.018 : s * (0.024 + (i - 7) * 0.025);
            add(taperedTube([
              ptsBone[3],
              [s * width * 0.42, (yFront + targetY) * 0.5, depth * 0.94],
              [targetX, targetY, 0.090]
            ], 0.0045, 0.0042, 8, 6), mc);
          } else {
            // Floating ribs 11 & 12
            add(taperedTube([
              [s * 0.018, yBack, zBack],
              [s * width * 0.65, yBack - 0.008, zBack - 0.012],
              [s * width * 0.82, yFront, -0.002]
            ], 0.0048, 0.0036, 12, 6), mb);
          }
        });
      }
    });

    register('clavicle', [0, 0.09, 0.12], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        add(taperedTube([
          [s * 0.022, 1.442, 0.082],
          [s * 0.078, 1.448, 0.072],
          [s * 0.145, 1.444, 0.028],
          [s * 0.195, 1.438, -0.005]
        ], 0.0085, 0.0075, 14, 8), m);
      });
    });

    register('scapula', [0, 0.06, -0.14], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        const g = sculptedBlob(0.056, 0.078, 0.010, 14, 12, (x, y, z) => [x * (0.45 + (y + 1) * 0.42), y, z]);
        add(g, m, [s * 0.122, 1.365, -0.078], [0.08, s * 0.28, s * -0.12]);
        // Spine of scapula + Acromion
        add(taperedTube([[s * 0.085, 1.395, -0.084], [s * 0.155, 1.418, -0.068], [s * 0.198, 1.432, -0.014]], 0.008, 0.010, 10, 7), m);
      });
    });

    register('humerus', [0.18, 0.02, 0], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        add(longBone([s * 0.212, 1.412, -0.008], [s * 0.258, 1.115, 0.002], 0.014, 0.024, 0.021), m);
      });
    });

    register('radius_ulna', [0.22, -0.02, 0.02], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        // Radius (lateral) & Ulna (medial)
        add(longBone([s * 0.268, 1.108, 0.004], [s * 0.305, 0.865, 0.022], 0.0095, 0.013, 0.015), m);
        add(longBone([s * 0.248, 1.116, -0.002], [s * 0.284, 0.865, 0.016], 0.009, 0.015, 0.011), m);
      });
    });

    register('hand_bones', [0.26, -0.05, 0.04], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        // Carpals cluster
        add(new T.BoxGeometry(0.036, 0.018, 0.012), m, [s * 0.296, 0.852, 0.020], [0, 0, s * -0.14]);
        // 5 Metacarpals + Phalanges
        for (let f = 0; f < 5; f++) {
          const offset = (f - 2) * 0.0095;
          const len = f === 0 ? 0.052 : (f === 2 ? 0.088 : 0.076);
          const x0 = s * (0.296 + offset * s);
          const x1 = s * (0.306 + offset * s * 1.15 + (f === 0 ? 0.014 : 0));
          add(taperedTube([[x0, 0.844, 0.020], [x1, 0.844 - len, 0.028]], 0.0044, 0.0028, 6, 6), m);
        }
      });
    });

    animRefs.pelvisGroup = register('pelvic_girdle', [0, -0.06, 0.06], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        // Iliac wing (sculpted dish)
        add(sculptedBlob(0.064, 0.066, 0.026, 18, 14, (x, y, z) => [x, y, z - x * x * 0.35]), m, [s * 0.095, 0.968, -0.008], [0.12, s * -0.45, s * -0.22]);
        // Ischial ring + pubic ramus meeting at pubic symphysis
        add(taperedTube([
          [s * 0.105, 0.918, -0.002],
          [s * 0.072, 0.858, -0.018],
          [s * 0.036, 0.868, 0.044],
          [s * 0.006, 0.896, 0.068],
          [s * 0.075, 0.916, 0.034],
          [s * 0.105, 0.918, -0.002]
        ], 0.012, 0.011, 20, 8), m);
      });
      // Pubic symphysis cartilage disc
      add(new T.BoxGeometry(0.012, 0.030, 0.014), matCart(), [0, 0.896, 0.068]);
    });

    register('femur', [0.14, -0.08, 0], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        // Femoral head + neck + shaft
        add(new T.SphereGeometry(0.022, 14, 12), m, [s * 0.096, 0.905, 0.002]);
        add(taperedTube([[s * 0.096, 0.905, 0.002], [s * 0.125, 0.885, 0.002]], 0.013, 0.016, 8, 8), m);
        add(longBone([s * 0.125, 0.892, 0.002], [s * 0.082, 0.505, 0.002], 0.018, 0.024, 0.030), m);
      });
    });

    register('patella', [0.06, -0.08, 0.14], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.020, 0.022, 0.011, 12, 10), m, [s * 0.082, 0.502, 0.038]);
      });
    });

    register('tibia_fibula', [0.14, -0.14, 0], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        // Tibia (medial, stout)
        add(longBone([s * 0.078, 0.486, 0.002], [s * 0.075, 0.092, -0.004], 0.016, 0.029, 0.022), m);
        // Fibula (lateral, slender)
        add(longBone([s * 0.102, 0.468, -0.010], [s * 0.094, 0.085, -0.010], 0.007, 0.011, 0.011), m);
      });
    });

    register('foot_bones', [0.14, -0.20, 0.08], add => {
      const m = matBone();
      [-1, 1].forEach(s => {
        // Calcaneus & Talus
        add(sculptedBlob(0.022, 0.024, 0.042, 12, 10), m, [s * 0.082, 0.042, -0.014]);
        // 5 Metatarsals + toes arching anteriorly
        for (let t = 0; t < 5; t++) {
          const ox = (t - 2) * 0.011;
          add(taperedTube([
            [s * 0.082 + ox * s * 0.6, 0.048, 0.015],
            [s * 0.082 + ox * s, 0.022, 0.095 + (t === 0 ? 0.018 : -t * 0.005)]
          ], 0.0065, 0.004, 8, 6), m);
        }
      });
    });

    /* ════════════════════════════════════════════════════════════════════
       2. MUSCULAR SYSTEM (17)
       ════════════════════════════════════════════════════════════════════ */
    register('masseter_temporalis', [0.06, 0.12, 0.05], add => {
      const m = matMuscle('#B84B49');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.062, 1.622, 0.028], [s * 0.052, 1.572, 0.018], 0.012, 0.018), m);
        add(sculptedBlob(0.012, 0.036, 0.038, 12, 10), m, [s * 0.072, 1.662, 0.010]);
      });
    });

    register('scm_neck', [0.04, 0.09, 0.10], add => {
      const m = matMuscle('#B64442');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.018, 1.440, 0.082], [s * 0.056, 1.592, -0.018], 0.013, 0.011, [s * 0.012, 0, 0.008]), m);
      });
    });

    register('trapezius', [0, 0.08, -0.18], add => {
      const m = matMuscle('#A53A39');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.016, 1.580, -0.055], [s * 0.178, 1.438, -0.028], 0.024, 0.015, [s * 0.01, 0.01, -0.018]), m);
        add(fusiformMuscle([s * 0.014, 1.280, -0.082], [s * 0.165, 1.425, -0.045], 0.028, 0.014, [s * 0.01, 0, -0.015]), m);
      });
    });

    register('deltoid', [0.22, 0.07, 0.02], add => {
      const m = matMuscle('#B84340');
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.042, 0.068, 0.044, 16, 14, (x, y, z) => [x * (0.65 + (y + 1) * 0.35), y, z * (0.7 + (y + 1) * 0.3)]), m, [s * 0.215, 1.385, -0.005], [0, 0, s * 0.15]);
      });
    });

    register('rotator_cuff', [0.16, 0.06, -0.08], add => {
      const m = matMuscle('#9C3B3E');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.095, 1.425, -0.072], [s * 0.198, 1.418, -0.012], 0.014, 0.012), m); // Supraspinatus
        add(fusiformMuscle([s * 0.102, 1.365, -0.080], [s * 0.200, 1.402, -0.020], 0.022, 0.014), m); // Infraspinatus
        add(fusiformMuscle([s * 0.105, 1.365, -0.055], [s * 0.196, 1.400, 0.005], 0.020, 0.012), m);  // Subscapularis
      });
    });

    register('pectoralis_major', [0, 0.05, 0.24], add => {
      const m = matMuscle('#BA4341');
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.084, 0.068, 0.026, 18, 14, (x, y, z) => [x, y * (1 - Math.abs(x) * 0.22), z + Math.cos(x * 1.4) * 0.18]), m, [s * 0.088, 1.358, 0.092], [0.06, s * -0.22, s * 0.08]);
      });
    });

    register('latissimus_dorsi', [0.04, 0.0, -0.20], add => {
      const m = matMuscle('#9A3636');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.032, 1.050, -0.078], [s * 0.185, 1.355, -0.025], 0.046, 0.015, [s * 0.025, 0, -0.022]), m);
      });
    });

    animRefs.diaphragm = register('diaphragm', [0, -0.02, 0.08], add => {
      const m = matMuscle('#C25A55');
      // Sculpted double-dome thoracic diaphragm (right dome slightly higher for liver!)
      const g = new T.SphereGeometry(0.132, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        z *= 0.74;
        y *= 0.36;
        // Central tendon gentle dip + right dome higher than left
        const dome = Math.exp(-Math.pow((x + 0.055) / 0.06, 2)) * 0.012 + Math.exp(-Math.pow((x - 0.055) / 0.06, 2)) * 0.005;
        y += dome;
        pos.setXYZ(i, x, y, z);
      }
      g.computeVertexNormals();
      const dm = makeMat('#C25A55', { roughness: 0.48, bump: textures.muscle, bumpScale: 0.003, doubleSide: true });
      add(g, dm, [0, 1.196, 0.004]);
    });

    register('rectus_abdominis', [0, -0.02, 0.25], add => {
      const m = matMuscle('#B84644');
      [-1, 1].forEach(s => {
        // 4 segmented bellies ("six-pack" + lower)
        [1.24, 1.175, 1.11, 1.015].forEach((yy, idx) => {
          const h = idx === 3 ? 0.058 : 0.029;
          add(sculptedBlob(0.032, h, 0.014, 12, 10), m, [s * 0.036, yy, 0.095 - idx * 0.004]);
        });
      });
    });

    register('external_oblique', [0.16, -0.02, 0.14], add => {
      const m = matMuscle('#A53E3D');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.136, 1.245, 0.035], [s * 0.115, 0.985, 0.055], 0.022, 0.048, [s * 0.012, 0, 0.012]), m);
      });
    });

    register('biceps_brachii', [0.24, 0.02, 0.08], add => {
      const m = matMuscle('#BE4543');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.214, 1.385, 0.014], [s * 0.258, 1.118, 0.022], 0.024, 0.022, [0, 0, 0.012]), m);
      });
    });

    register('triceps_brachii', [0.24, 0.02, -0.08], add => {
      const m = matMuscle('#A43939');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.212, 1.385, -0.024], [s * 0.254, 1.115, -0.018], 0.025, 0.022, [0, 0, -0.014]), m);
      });
    });

    register('forearm_muscles', [0.28, -0.03, 0.02], add => {
      const m = matMuscle('#B24240');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.256, 1.105, 0.012], [s * 0.295, 0.885, 0.024], 0.022, 0.018, [s * 0.006, 0.02, 0.008]), m);
        add(fusiformMuscle([s * 0.264, 1.105, -0.008], [s * 0.298, 0.885, 0.012], 0.020, 0.016, [s * 0.006, 0.02, -0.008]), m);
      });
    });

    register('gluteus_maximus', [0.08, -0.06, -0.20], add => {
      const m = matMuscle('#AD3E3D');
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.068, 0.078, 0.048, 16, 14), m, [s * 0.072, 0.905, -0.064]);
      });
    });

    register('quadriceps', [0.16, -0.08, 0.14], add => {
      const m = matMuscle('#BD4643');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.098, 0.915, 0.036], [s * 0.082, 0.525, 0.036], 0.032, 0.028, [0, 0.02, 0.014]), m); // Rectus femoris
        add(fusiformMuscle([s * 0.128, 0.875, 0.012], [s * 0.098, 0.530, 0.022], 0.028, 0.030, [s * 0.012, 0, 0]), m); // Vastus lateralis
        add(fusiformMuscle([s * 0.075, 0.830, 0.016], [s * 0.066, 0.528, 0.026], 0.024, 0.024), m);                   // Vastus medialis
      });
    });

    register('hamstrings', [0.16, -0.08, -0.14], add => {
      const m = matMuscle('#9F3838');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.086, 0.865, -0.038], [s * 0.102, 0.495, -0.026], 0.026, 0.026, [s * 0.008, 0, -0.010]), m);
        add(fusiformMuscle([s * 0.078, 0.865, -0.036], [s * 0.065, 0.495, -0.024], 0.024, 0.024, [0, 0, -0.008]), m);
      });
    });

    register('gastrocnemius_soleus', [0.16, -0.14, -0.14], add => {
      const m = matMuscle('#B44240');
      [-1, 1].forEach(s => {
        add(fusiformMuscle([s * 0.072, 0.485, -0.026], [s * 0.080, 0.245, -0.036], 0.024, 0.022, [s * -0.006, 0.02, -0.018]), m);
        add(fusiformMuscle([s * 0.094, 0.485, -0.026], [s * 0.082, 0.245, -0.036], 0.022, 0.022, [s * 0.006, 0.02, -0.016]), m);
        add(fusiformMuscle([s * 0.082, 0.430, -0.024], [s * 0.082, 0.165, -0.034], 0.024, 0.020), m);
      });
    });

    /* ════════════════════════════════════════════════════════════════════
       3. HEART (6) — Anatomically tilted apex-left-anterior-inferior
       ════════════════════════════════════════════════════════════════════ */
    const heartCenter = [0.022, 1.318, 0.032];
    const regHeart = (id, ev, fn) => {
      const g = register(id, ev, fn);
      if (g) animRefs.heartGroup.push(g);
      return g;
    };

    regHeart('heart_left_ventricle', [0.08, 0.0, 0.16], add => {
      const m = matOrgan('#B82633', 0.34);
      // Thick-walled sculpted left ventricle forming cardiac apex pointing anterior-left-inferior
      const g = sculptedBlob(0.034, 0.048, 0.034, 22, 18, (x, y, z) => {
        const taper = y < 0 ? 1 + y * 0.42 : 1 - y * 0.12;
        return [x * taper + (y < 0 ? -y * 0.24 : 0), y, z * taper + (y < 0 ? -y * 0.15 : 0)];
      });
      add(g, m, [0.034, 1.304, 0.030], [0.18, 0.2, 0.38]);
    });

    regHeart('heart_right_ventricle', [-0.04, 0.0, 0.18], add => {
      const m = matOrgan('#C73542', 0.36);
      const g = sculptedBlob(0.031, 0.042, 0.028, 20, 16, (x, y, z) => {
        const taper = y < 0 ? 1 + y * 0.35 : 1;
        return [x * taper, y, z * taper];
      });
      add(g, m, [0.004, 1.308, 0.042], [0.12, -0.25, 0.25]);
    });

    regHeart('heart_right_atrium', [-0.08, 0.03, 0.14], add => {
      const m = matOrgan('#9F2838', 0.38);
      add(sculptedBlob(0.024, 0.026, 0.024, 16, 14), m, [-0.022, 1.338, 0.026]);
      // SA node tiny glowing golden marker on upper RA
      add(new T.SphereGeometry(0.0045, 10, 8), makeMat('#F59E0B', { roughness: 0.3 }), [-0.030, 1.358, 0.030]);
    });

    regHeart('heart_left_atrium', [0.05, 0.04, 0.06], add => {
      const m = matOrgan('#B02B3B', 0.36);
      add(sculptedBlob(0.025, 0.022, 0.022, 16, 14), m, [0.026, 1.346, 0.006]);
    });

    regHeart('heart_valves', [0.0, 0.02, 0.20], add => {
      const m = makeMat('#F0E6D8', { roughness: 0.32 });
      // 4 fibrous valve rings (Mitral, Tricuspid, Aortic, Pulmonary)
      add(new T.TorusGeometry(0.011, 0.0028, 8, 18), m, [0.024, 1.330, 0.022], [1.1, 0.3, 0]);  // Mitral
      add(new T.TorusGeometry(0.012, 0.0028, 8, 18), m, [-0.008, 1.324, 0.032], [1.1, -0.3, 0]); // Tricuspid
      add(new T.TorusGeometry(0.009, 0.0026, 8, 18), m, [0.010, 1.342, 0.028], [0.8, 0.1, 0]);   // Aortic
      add(new T.TorusGeometry(0.0095, 0.0026, 8, 18), m, [0.008, 1.350, 0.040], [0.7, -0.2, 0]); // Pulmonary
    });

    regHeart('coronary_arteries', [0.02, 0.01, 0.22], add => {
      const m = matArtery('#EE2B32');
      // LAD descending anterior interventricular sulcus
      add(taperedTube([[0.016, 1.344, 0.038], [0.024, 1.322, 0.055], [0.036, 1.292, 0.058], [0.048, 1.268, 0.050]], 0.0032, 0.0014, 16, 7), m);
      // LCx wrapping left
      add(taperedTube([[0.018, 1.342, 0.036], [0.046, 1.334, 0.032], [0.055, 1.318, 0.012]], 0.0028, 0.0014, 12, 7), m);
      // RCA wrapping right AV sulcus
      add(taperedTube([[0.006, 1.342, 0.042], [-0.018, 1.326, 0.050], [-0.024, 1.300, 0.038], [-0.008, 1.286, 0.018]], 0.0030, 0.0015, 14, 7), m);
    });

    /* ════════════════════════════════════════════════════════════════════
       4. ARTERIAL SYSTEM (10)
       ════════════════════════════════════════════════════════════════════ */
    const tracks = animRefs.flowTracks;
    function addVesselFlow(pts, kind) { tracks.push({ pts: pts.map(p => new T.Vector3(p[0], p[1], p[2])), kind }); }

    register('aortic_arch', [0, 0.05, 0.12], add => {
      const m = matArtery('#D62B32');
      const archPts = [
        [0.010, 1.345, 0.028], [0.002, 1.385, 0.028], [-0.004, 1.418, 0.018],
        [0.014, 1.428, 0.002], [0.022, 1.406, -0.018], [0.016, 1.365, -0.024]
      ];
      add(taperedTube(archPts, 0.0135, 0.0115, 24, 12), m);
      addVesselFlow(archPts, 'artery');
      // 3 arch branches: Brachiocephalic, Left common carotid, Left subclavian
      add(taperedTube([[-0.004, 1.418, 0.018], [-0.022, 1.455, 0.014]], 0.0068, 0.0060, 8, 8), m);
      add(taperedTube([[0.008, 1.426, 0.008], [0.018, 1.460, 0.008]], 0.0050, 0.0046, 8, 8), m);
      add(taperedTube([[0.018, 1.424, -0.004], [0.042, 1.456, -0.006]], 0.0056, 0.0050, 8, 8), m);
    });

    register('thoracic_abdominal_aorta', [0.02, -0.02, -0.04], add => {
      const m = matArtery('#CE2B32');
      const pts = [
        [0.016, 1.365, -0.024], [0.010, 1.270, -0.022], [0.006, 1.185, -0.016],
        [0.005, 1.095, -0.008], [0.004, 1.015, -0.004]
      ];
      add(taperedTube(pts, 0.0115, 0.0092, 24, 10), m);
      addVesselFlow(pts, 'artery');
    });

    register('pulmonary_artery', [0, 0.04, 0.14], add => {
      // Carries deoxygenated blood from RV to lungs (muted plum-blue-violet clinically distinguishable!)
      const m = makeMat('#66569C', { roughness: 0.36 });
      add(taperedTube([[0.008, 1.345, 0.042], [0.014, 1.385, 0.032], [0.010, 1.398, 0.014]], 0.011, 0.010, 12, 10), m);
      add(taperedTube([[0.010, 1.396, 0.014], [-0.045, 1.388, 0.006], [-0.072, 1.375, 0.002]], 0.0085, 0.0065, 10, 8), m);
      add(taperedTube([[0.010, 1.396, 0.014], [0.052, 1.388, 0.005], [0.075, 1.374, 0.000]], 0.0085, 0.0065, 10, 8), m);
    });

    register('carotid_arteries', [0.04, 0.09, 0.06], add => {
      const m = matArtery('#D93036');
      [-1, 1].forEach(s => {
        const pts = [[s * 0.022, 1.455, 0.010], [s * 0.025, 1.525, 0.012], [s * 0.026, 1.575, 0.010], [s * 0.020, 1.618, 0.008]];
        add(taperedTube(pts, 0.0048, 0.0032, 16, 8), m);
        addVesselFlow(pts, 'artery');
        // External carotid branch to face
        add(taperedTube([[s * 0.025, 1.552, 0.012], [s * 0.044, 1.605, 0.024]], 0.0034, 0.0020, 8, 6), m);
      });
    });

    register('circle_of_willis', [0, 0.14, 0.02], add => {
      const m = matArtery('#EA383E');
      // Polygonal base ring + ACA, MCA, PCA
      add(new T.TorusGeometry(0.018, 0.0020, 8, 20), m, [0, 1.622, 0.012], [Math.PI / 2, 0, 0]);
      // Basilar artery
      add(taperedTube([[0, 1.560, -0.012], [0, 1.618, -0.004]], 0.0028, 0.0022, 8, 6), m);
      [-1, 1].forEach(s => {
        add(taperedTube([[s * 0.016, 1.622, 0.014], [s * 0.048, 1.648, 0.018], [s * 0.052, 1.675, 0.004]], 0.0022, 0.0012, 10, 6), m); // MCA
        add(taperedTube([[s * 0.006, 1.624, 0.028], [s * 0.005, 1.668, 0.036], [s * 0.005, 1.692, 0.006]], 0.0018, 0.0010, 10, 6), m); // ACA
      });
    });

    register('subclavian_brachial_artery', [0.16, 0.04, 0.04], add => {
      const m = matArtery('#D63238');
      [-1, 1].forEach(s => {
        const pts = [
          [s * 0.032, 1.454, 0.004], [s * 0.105, 1.452, 0.002], [s * 0.185, 1.415, -0.002],
          [s * 0.218, 1.325, 0.004], [s * 0.246, 1.120, 0.010]
        ];
        add(taperedTube(pts, 0.0052, 0.0034, 18, 8), m);
        addVesselFlow(pts, 'artery');
      });
    });

    register('radial_ulnar_artery', [0.22, -0.02, 0.04], add => {
      const m = matArtery('#DE373D');
      [-1, 1].forEach(s => {
        add(taperedTube([[s * 0.246, 1.120, 0.010], [s * 0.278, 1.005, 0.018], [s * 0.304, 0.862, 0.028], [s * 0.302, 0.812, 0.030]], 0.0028, 0.0015, 12, 6), m);
        add(taperedTube([[s * 0.246, 1.120, 0.010], [s * 0.262, 0.995, 0.012], [s * 0.285, 0.862, 0.022], [s * 0.300, 0.812, 0.030]], 0.0028, 0.0015, 12, 6), m);
      });
    });

    register('celiac_mesenteric_artery', [0, -0.01, 0.09], add => {
      const m = matArtery('#DB3238');
      // Celiac trunk (T12) -> hepatic, splenic, left gastric
      add(taperedTube([[0.006, 1.182, -0.014], [0.005, 1.180, 0.012]], 0.0046, 0.0042, 6, 7), m);
      add(taperedTube([[0.005, 1.180, 0.012], [-0.038, 1.186, 0.020]], 0.0034, 0.0022, 8, 6), m); // Hepatic
      add(taperedTube([[0.005, 1.180, 0.012], [0.048, 1.178, -0.008], [0.088, 1.176, -0.020]], 0.0035, 0.0024, 10, 6), m); // Splenic
      // SMA (L1) arching down to midgut
      add(taperedTube([[0.005, 1.158, -0.012], [0.004, 1.122, 0.024], [-0.018, 1.042, 0.035], [-0.048, 0.985, 0.034]], 0.0044, 0.0018, 14, 7), m);
      // IMA (L3) arching left to hindgut
      add(taperedTube([[0.005, 1.062, -0.008], [0.035, 1.035, 0.016], [0.056, 0.985, 0.018]], 0.0032, 0.0016, 10, 6), m);
    });

    register('renal_arteries', [0.04, -0.01, -0.03], add => {
      const m = matArtery('#DF343A');
      add(taperedTube([[0.004, 1.132, -0.012], [-0.044, 1.120, -0.024], [-0.058, 1.115, -0.028]], 0.0042, 0.0034, 8, 7), m); // Right renal
      add(taperedTube([[0.005, 1.142, -0.012], [0.046, 1.140, -0.022], [0.058, 1.138, -0.026]], 0.0042, 0.0034, 8, 7), m);   // Left renal
    });

    register('iliac_femoral_artery', [0.10, -0.10, 0.04], add => {
      const m = matArtery('#D22F36');
      [-1, 1].forEach(s => {
        const pts = [
          [0.004, 1.015, -0.004], [s * 0.052, 0.962, 0.006], [s * 0.088, 0.892, 0.032],
          [s * 0.082, 0.700, 0.018], [s * 0.080, 0.505, -0.018],
          [s * 0.078, 0.300, -0.008], [s * 0.080, 0.088, 0.012]
        ];
        add(taperedTube(pts, 0.0068, 0.0024, 28, 8), m);
        addVesselFlow(pts, 'artery');
        // Internal iliac branch into pelvis
        add(taperedTube([[s * 0.052, 0.962, 0.006], [s * 0.048, 0.905, -0.012]], 0.0042, 0.0024, 8, 6), m);
      });
    });

    /* ════════════════════════════════════════════════════════════════════
       5. VENOUS SYSTEM (7)
       ════════════════════════════════════════════════════════════════════ */
    register('superior_vena_cava', [-0.06, 0.05, 0.08], add => {
      const m = matVein('#2968A8');
      const pts = [[-0.028, 1.430, 0.020], [-0.028, 1.385, 0.026], [-0.024, 1.352, 0.028]];
      add(taperedTube(pts, 0.0095, 0.0105, 10, 10), m);
      addVesselFlow(pts, 'vein');
      // Right & Left brachiocephalic veins
      add(taperedTube([[-0.036, 1.458, 0.014], [-0.028, 1.430, 0.020]], 0.0072, 0.0080, 8, 8), m);
      add(taperedTube([[0.038, 1.458, 0.016], [0.002, 1.442, 0.024], [-0.028, 1.430, 0.020]], 0.0070, 0.0080, 10, 8), m);
    });

    register('inferior_vena_cava', [-0.05, -0.02, -0.03], add => {
      const m = matVein('#26609B');
      const pts = [
        [-0.018, 1.005, -0.006], [-0.020, 1.115, -0.012], [-0.022, 1.210, -0.010],
        [-0.022, 1.285, 0.006], [-0.022, 1.326, 0.022]
      ];
      add(taperedTube(pts, 0.0105, 0.0125, 22, 10), m);
      addVesselFlow(pts, 'vein');
      // Renal veins
      add(taperedTube([[-0.058, 1.118, -0.022], [-0.020, 1.122, -0.012]], 0.0044, 0.0050, 8, 7), m);
      add(taperedTube([[0.058, 1.140, -0.020], [0.015, 1.140, -0.002], [-0.020, 1.136, -0.012]], 0.0044, 0.0050, 10, 7), m);
    });

    register('pulmonary_veins', [0.04, 0.04, 0.04], add => {
      // Carry oxygenated blood from lungs to LA (coral-crimson clinically)
      const m = makeMat('#E0565B', { roughness: 0.34 });
      add(taperedTube([[-0.072, 1.356, 0.008], [-0.015, 1.348, 0.006], [0.018, 1.346, 0.006]], 0.0055, 0.0062, 10, 8), m);
      add(taperedTube([[0.075, 1.356, 0.006], [0.046, 1.350, 0.006], [0.032, 1.346, 0.006]], 0.0055, 0.0062, 10, 8), m);
    });

    register('jugular_veins', [0.06, 0.09, 0.06], add => {
      const m = matVein('#2F74B8');
      [-1, 1].forEach(s => {
        const pts = [[s * 0.032, 1.610, 0.002], [s * 0.036, 1.540, 0.012], [s * 0.036, 1.458, 0.016]];
        add(taperedTube(pts, 0.0046, 0.0064, 14, 8), m);
        addVesselFlow(pts, 'vein');
      });
    });

    register('hepatic_portal_vein', [-0.04, -0.01, 0.10], add => {
      const m = makeMat('#5D4CA8', { roughness: 0.36 }); // Distinct violet-indigo portal system!
      add(taperedTube([[0.002, 1.035, 0.026], [-0.006, 1.122, 0.014], [-0.026, 1.178, 0.016], [-0.062, 1.198, 0.014]], 0.0052, 0.0072, 14, 8), m);
      // Splenic vein feeding portal
      add(taperedTube([[0.088, 1.170, -0.018], [0.042, 1.148, -0.002], [-0.006, 1.132, 0.012]], 0.0038, 0.0054, 12, 7), m);
    });

    register('upper_limb_veins', [0.18, 0.04, 0.06], add => {
      const m = matVein('#3276B8');
      [-1, 1].forEach(s => {
        const pts = [
          [s * 0.300, 0.858, 0.024], [s * 0.258, 1.115, 0.020],
          [s * 0.228, 1.320, 0.014], [s * 0.192, 1.420, 0.012],
          [s * 0.110, 1.454, 0.014], [s * 0.038, 1.458, 0.016]
        ];
        add(taperedTube(pts, 0.0024, 0.0062, 22, 7), m);
        addVesselFlow(pts, 'vein');
      });
    });

    register('lower_limb_veins', [0.12, -0.10, 0.06], add => {
      const m = matVein('#2A69A6');
      [-1, 1].forEach(s => {
        // Deep femoral-iliac vein
        const pts = [
          [s * 0.074, 0.095, 0.005], [s * 0.072, 0.320, -0.010],
          [s * 0.074, 0.505, -0.014], [s * 0.074, 0.710, 0.016],
          [s * 0.076, 0.892, 0.030], [s * 0.044, 0.958, 0.004], [-0.018, 1.005, -0.006]
        ];
        add(taperedTube(pts, 0.0026, 0.0074, 26, 8), m);
        addVesselFlow(pts, 'vein');
        // Great saphenous superficial medial vein
        add(taperedTube([
          [s * 0.066, 0.088, 0.016], [s * 0.056, 0.340, 0.010],
          [s * 0.054, 0.520, 0.008], [s * 0.064, 0.740, 0.028], [s * 0.076, 0.885, 0.034]
        ], 0.0022, 0.0036, 18, 6), m);
      });
    });

    /* ════════════════════════════════════════════════════════════════════
       6. NERVOUS SYSTEM (12)
       ════════════════════════════════════════════════════════════════════ */
    register('frontal_lobe', [0, 0.16, 0.10], add => {
      const m = matBrain('#E6BEB0');
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.031, 0.036, 0.036, 18, 14), m, [s * 0.025, 1.678, 0.026]);
      });
    });

    register('parietal_lobe', [0, 0.19, -0.02], add => {
      const m = matBrain('#DFB3A3');
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.032, 0.034, 0.034, 18, 14), m, [s * 0.026, 1.694, -0.016]);
      });
    });

    register('temporal_lobe', [0.09, 0.14, 0.02], add => {
      const m = matBrain('#D6A695');
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.018, 0.022, 0.036, 16, 12), m, [s * 0.048, 1.646, -0.004], [0.12, 0, 0]);
      });
    });

    register('occipital_lobe', [0, 0.16, -0.11], add => {
      const m = matBrain('#CFA090');
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.026, 0.028, 0.026, 16, 12), m, [s * 0.022, 1.662, -0.048]);
      });
    });

    register('cerebellum', [0, 0.10, -0.12], add => {
      const m = matBrain('#C98F82');
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.024, 0.019, 0.020, 16, 12), m, [s * 0.022, 1.615, -0.040]);
      });
      add(sculptedBlob(0.012, 0.018, 0.018, 12, 10), m, [0, 1.616, -0.036]); // Vermis
    });

    register('brainstem', [0, 0.10, -0.04], add => {
      const m = makeMat('#E3C8A8', { roughness: 0.44 });
      add(sculptedBlob(0.013, 0.014, 0.014, 12, 10), m, [0, 1.632, -0.008]); // Midbrain
      add(sculptedBlob(0.016, 0.014, 0.017, 14, 10), m, [0, 1.614, -0.006]); // Pons bulge
      add(taperedTube([[0, 1.604, -0.010], [0, 1.572, -0.020]], 0.010, 0.007, 10, 8), m); // Medulla
    });

    register('limbic_diencephalon', [0, 0.14, 0.0], add => {
      const m = makeMat('#D99B72', { roughness: 0.40 });
      // Corpus callosum arch + Bilateral Thalami + Hypothalamus
      add(taperedTube([[0, 1.656, 0.026], [0, 1.674, 0.004], [0, 1.662, -0.022]], 0.0075, 0.0075, 14, 8), makeMat('#EFE0CE', { roughness: 0.38 }));
      [-1, 1].forEach(s => add(sculptedBlob(0.010, 0.012, 0.016, 12, 10), m, [s * 0.012, 1.652, -0.002]));
    });

    register('spinal_cord', [0, 0.0, -0.14], add => {
      const m = matNerve('#E4B434');
      const pts = [];
      for (let i = 0; i <= 20; i++) {
        const y = 1.574 - (i / 20) * 0.465; // Terminates at L1-L2 (~1.11)
        pts.push([0, y, spineZ(y) - 0.012]);
      }
      add(taperedTube(pts, 0.0072, 0.0052, 26, 8), m);
      addVesselFlow(pts, 'nerve');
      // Cauda equina roots descending from L1-L2 to sacrum
      [-1, -0.4, 0.4, 1].forEach(k => {
        add(taperedTube([[0, 1.115, -0.022], [k * 0.008, 1.020, -0.026], [k * 0.012, 0.940, -0.042]], 0.0018, 0.0012, 10, 5), m);
      });
      // Thoracic intercostal nerve roots
      for (let i = 0; i < 10; i++) {
        const y = 1.44 - i * 0.026;
        const z = spineZ(y) - 0.012;
        [-1, 1].forEach(s => {
          add(taperedTube([[0, y, z], [s * 0.045, y - 0.008, z - 0.010], [s * 0.088, y - 0.016, 0.005]], 0.0016, 0.0010, 8, 5), m);
        });
      }
    });

    register('vagus_nerve', [0.04, 0.04, 0.06], add => {
      const m = matNerve('#ECC23E');
      [-1, 1].forEach(s => {
        add(taperedTube([
          [s * 0.018, 1.592, -0.010], [s * 0.030, 1.515, 0.004], [s * 0.028, 1.425, 0.004],
          [s * 0.018, 1.335, -0.006], [s * 0.008, 1.210, -0.002], [s * 0.020, 1.160, 0.022]
        ], 0.0022, 0.0014, 20, 6), m);
      });
    });

    register('phrenic_nerve', [0.06, 0.04, 0.08], add => {
      const m = matNerve('#F0C946');
      [-1, 1].forEach(s => {
        add(taperedTube([
          [s * 0.018, 1.522, -0.014], [s * 0.038, 1.442, 0.014],
          [s * 0.048, 1.335, 0.026], [s * 0.056, 1.222, 0.012]
        ], 0.0020, 0.0014, 16, 6), m);
      });
    });

    register('brachial_plexus_nerves', [0.22, 0.03, -0.02], add => {
      const m = matNerve('#E5B52E');
      [-1, 1].forEach(s => {
        // C5-T1 roots merging under clavicle -> Median, Radial, Ulnar down arm
        const pts = [
          [s * 0.018, 1.488, -0.018], [s * 0.088, 1.452, -0.004], [s * 0.188, 1.410, -0.006],
          [s * 0.224, 1.295, -0.004], [s * 0.256, 1.115, 0.008], [s * 0.294, 0.858, 0.024]
        ];
        add(taperedTube(pts, 0.0034, 0.0016, 22, 6), m);
        addVesselFlow(pts, 'nerve');
        // Ulnar branch wrapping medial epicondyle
        add(taperedTube([[s * 0.188, 1.410, -0.006], [s * 0.214, 1.240, -0.012], [s * 0.242, 1.112, -0.008], [s * 0.282, 0.860, 0.018]], 0.0024, 0.0013, 16, 6), m);
        // Radial spiral branch
        add(taperedTube([[s * 0.188, 1.410, -0.006], [s * 0.236, 1.260, -0.022], [s * 0.272, 1.115, -0.002], [s * 0.306, 0.865, 0.022]], 0.0026, 0.0013, 16, 6), m);
      });
    });

    register('sciatic_femoral_nerve', [0.14, -0.10, -0.08], add => {
      const m = matNerve('#E2B026');
      [-1, 1].forEach(s => {
        // Thick Sciatic nerve descending posterior thigh -> Tibial & Common Fibular
        const pts = [
          [s * 0.016, 0.960, -0.032], [s * 0.078, 0.910, -0.038], [s * 0.092, 0.720, -0.026],
          [s * 0.084, 0.505, -0.024], [s * 0.082, 0.285, -0.022], [s * 0.080, 0.085, -0.012]
        ];
        add(taperedTube(pts, 0.0056, 0.0020, 24, 7), m);
        addVesselFlow(pts, 'nerve');
        // Common fibular wrapping lateral fibular neck
        add(taperedTube([[s * 0.084, 0.505, -0.024], [s * 0.108, 0.455, -0.006], [s * 0.098, 0.260, 0.012], [s * 0.084, 0.075, 0.035]], 0.0032, 0.0015, 16, 6), m);
        // Femoral nerve anterior thigh
        add(taperedTube([[s * 0.016, 1.055, -0.016], [s * 0.088, 0.910, 0.028], [s * 0.096, 0.710, 0.030], [s * 0.082, 0.540, 0.030]], 0.0034, 0.0016, 16, 6), m);
      });
    });

    /* ════════════════════════════════════════════════════════════════════
       7. SPECIAL SENSES (4)
       ════════════════════════════════════════════════════════════════════ */
    register('eye_optic', [0, 0.12, 0.14], add => {
      const mSclera = makeMat('#F8FAFC', { roughness: 0.22 });
      const mIris = makeMat('#2B6CB0', { roughness: 0.18 });
      const mOptic = matNerve('#E8BF46');
      [-1, 1].forEach(s => {
        add(new T.SphereGeometry(0.0125, 14, 12), mSclera, [s * 0.028, 1.650, 0.068]);
        add(new T.SphereGeometry(0.0062, 10, 10), mIris, [s * 0.028, 1.650, 0.077]);
        // Optic nerve to Optic Chiasm
        add(taperedTube([[s * 0.028, 1.650, 0.056], [s * 0.010, 1.638, 0.030], [0, 1.634, 0.020]], 0.0026, 0.0026, 10, 6), mOptic);
      });
    });

    register('ear_vestibulocochlear', [0.10, 0.12, 0.0], add => {
      const m = makeMat('#48A6B2', { roughness: 0.34 });
      [-1, 1].forEach(s => {
        // Cochlea snail + Semicircular canals inside petrous temporal bone
        add(new T.TorusGeometry(0.0065, 0.0024, 8, 14), m, [s * 0.054, 1.632, -0.006]);
        add(new T.TorusGeometry(0.0060, 0.0014, 6, 14), m, [s * 0.060, 1.638, -0.010], [0, Math.PI / 2, 0]);
        add(new T.TorusGeometry(0.0055, 0.0014, 6, 14), m, [s * 0.060, 1.635, -0.010], [Math.PI / 2, 0, 0]);
      });
    });

    register('olfactory_nasal', [0, 0.11, 0.12], add => {
      const m = makeMat('#D97E88', { roughness: 0.46 });
      add(sculptedBlob(0.013, 0.016, 0.022, 12, 10), m, [0, 1.632, 0.062]);
      // Bilateral Olfactory bulbs & tracts under frontal lobe
      [-1, 1].forEach(s => add(taperedTube([[s * 0.006, 1.650, 0.048], [s * 0.006, 1.646, 0.022]], 0.0024, 0.0016, 8, 6), matNerve('#F0C848')));
    });

    register('tongue_gustatory', [0, 0.08, 0.12], add => {
      const m = matOrgan('#CC5E68', 0.42);
      add(sculptedBlob(0.020, 0.011, 0.032, 14, 10), m, [0, 1.584, 0.038], [0.14, 0, 0]);
    });

    /* ════════════════════════════════════════════════════════════════════
       8. RESPIRATORY SYSTEM (6)
       ════════════════════════════════════════════════════════════════════ */
    register('larynx', [0, 0.08, 0.10], add => {
      const m = makeMat('#8DB8C8', { roughness: 0.36 });
      add(new T.CylinderGeometry(0.016, 0.014, 0.034, 14), m, [0, 1.522, 0.024]);
      add(sculptedBlob(0.012, 0.010, 0.009, 10, 8), m, [0, 1.528, 0.035]); // Thyroid cartilage prominence
    });

    register('trachea', [0, 0.06, 0.08], add => {
      const m = makeMat('#97BCC9', { roughness: 0.38 });
      // Trachea with cartilaginous ring modulation
      add(taperedTube([[0, 1.506, 0.022], [0, 1.448, 0.012], [0, 1.388, 0.004]], 0.0115, 0.011, 28, 12, 0.10), m);
    });

    register('bronchial_tree', [0, 0.04, 0.06], add => {
      const m = makeMat('#9DC0CC', { roughness: 0.40 });
      // Right main bronchus (wider, steeper!) & Left main bronchus
      add(taperedTube([[0, 1.390, 0.004], [-0.042, 1.362, 0.002], [-0.072, 1.320, 0.000]], 0.0085, 0.0042, 14, 8), m);
      add(taperedTube([[-0.042, 1.362, 0.002], [-0.075, 1.392, -0.002]], 0.0055, 0.0028, 8, 7), m);
      add(taperedTube([[-0.056, 1.340, 0.002], [-0.088, 1.285, 0.008]], 0.0048, 0.0024, 8, 7), m);
      add(taperedTube([[0, 1.390, 0.004], [0.052, 1.368, 0.002], [0.080, 1.322, -0.002]], 0.0076, 0.0038, 14, 8), m);
      add(taperedTube([[0.052, 1.368, 0.002], [0.082, 1.398, -0.002]], 0.0050, 0.0026, 8, 7), m);
      add(taperedTube([[0.066, 1.345, 0.000], [0.090, 1.282, 0.002]], 0.0045, 0.0022, 8, 7), m);
    });

    const gRL = register('right_lung', [-0.14, 0.03, 0.06], add => {
      const m = matOrgan('#DA8C98', 0.56);
      // Right lung sculpted (3 lobes, broader, flat concave diaphragmatic base)
      const g = sculptedBlob(0.064, 0.112, 0.066, 24, 20, (x, y, z) => {
        let nx = x, ny = y, nz = z;
        // Narrow apex at top, broad concave base at bottom
        if (y > 0) { nx *= 1 - y * 0.45; nz *= 1 - y * 0.42; }
        if (y < -0.55) ny = -0.55 - (y + 0.55) * 0.35 + (1 - Math.hypot(x, z)) * 0.14;
        // Flatten medial mediastinal surface
        if (x > 0.35) nx = 0.35 + (x - 0.35) * 0.35;
        return [nx, ny, nz];
      });
      add(g, m, [-0.072, 1.335, 0.004]);
    });
    if (gRL) animRefs.lungsRight.push(gRL);

    const gLL = register('left_lung', [0.14, 0.03, 0.06], add => {
      const m = matOrgan('#D58591', 0.56);
      // Left lung sculpted with unmistakable medial Cardiac Notch!
      const g = sculptedBlob(0.060, 0.110, 0.064, 24, 20, (x, y, z) => {
        let nx = x, ny = y, nz = z;
        if (y > 0) { nx *= 1 - y * 0.45; nz *= 1 - y * 0.42; }
        if (y < -0.55) ny = -0.55 - (y + 0.55) * 0.35 + (1 - Math.hypot(x, z)) * 0.14;
        // Cardiac notch carving anteromedial-inferior surface
        if (x < -0.15 && y < 0.1 && z > -0.2) {
          const notch = Math.exp(-Math.pow((y + 0.30) / 0.45, 2));
          nx += notch * 0.36;
        }
        return [nx, ny, nz];
      });
      add(g, m, [0.074, 1.336, 0.004]);
    });
    if (gLL) animRefs.lungsLeft.push(gLL);

    register('pleura', [0.16, 0.04, 0.08], add => {
      const m = makeMat('#B4DCE8', { roughness: 0.25, transparent: true, opacity: 0.22, doubleSide: true, depthWrite: false });
      [-1, 1].forEach(s => add(sculptedBlob(0.070, 0.118, 0.072, 18, 14), m, [s * 0.074, 1.335, 0.004]));
    });

    /* ════════════════════════════════════════════════════════════════════
       9. DIGESTIVE SYSTEM (9)
       ════════════════════════════════════════════════════════════════════ */
    register('esophagus', [0, 0.02, -0.02], add => {
      const m = matOrgan('#C77A6C', 0.48);
      add(taperedTube([
        [0, 1.520, 0.004], [0.002, 1.430, -0.004], [0.004, 1.335, -0.008],
        [0.012, 1.240, -0.004], [0.024, 1.196, 0.012]
      ], 0.0095, 0.010, 20, 10), m);
    });

    register('stomach', [0.09, -0.01, 0.14], add => {
      const m = matOrgan('#CE7A69', 0.44);
      // Sculpted J-shaped stomach (Fundus -> Body -> Antrum -> Pylorus)
      const pts = [
        [0.024, 1.196, 0.016],
        [0.056, 1.202, 0.018],
        [0.068, 1.168, 0.032],
        [0.048, 1.128, 0.044],
        [0.008, 1.126, 0.040],
        [-0.014, 1.138, 0.028]
      ];
      const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])));
      const radii = [0.014, 0.030, 0.034, 0.028, 0.018, 0.011];
      const tSegs = 28, rSegs = 14;
      const frames = curve.computeFrenetFrames(tSegs, false);
      const pos = [], norm = [], uv = [], idx = [];
      for (let i = 0; i <= tSegs; i++) {
        const u = i / tSegs;
        const f = u * (radii.length - 1);
        const k = Math.min(radii.length - 2, Math.floor(f));
        const r = radii[k] + (radii[k + 1] - radii[k]) * (f - k);
        const P = curve.getPointAt(u), N = frames.normals[i], B = frames.binormals[i];
        for (let j = 0; j <= rSegs; j++) {
          const th = (j / rSegs) * Math.PI * 2;
          const nx = Math.cos(th) * N.x + Math.sin(th) * B.x;
          const ny = Math.cos(th) * N.y + Math.sin(th) * B.y;
          const nz = Math.cos(th) * N.z + Math.sin(th) * B.z;
          pos.push(P.x + r * nx, P.y + r * ny, P.z + r * nz);
          norm.push(nx, ny, nz);
          uv.push(u, j / rSegs);
        }
      }
      const st = rSegs + 1;
      for (let i = 0; i < tSegs; i++) {
        for (let j = 0; j < rSegs; j++) {
          const A = i * st + j, B1 = (i + 1) * st + j, C = (i + 1) * st + j + 1, D = i * st + j + 1;
          idx.push(A, B1, D, B1, C, D);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      add(g, m);
    });

    register('liver', [-0.12, 0.01, 0.14], add => {
      const m = matOrgan('#7E362D', 0.36);
      // Wedge-shaped right & left hepatic lobes hugging under right diaphragm
      const g = sculptedBlob(0.088, 0.052, 0.058, 24, 18, (x, y, z) => {
        let nx = x, ny = y, nz = z;
        // Wedge taper toward left lobe (x > 0)
        if (x > 0) { ny *= 1 - x * 0.52; nz *= 1 - x * 0.30; ny += x * 0.22; }
        // Concave visceral underside
        if (y < 0) ny = y * 0.65 - x * 0.18;
        return [nx, ny, nz];
      });
      add(g, m, [-0.042, 1.182, 0.032], [0.06, 0.12, -0.10]);
    });

    register('gallbladder', [-0.08, -0.01, 0.18], add => {
      const m = matOrgan('#3D8B58', 0.32);
      add(sculptedBlob(0.013, 0.022, 0.013, 14, 12, (x, y, z) => [x * (0.75 - y * 0.32), y, z * (0.75 - y * 0.32)]), m, [-0.052, 1.142, 0.052], [0.35, 0, -0.35]);
      // Common bile duct
      add(taperedTube([[-0.046, 1.156, 0.042], [-0.026, 1.148, 0.022], [-0.022, 1.122, 0.014]], 0.0028, 0.0026, 8, 6), m);
    });

    register('pancreas', [0.04, -0.01, 0.06], add => {
      const m = matOrgan('#DFB96E', 0.52);
      add(taperedTube([
        [-0.020, 1.116, 0.012],
        [0.008, 1.126, 0.010],
        [0.046, 1.142, -0.002],
        [0.084, 1.156, -0.014]
      ], 0.018, 0.009, 18, 10, 0.06), m);
    });

    register('duodenum', [-0.04, -0.02, 0.10], add => {
      const m = matOrgan('#D4946E', 0.46);
      // C-loop framing head of pancreas
      add(taperedTube([
        [-0.014, 1.138, 0.028],
        [-0.034, 1.136, 0.016],
        [-0.036, 1.106, 0.010],
        [-0.005, 1.096, 0.012],
        [0.020, 1.110, 0.016]
      ], 0.0115, 0.011, 18, 9), m);
    });

    register('small_intestine', [0, -0.04, 0.18], add => {
      const m = matOrgan('#DCA082', 0.46);
      // Intricate sinuous jejunal & ileal coils filling central abdomen
      const pts = [];
      const loops = 6;
      for (let i = 0; i <= 54; i++) {
        const t = i / 54;
        const y = 1.095 - t * 0.135;
        const x = Math.sin(t * Math.PI * loops) * (0.056 - Math.abs(t - 0.5) * 0.028);
        const z = 0.042 + Math.cos(t * Math.PI * loops * 2) * 0.016 + Math.sin(t * Math.PI) * 0.014;
        pts.push([x, y, z]);
      }
      add(taperedTube(pts, 0.0115, 0.0095, 96, 9, 0.05), m);
    });

    register('large_intestine', [0, -0.03, 0.15], add => {
      const m = matOrgan('#C48768', 0.50);
      // Cecum -> Ascending -> Transverse -> Descending -> Sigmoid colon with Haustra!
      const pts = [
        [-0.072, 0.968, 0.036], // Cecum
        [-0.078, 1.045, 0.026], // Ascending
        [-0.076, 1.122, 0.022], // Hepatic flexure
        [-0.028, 1.116, 0.056], // Transverse R
        [0.032, 1.122, 0.056],  // Transverse L
        [0.078, 1.138, 0.022],  // Splenic flexure (higher!)
        [0.080, 1.045, 0.020],  // Descending
        [0.068, 0.968, 0.026],  // Sigmoid start
        [0.024, 0.948, 0.012],
        [0.000, 0.942, -0.016]
      ];
      add(taperedTube(pts, 0.0185, 0.0155, 64, 10, 0.14), m);
      // Vermiform appendix hanging off cecum
      add(taperedTube([[-0.072, 0.958, 0.036], [-0.058, 0.942, 0.032], [-0.048, 0.952, 0.026]], 0.0038, 0.0026, 10, 6), m);
    });

    register('rectum_anus', [0, -0.08, -0.04], add => {
      const m = matOrgan('#B6765C', 0.50);
      add(taperedTube([[0, 0.942, -0.016], [0, 0.900, -0.026], [0, 0.858, -0.016]], 0.0155, 0.010, 14, 10), m);
    });

    /* ════════════════════════════════════════════════════════════════════
       10. URINARY SYSTEM (4)
       ════════════════════════════════════════════════════════════════════ */
    function buildKidney(add, side, yPos) {
      const m = matOrgan('#8D3B3B', 0.38);
      // Bean-shaped kidney with medial hilum indentation
      const g = sculptedBlob(0.024, 0.044, 0.019, 18, 14, (x, y, z) => {
        const hilum = (side * x < 0) ? Math.exp(-Math.pow(y / 0.45, 2)) * 0.36 : 0;
        return [x + side * hilum, y, z];
      });
      add(g, m, [side * 0.064, yPos, -0.028], [0.05, side * -0.25, side * 0.10]);
    }
    register('right_kidney', [-0.10, -0.02, -0.08], add => buildKidney(add, -1, 1.115)); // Lower under liver!
    register('left_kidney',  [0.10, -0.01, -0.08], add => buildKidney(add,  1, 1.138));

    register('ureters', [0.05, -0.05, -0.02], add => {
      const m = makeMat('#DEC59A', { roughness: 0.42 });
      [-1, 1].forEach(s => {
        const y0 = s < 0 ? 1.112 : 1.134;
        add(taperedTube([
          [s * 0.048, y0, -0.024], [s * 0.044, 1.035, -0.014],
          [s * 0.040, 0.960, 0.002], [s * 0.018, 0.910, 0.032]
        ], 0.0032, 0.0026, 18, 7), m);
      });
    });

    register('urinary_bladder', [0, -0.08, 0.14], add => {
      const m = matOrgan('#D59B78', 0.40);
      add(sculptedBlob(0.028, 0.024, 0.026, 16, 14), m, [0, 0.908, 0.044]);
      add(taperedTube([[0, 0.888, 0.042], [0, 0.858, 0.038]], 0.0042, 0.0036, 6, 6), m);
    });

    /* ════════════════════════════════════════════════════════════════════
       11. LYMPHATIC & IMMUNE SYSTEM (4)
       ════════════════════════════════════════════════════════════════════ */
    register('spleen', [0.13, 0.0, -0.06], add => {
      const m = matOrgan('#6E304F', 0.38);
      add(sculptedBlob(0.024, 0.040, 0.032, 16, 14), m, [0.098, 1.174, -0.022], [0.2, 0.3, -0.25]);
    });

    register('thymus', [0, 0.05, 0.16], add => {
      const m = matLymph('#6BAE84');
      [-1, 1].forEach(s => add(sculptedBlob(0.014, 0.026, 0.009, 12, 10), m, [s * 0.012, 1.388, 0.060], [0, 0, s * -0.14]));
    });

    register('lymph_nodes', [0.08, 0.03, 0.08], add => {
      const m = matLymph('#4FA36C');
      const coords = [
        // Cervical chain
        [-0.042, 1.545, 0.012], [0.042, 1.545, 0.012], [-0.040, 1.510, 0.016], [0.040, 1.510, 0.016],
        [0.045, 1.462, 0.024], // Virchow left supraclavicular node
        // Axillary clusters
        [-0.172, 1.385, 0.010], [-0.162, 1.362, 0.014], [0.172, 1.385, 0.010], [0.162, 1.362, 0.014],
        // Inguinal clusters
        [-0.088, 0.892, 0.044], [-0.072, 0.885, 0.048], [0.088, 0.892, 0.044], [0.072, 0.885, 0.048]
      ];
      coords.forEach(p => add(sculptedBlob(0.0065, 0.0085, 0.0055, 8, 8), m, p));
    });

    register('thoracic_duct', [0.02, 0.02, -0.03], add => {
      const m = matLymph('#5CB87A');
      add(sculptedBlob(0.008, 0.014, 0.007, 10, 8), m, [-0.004, 1.125, -0.018]); // Cisterna chyli
      add(taperedTube([
        [-0.004, 1.135, -0.018], [-0.006, 1.240, -0.022], [-0.004, 1.335, -0.020],
        [0.012, 1.410, -0.010], [0.036, 1.456, 0.014]
      ], 0.0028, 0.0024, 18, 6), m);
    });

    /* ════════════════════════════════════════════════════════════════════
       12. ENDOCRINE SYSTEM (4)
       ════════════════════════════════════════════════════════════════════ */
    register('pituitary_pineal', [0, 0.12, 0.04], add => {
      const m = matEndo('#9B6BF7');
      add(new T.SphereGeometry(0.0065, 12, 10), m, [0, 1.624, 0.016]); // Pituitary in sella turcica
      add(new T.SphereGeometry(0.0045, 10, 8), matEndo('#B28BF9'), [0, 1.646, -0.016]); // Pineal gland
    });

    register('thyroid_parathyroid', [0, 0.08, 0.14], add => {
      const m = matEndo('#8E5CE6');
      // Butterfly-shaped thyroid hugging trachea
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.011, 0.020, 0.010, 12, 10), m, [s * 0.015, 1.495, 0.030], [0, s * -0.25, 0]);
        // 4 tiny golden Parathyroid glands on posterior lobes
        add(new T.SphereGeometry(0.0028, 8, 6), makeMat('#FBBF24', { roughness: 0.3 }), [s * 0.015, 1.504, 0.020]);
        add(new T.SphereGeometry(0.0028, 8, 6), makeMat('#FBBF24', { roughness: 0.3 }), [s * 0.015, 1.486, 0.020]);
      });
      add(new T.BoxGeometry(0.016, 0.010, 0.006), m, [0, 1.492, 0.034]); // Isthmus
    });

    register('adrenal_glands', [0.08, 0.01, -0.08], add => {
      const m = makeMat('#E5A93B', { roughness: 0.40 });
      add(new T.ConeGeometry(0.015, 0.018, 6), m, [-0.060, 1.164, -0.026]); // Right pyramidal
      add(sculptedBlob(0.016, 0.011, 0.010, 12, 10), m, [0.060, 1.184, -0.024], [0, 0, -0.3]); // Left semilunar
    });

    register('pancreatic_islets', [0.05, 0.0, 0.08], add => {
      const m = matEndo('#A78BFA');
      [[0.004, 1.126, 0.014], [0.025, 1.134, 0.008], [0.048, 1.143, 0.002], [0.068, 1.150, -0.008], [0.080, 1.155, -0.012]]
        .forEach(p => add(new T.SphereGeometry(0.0042, 8, 8), m, p));
    });

    /* ════════════════════════════════════════════════════════════════════
       13. REPRODUCTIVE SYSTEM (5 — Sex-specific!)
       ════════════════════════════════════════════════════════════════════ */
    register('prostate', [0, -0.09, 0.12], add => {
      const m = matRepro('#C2688C');
      add(sculptedBlob(0.018, 0.016, 0.016, 14, 12), m, [0, 0.880, 0.036]);
      [-1, 1].forEach(s => add(sculptedBlob(0.008, 0.014, 0.007, 10, 8), m, [s * 0.018, 0.896, 0.016], [0.3, 0, s * -0.4]));
    });

    register('testes_epididymis', [0, -0.14, 0.14], add => {
      const m = matRepro('#CE7296');
      [-1, 1].forEach(s => {
        const yT = s > 0 ? 0.808 : 0.816; // Left hangs slightly lower!
        add(sculptedBlob(0.013, 0.018, 0.014, 14, 12), m, [s * 0.018, yT, 0.050]);
        // Vas deferens looping up through inguinal canal over ureter to prostate
        add(taperedTube([
          [s * 0.018, yT + 0.016, 0.044], [s * 0.036, 0.888, 0.064],
          [s * 0.034, 0.922, 0.038], [s * 0.014, 0.892, 0.022]
        ], 0.0024, 0.0024, 14, 6), m);
      });
    });

    register('uterus', [0, -0.08, 0.08], add => {
      const m = matRepro('#CE5E8E');
      // Anteverted pear-shaped uterus tilting anteriorly over bladder
      add(sculptedBlob(0.024, 0.034, 0.018, 16, 14, (x, y, z) => [x * (0.65 + (y + 1) * 0.30), y, z]), m, [0, 0.930, 0.016], [0.55, 0, 0]);
      add(new T.CylinderGeometry(0.011, 0.012, 0.038, 12), m, [0, 0.886, 0.008], [-0.25, 0, 0]); // Cervix & Vaginal canal
    });

    register('ovaries_tubes', [0.08, -0.08, 0.06], add => {
      const m = matRepro('#DC72A0');
      [-1, 1].forEach(s => {
        add(taperedTube([
          [s * 0.018, 0.946, 0.024], [s * 0.052, 0.950, 0.012], [s * 0.066, 0.938, 0.002]
        ], 0.0036, 0.0052, 12, 7), m);
        add(sculptedBlob(0.012, 0.009, 0.008, 12, 10), makeMat('#F0C890', { roughness: 0.36 }), [s * 0.058, 0.928, 0.004]);
      });
    });

    register('mammary_glands', [0, 0.04, 0.24], add => {
      const m = makeMat('#E49EB2', { roughness: 0.44, transparent: true, opacity: 0.82 });
      [-1, 1].forEach(s => {
        add(sculptedBlob(0.048, 0.044, 0.028, 16, 14), m, [s * 0.078, 1.324, 0.108]);
      });
    });

    /* ════════════════════════════════════════════════════════════════════
       14. INTEGUMENTARY SYSTEM (2)
       ════════════════════════════════════════════════════════════════════ */
    register('skin_envelope', [0, 0, 0], add => {
      const matSkin = makeMat('#D9B9A0', {
        roughness: 0.36, metalness: 0.02,
        transparent: true, opacity: 0.16,
        doubleSide: false, depthWrite: false
      });
      animRefs.skinMale = makeSkinEnvelope(false);
      animRefs.skinFemale = makeSkinEnvelope(true);
      animRefs.skinFemale.visible = false;
      add(animRefs.skinMale, matSkin);
      add(animRefs.skinFemale, matSkin);
    });

    register('cranial_scalp_nails', [0, 0.18, 0], add => {
      const m = makeMat('#8B6B54', { roughness: 0.65, transparent: true, opacity: 0.35, depthWrite: false });
      const cap = new T.SphereGeometry(0.084, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48);
      add(cap, m, [0, 1.662, -0.002], [-0.15, 0, 0]);
    });

    /* ════════════════════════════════════════════════════════════════════
       15. CONNECTIVE TISSUE & FASCIA (6)
       ════════════════════════════════════════════════════════════════════ */
    register('pericardium', [0.02, 0.01, 0.20], add => {
      const m = matConn('#C6D6DF', 0.34);
      add(sculptedBlob(0.056, 0.062, 0.052, 18, 14), m, [0.016, 1.322, 0.028]);
    });

    register('knee_ligaments', [0.10, -0.08, 0.10], add => {
      const m = matConn('#D4DEE3', 0.95);
      [-1, 1].forEach(s => {
        // ACL & PCL crossing inside knee
        add(taperedTube([[s * 0.078, 0.488, 0.014], [s * 0.088, 0.512, -0.008]], 0.0036, 0.0036, 6, 6), m);
        add(taperedTube([[s * 0.086, 0.488, -0.010], [s * 0.076, 0.512, 0.012]], 0.0038, 0.0038, 6, 6), m);
        // Medial & Lateral Menisci C-rings
        add(new T.TorusGeometry(0.016, 0.004, 7, 14, Math.PI * 1.4), matCart(), [s * 0.082, 0.492, 0.004], [Math.PI / 2, 0, 0]);
      });
    });

    register('achilles_tendon', [0.14, -0.16, -0.14], add => {
      const m = matConn('#E6E2D6', 0.96);
      [-1, 1].forEach(s => {
        add(taperedTube([[s * 0.082, 0.255, -0.036], [s * 0.082, 0.055, -0.042]], 0.0095, 0.0075, 10, 8), m);
      });
    });

    register('intervertebral_discs', [0, 0, -0.08], add => {
      const m = makeMat('#99BCC7', { roughness: 0.35 });
      for (let i = 0; i < 21; i++) {
        const y = 1.545 - i * 0.0255;
        add(new T.CylinderGeometry(0.018 + i * 0.0003, 0.018 + i * 0.0003, 0.006, 12), m, [0, y, spineZ(y)]);
      }
    });

    register('linea_alba_fascia', [0, -0.02, 0.24], add => {
      const m = matConn('#DFE4E6', 0.85);
      add(new T.BoxGeometry(0.008, 0.36, 0.005), m, [0, 1.115, 0.098]);
      add(sculptedBlob(0.072, 0.095, 0.008, 12, 10), m, [0, 1.045, -0.072]);
    });

    register('shoulder_capsule', [0.18, 0.05, 0.02], add => {
      const m = matConn('#CAD6DC', 0.55);
      [-1, 1].forEach(s => add(new T.SphereGeometry(0.032, 14, 12), m, [s * 0.204, 1.408, -0.008]));
    });

    /* ── 4. Animated Vascular & Neural Flow Particles ────────────────────── */
    const particleCount = 150;
    const pGeom = new T.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    const pCol = new Float32Array(particleCount * 3);
    const pMeta = [];
    for (let i = 0; i < particleCount; i++) {
      const track = tracks[i % Math.max(1, tracks.length)];
      const curve = track ? new T.CatmullRomCurve3(track.pts) : null;
      const col = track && track.kind === 'artery' ? new T.Color('#FF4B55')
        : track && track.kind === 'vein' ? new T.Color('#4BA3FF')
        : new T.Color('#FFD646');
      pCol[i * 3] = col.r; pCol[i * 3 + 1] = col.g; pCol[i * 3 + 2] = col.b;
      pMeta.push({ curve, u: Math.random(), speed: 0.16 + Math.random() * 0.14, kind: track ? track.kind : 'artery' });
    }
    pGeom.setAttribute('position', new T.BufferAttribute(pPos, 3));
    pGeom.setAttribute('color', new T.BufferAttribute(pCol, 3));
    const pMat = new T.PointsMaterial({
      size: 0.011, vertexColors: true, transparent: true, opacity: 0.85,
      sizeAttenuation: true, depthWrite: false, clippingPlanes: clippingPlanes || []
    });
    const flowPoints = new T.Points(pGeom, pMat);
    flowPoints.visible = true;
    root.add(flowPoints);
    animRefs.flowParticles = { points: flowPoints, meta: pMeta, posAttr: pGeom.attributes.position };

    /* ── 5. Public Control API on the Built Body ─────────────────────────── */
    let currentSex = 'male';
    let currentExplode = 0;
    let currentMode = 'anatomical';
    const systemOpacity = {};
    (window.ATLAS_SYSTEMS || []).forEach(s => { systemOpacity[s.id] = s.id === 'integumentary' ? 0.16 : 1.0; });

    const xrayCache = new Map();
    function getXrayMat(sys) {
      if (xrayCache.has(sys)) return xrayCache.get(sys);
      const isBone = sys === 'skeletal';
      const m = new T.MeshPhysicalMaterial({
        color: new T.Color(isBone ? '#E0F7FA' : '#2DD4BF'),
        emissive: new T.Color(isBone ? '#38BDF8' : '#0F766E'),
        emissiveIntensity: isBone ? 0.45 : 0.25,
        roughness: 0.15,
        transparent: true,
        opacity: isBone ? 0.72 : 0.26,
        depthWrite: false,
        side: T.DoubleSide,
        clippingPlanes: clippingPlanes || []
      });
      xrayCache.set(sys, m);
      return m;
    }

    function applyVisuals(selectedId, hoveredId, highlightIds, dimOthers, isolateId) {
      const hlSet = new Set(highlightIds || []);
      Object.values(registry).forEach(entry => {
        const sexOk = entry.sex === 'both' || entry.sex === currentSex;
        const sysOn = systemGroups[entry.meta.system].visible;
        const isoHide = isolateId && entry.id !== isolateId;
        entry.group.visible = sexOk && !entry.hidden && !isoHide;
        if (!entry.group.visible || !sysOn) return;

        const isSel = entry.id === selectedId;
        const isHov = entry.id === hoveredId;
        const isHl = hlSet.has(entry.id);
        const isDimmed = (dimOthers && selectedId && !isSel && !isHl) || (hlSet.size > 0 && !isHl && !isSel);
        const sysOp = systemOpacity[entry.meta.system] !== undefined ? systemOpacity[entry.meta.system] : 1;

        entry.meshes.forEach((mesh, idx) => {
          if (currentMode === 'xray') {
            mesh.material = getXrayMat(entry.meta.system);
            mesh.material.wireframe = false;
            return;
          }
          const bm = entry.baseMats[idx];
          mesh.material = bm;
          bm.wireframe = currentMode === 'wireframe';

          let targetOp = entry.baseOpacities[idx];
          if (entry.meta.system === 'integumentary') {
            targetOp = sysOp;
          } else {
            targetOp = Math.min(1, targetOp * sysOp);
          }
          if (entry.faded) targetOp *= 0.22;
          if (isDimmed && entry.meta.system !== 'integumentary') targetOp *= 0.16;

          bm.opacity = targetOp;
          bm.transparent = targetOp < 0.99;
          bm.depthWrite = targetOp >= 0.85;

          if (isSel) {
            bm.emissive.set('#0F766E');
            bm.emissiveIntensity = 0.55;
          } else if (isHl) {
            bm.emissive.set('#D97706');
            bm.emissiveIntensity = 0.42;
          } else if (isHov) {
            bm.emissive.set('#14B8A6');
            bm.emissiveIntensity = 0.30;
          } else {
            bm.emissive.set('#000000');
            bm.emissiveIntensity = 0;
          }
        });
      });
    }

    function scaleAround(entry, pivot, sx, sy, sz) {
      if (!entry) return;
      const g = entry.group;
      const ex = entry.explodeVec.x * currentExplode;
      const ey = entry.explodeVec.y * currentExplode;
      const ez = entry.explodeVec.z * currentExplode;
      g.scale.set(sx, sy, sz);
      g.position.set(
        ex + pivot[0] * (1 - sx),
        ey + pivot[1] * (1 - sy),
        ez + pivot[2] * (1 - sz)
      );
    }

    function setSex(sex) {
      currentSex = sex === 'female' ? 'female' : 'male';
      const isF = currentSex === 'female';
      if (animRefs.skinMale) animRefs.skinMale.visible = !isF;
      if (animRefs.skinFemale) animRefs.skinFemale.visible = isF;
      scaleAround(registry.pelvic_girdle, [0, 0.94, 0], isF ? 1.10 : 0.98, 1, isF ? 1.05 : 1);
      ['clavicle','scapula','deltoid','pectoralis_major'].forEach(id => {
        scaleAround(registry[id], [0, 1.39, 0], isF ? 0.91 : 1.02, 1, 1);
      });
    }

    function setExplode(t) {
      currentExplode = Math.max(0, Math.min(1, t));
      const isF = currentSex === 'female';
      Object.values(registry).forEach(entry => {
        if (entry.id === 'skin_envelope') return;
        entry.group.position.copy(entry.explodeVec).multiplyScalar(currentExplode);
      });
      scaleAround(registry.pelvic_girdle, [0, 0.94, 0], isF ? 1.10 : 0.98, 1, isF ? 1.05 : 1);
      ['clavicle','scapula','deltoid','pectoralis_major'].forEach(id => {
        scaleAround(registry[id], [0, 1.39, 0], isF ? 0.91 : 1.02, 1, 1);
      });
    }

    function setRenderMode(mode) { currentMode = mode; }
    function setSystemVisible(sysId, vis) { if (systemGroups[sysId]) systemGroups[sysId].visible = vis; }
    function setSystemOpacity(sysId, op) { systemOpacity[sysId] = op; }
    function setFlowVisible(vis) { if (animRefs.flowParticles) animRefs.flowParticles.points.visible = vis; }

    let animClock = 0;
    const heartIds = ['heart_left_ventricle','heart_right_ventricle','heart_right_atrium','heart_left_atrium','heart_valves','coronary_arteries'];
    function updateAnimation(dt, params) {
      if (!params || !params.animate) return;
      animClock += dt;

      // 1. Physiological Cardiac Systole/Diastole Pulse synced to HR (BPM) around cardiac center
      const hr = Math.max(35, Math.min(200, params.hr || 72));
      const beatPhase = (animClock * (hr / 60)) % 1;
      const systole = beatPhase < 0.28 ? Math.sin((beatPhase / 0.28) * Math.PI) : 0;
      const hScale = 1.0 - systole * 0.062;
      const hScaleY = 1.0 - systole * 0.036;
      heartIds.forEach(id => scaleAround(registry[id], [0.015, 1.320, 0.030], hScale, hScaleY, hScale));

      // 2. Physiological Respiratory Cycle synced to RR (breaths/min) & VT around thoracic pivots
      const rr = Math.max(6, Math.min(40, params.rr || 14));
      const vtFactor = Math.max(0.5, Math.min(2.0, (params.vt || 500) / 500));
      const breath = (Math.sin(animClock * (rr / 60) * Math.PI * 2 - Math.PI / 2) + 1) * 0.5;
      const lScaleXZ = 1 + breath * 0.045 * vtFactor;
      const lScaleY = 1 + breath * 0.030 * vtFactor;
      scaleAround(registry.right_lung, [-0.072, 1.335, 0.004], lScaleXZ, lScaleY, lScaleXZ);
      scaleAround(registry.left_lung,  [0.074, 1.336, 0.004], lScaleXZ, lScaleY, lScaleXZ);
      if (registry.diaphragm) {
        registry.diaphragm.group.position.set(
          registry.diaphragm.explodeVec.x * currentExplode,
          registry.diaphragm.explodeVec.y * currentExplode - breath * 0.016 * vtFactor,
          registry.diaphragm.explodeVec.z * currentExplode
        );
      }
      scaleAround(registry.rib_cage, [0, 1.345, -0.02], 1 + breath * 0.022 * vtFactor, 1, 1 + breath * 0.026 * vtFactor);

      // 3. Vascular & Neural Flow Particles
      if (animRefs.flowParticles && animRefs.flowParticles.points.visible) {
        const rateBoost = (hr / 72);
        const { meta, posAttr } = animRefs.flowParticles;
        const tmp = new T.Vector3();
        for (let i = 0; i < meta.length; i++) {
          const pm = meta[i];
          if (!pm.curve) continue;
          const sysVis = (pm.kind === 'artery' && systemGroups.arteries.visible)
            || (pm.kind === 'vein' && systemGroups.veins.visible)
            || (pm.kind === 'nerve' && systemGroups.nervous.visible);
          if (!sysVis) {
            posAttr.setXYZ(i, 99, 99, 99);
            continue;
          }
          pm.u = ((pm.u + Math.max(0, dt) * pm.speed * (pm.kind === 'nerve' ? 1.8 : rateBoost)) % 1 + 1) % 1;
          pm.curve.getPointAt(pm.u, tmp);
          posAttr.setXYZ(i, tmp.x, tmp.y, tmp.z);
        }
        posAttr.needsUpdate = true;
      }
    }

    return {
      root,
      registry,
      systemGroups,
      setSex,
      setExplode,
      setRenderMode,
      setSystemVisible,
      setSystemOpacity,
      setFlowVisible,
      applyVisuals,
      updateAnimation
    };
  }

  return { buildHumanBody };
})();
