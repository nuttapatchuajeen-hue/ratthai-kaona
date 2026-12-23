(function (global) {
  'use strict';

  const TankSim = (global.TankSim = global.TankSim || {});

  const MAP_SIZE = 2400;
  const MAP_HALF = MAP_SIZE / 2;
  const SEGMENTS = 240;

  // Deterministic pseudo-random helper
  function seededRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Smooth value noise for organic rolling hills
  function hash2(ix, iz) {
    const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function smoothNoise(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);

    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);

    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  function fbm(x, z) {
    let val = 0;
    let amp = 0.55;
    let freq = 1.0;
    for (let i = 0; i < 4; i++) {
      val += amp * (smoothNoise(x * freq, z * freq) * 2 - 1);
      freq *= 2.08;
      amp *= 0.48;
    }
    return val;
  }

  function gaussian(x, z, cx, cz, rx, rz) {
    const dx = (x - cx) / rx;
    const dz = (z - cz) / rz;
    return Math.exp(-(dx * dx + dz * dz));
  }

  /**
   * Analytical continuous heightfield in meters (1 world unit = 1m).
   * Player starts near (0, 0) on an elevated southern overwatch plateau (~26m),
   * looking North (-Z) across a vast rolling valley with stepped ridges out past 1000m.
   */
  function getHeight(x, z) {
    // Broad rolling highland undulation
    let h = 14.0;
    h += fbm(x * 0.0022 + 3.1, z * 0.0022 - 1.7) * 22.0;
    h += fbm(x * 0.0065 - 7.4, z * 0.0065 + 4.2) * 5.2;

    // Sculpted central proving-ground valley (Northward from z = -120 to -1050)
    // Creates a dramatic dip in the mid-valley so targets on distant terraces remain clearly visible
    const valleyBowl = gaussian(x, z, 0, -470, 420, 320);
    h -= valleyBowl * 15.5;

    // Southern Overwatch Firing Plateau around player spawn (0, 0)
    const plateau = gaussian(x, z, 0, 15, 220, 130);
    h = h * (1 - plateau * 0.72) + 27.5 * (plateau * 0.72);
    // Gentle playable shelf near spawn
    const spawnPad = gaussian(x, z, 0, 0, 58, 48);
    h = h * (1 - spawnPad * 0.65) + 28.0 * (spawnPad * 0.65);

    // Distinct tactical hills & stepped ridges in the target range (200m - 1050m)
    // West flank ridge (~380m)
    h += gaussian(x, z, -170, -350, 130, 110) * 16.0;
    // East flank knoll (~460m)
    h += gaussian(x, z, 195, -450, 140, 120) * 18.0;
    // Mid-valley low saddle mound (~600m)
    h += gaussian(x, z, -55, -610, 155, 110) * 14.5;
    // Mid-east terrace (~720m)
    h += gaussian(x, z, 210, -720, 160, 125) * 24.0;
    // Far western artillery ridge (~860m)
    h += gaussian(x, z, -240, -860, 190, 145) * 32.0;
    // Far central/eastern high escarpment (~960m - 1050m)
    h += gaussian(x, z, 40, -1010, 340, 145) * 40.0;

    // Flanking mountain walls far outside combat valley (framing the vista)
    const sideWall = Math.max(0, (Math.abs(x) - 520) / 560);
    h += sideWall * sideWall * 115.0;

    // Distant northern mountain backstop beyond 1120m
    if (z < -1080) {
      const back = (-1080 - z) / 280;
      h += back * back * 145.0;
    }

    // Gentle southern rise behind spawn
    if (z > 190) {
      const south = (z - 190) / 360;
      h += south * south * 72.0;
    }

    return h;
  }

  function getNormal(x, z, target) {
    const eps = 1.25;
    const hL = getHeight(x - eps, z);
    const hR = getHeight(x + eps, z);
    const hD = getHeight(x, z - eps);
    const hU = getHeight(x, z + eps);
    const out = target || new THREE.Vector3();
    return out.set(hL - hR, 2 * eps, hD - hU).normalize();
  }

  /**
   * Raymarch heightfield intersection for laser rangefinder & sightline checks.
   * Returns { hit: boolean, point: THREE.Vector3, distance: number }
   */
  function raycastTerrain(origin, dir, maxDist) {
    const limit = maxDist || 2200;
    let t = 1.5;
    let prevT = 0;
    let prevDiff = origin.y - getHeight(origin.x, origin.z);

    // Adaptive step: fine near tank, coarser at extreme range
    while (t <= limit) {
      const px = origin.x + dir.x * t;
      const py = origin.y + dir.y * t;
      const pz = origin.z + dir.z * t;
      const diff = py - getHeight(px, pz);

      if (diff <= 0) {
        // Binary refine for sub-decimeter accuracy
        let lo = prevT;
        let hi = t;
        for (let i = 0; i < 8; i++) {
          const mid = (lo + hi) * 0.5;
          const mx = origin.x + dir.x * mid;
          const my = origin.y + dir.y * mid;
          const mz = origin.z + dir.z * mid;
          if (my - getHeight(mx, mz) <= 0) {
            hi = mid;
          } else {
            lo = mid;
          }
        }
        const hitT = (lo + hi) * 0.5;
        const hx = origin.x + dir.x * hitT;
        const hz = origin.z + dir.z * hitT;
        return {
          hit: true,
          distance: hitT,
          point: new THREE.Vector3(hx, getHeight(hx, hz), hz)
        };
      }

      prevT = t;
      prevDiff = diff;
      const step = Math.max(1.5, Math.min(10.0, diff * 0.35 + t * 0.008));
      t += step;
    }

    return { hit: false, distance: limit, point: null };
  }

  function createTerrainTextures() {
    const size = 512;
    const colCanvas = document.createElement('canvas');
    colCanvas.width = size;
    colCanvas.height = size;
    const ctx = colCanvas.getContext('2d');

    ctx.fillStyle = '#8b9182';
    ctx.fillRect(0, 0, size, size);

    const rng = seededRandom(4207);
    // Layered organic grain / grass / rock mottling
    for (let i = 0; i < 14000; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 1 + rng() * 5.5;
      const v = Math.floor(110 + rng() * 56);
      const g = Math.min(255, v + Math.floor((rng() - 0.35) * 18));
      const b = Math.max(0, v - Math.floor(rng() * 18));
      ctx.fillStyle = `rgba(${v},${g},${b},${0.08 + rng() * 0.16})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle stratified striations
    for (let i = 0; i < 450; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const w = 8 + rng() * 26;
      const h = 1 + rng() * 2.5;
      const shade = rng() > 0.5 ? 255 : 40;
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.05)`;
      ctx.fillRect(x, y, w, h);
    }

    const map = new THREE.CanvasTexture(colCanvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(95, 95);
    map.anisotropy = 8;

    return { map };
  }

  function createRangeSignTexture(label) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#14191e';
    ctx.fillRect(0, 0, 256, 128);

    // High-vis range border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 112);

    // Top hazard bar
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(14, 14, 228, 18);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 58px "Chakra Petch", "Segoe UI", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 78);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  function buildRangeMarkers(scene) {
    const group = new THREE.Group();
    const distances = [200, 400, 600, 800, 1000];
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x3b4248,
      roughness: 0.75,
      metalness: 0.35
    });

    distances.forEach((dist) => {
      const lateral = 95 + dist * 0.16;
      [-lateral, lateral].forEach((xPos) => {
        const zPos = -dist;
        const yPos = getHeight(xPos, zPos);

        const marker = new THREE.Group();
        marker.position.set(xPos, yPos, zPos);

        // Scale up board slightly with distance so range markers stay legible
        const s = 1.0 + (dist / 1000) * 0.9;
        const boardW = 7.5 * s;
        const boardH = 3.75 * s;
        const postH = 3.2 * s;

        const postGeo = new THREE.CylinderGeometry(0.22 * s, 0.28 * s, postH + boardH * 0.5, 6);
        const p1 = new THREE.Mesh(postGeo, postMat);
        p1.position.set(-boardW * 0.36, (postH + boardH * 0.5) * 0.5 - 0.5, 0);
        const p2 = p1.clone();
        p2.position.x = boardW * 0.36;
        marker.add(p1, p2);

        const tex = createRangeSignTexture(dist + 'm');
        const boardMat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.55,
          metalness: 0.15
        });
        const board = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.35 * s), boardMat);
        board.position.y = postH + boardH * 0.45;
        board.castShadow = false;
        marker.add(board);

        // Angle slightly inward toward player plateau
        marker.lookAt(0, yPos + postH, 0);
        group.add(marker);
      });
    });

    scene.add(group);
    return group;
  }

  function buildScenery(scene) {
    const rng = seededRandom(9001);

    // Instanced highland pines & scrub rocks — carefully placed outside central sightlines
    const treeCount = 460;
    const rockCount = 260;

    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.58, 4.2, 6);
    trunkGeo.translate(0, 2.1, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.95 });

    const foliageGeo = new THREE.ConeGeometry(2.8, 9.5, 7);
    foliageGeo.translate(0, 7.2, 0);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f4b32, roughness: 0.88 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const foliages = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCount);

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let placed = 0;
    let attempts = 0;

    while (placed < treeCount && attempts < 4500) {
      attempts++;
      const x = (rng() - 0.5) * 1950;
      const z = -1120 + rng() * 1450;

      // Keep spawn plateau clear
      if (x * x + z * z < 85 * 85) continue;

      // Keep central firing corridors clear so distant targets aren't unfairly hidden behind trees
      if (z < -110 && z > -1060) {
        const corridorHalf = 115 + (-z) * 0.24;
        if (Math.abs(x) < corridorHalf && rng() < 0.86) continue;
      }

      const y = getHeight(x, z);
      const n = getNormal(x, z);
      if (n.y < 0.82) continue; // Don't grow trees on sheer rock cliffs

      const sc = 0.72 + rng() * 0.95;
      dummy.position.set(x, y - 0.35, z);
      dummy.rotation.set((rng() - 0.5) * 0.08, rng() * Math.PI * 2, (rng() - 0.5) * 0.08);
      dummy.scale.set(sc, sc * (0.85 + rng() * 0.4), sc);
      dummy.updateMatrix();

      trunks.setMatrixAt(placed, dummy.matrix);
      foliages.setMatrixAt(placed, dummy.matrix);

      // Subtle foliage shade variation
      color.setHSL(0.31 + (rng() - 0.5) * 0.05, 0.28 + rng() * 0.12, 0.19 + rng() * 0.09);
      foliages.setColorAt(placed, color);
      placed++;
    }
    trunks.count = placed;
    foliages.count = placed;
    trunks.instanceMatrix.needsUpdate = true;
    foliages.instanceMatrix.needsUpdate = true;
    if (foliages.instanceColor) foliages.instanceColor.needsUpdate = true;
    scene.add(trunks, foliages);

    // Scattered granite boulders
    const rockGeo = new THREE.DodecahedronGeometry(1.8, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x6f6e68,
      roughness: 0.92,
      flatShading: true
    });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    let rPlaced = 0;
    for (let i = 0; i < rockCount * 3 && rPlaced < rockCount; i++) {
      const x = (rng() - 0.5) * 1800;
      const z = -1100 + rng() * 1400;
      if (x * x + z * z < 55 * 55) continue;
      const y = getHeight(x, z);
      const sx = 0.8 + rng() * 2.6;
      const sy = 0.5 + rng() * 1.6;
      const sz = 0.8 + rng() * 2.5;
      dummy.position.set(x, y + sy * 0.25, z);
      dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      rocks.setMatrixAt(rPlaced, dummy.matrix);
      rPlaced++;
    }
    rocks.count = rPlaced;
    rocks.instanceMatrix.needsUpdate = true;
    scene.add(rocks);

    // Subtle distance contour lines painted on valley floor every 200m (artillery proving ground berms)
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xd6c7a3,
      transparent: true,
      opacity: 0.22
    });
    [200, 400, 600, 800, 1000].forEach((dist) => {
      const pts = [];
      const halfSpan = 85 + dist * 0.16;
      for (let i = 0; i <= 40; i++) {
        const frac = i / 40;
        const x = -halfSpan + frac * halfSpan * 2;
        const z = -dist;
        pts.push(new THREE.Vector3(x, getHeight(x, z) + 0.18, z));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      scene.add(new THREE.Line(geo, lineMat));
    });
  }

  function buildSkyAndLighting(scene) {
    // Crisp high-altitude atmospheric gradient sky dome
    const skyGeo = new THREE.SphereGeometry(2800, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x274c77) },
        midColor: { value: new THREE.Color(0x6d98ba) },
        horizonColor: { value: new THREE.Color(0xc9d7df) },
        sunDir: { value: new THREE.Vector3(0.58, 0.42, -0.69).normalize() }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
          col = mix(col, topColor, smoothstep(0.18, 0.85, h));
          float sunDot = max(dot(dir, sunDir), 0.0);
          col += vec3(1.0, 0.92, 0.75) * pow(sunDot, 12.0) * 0.22;
          col += vec3(1.0, 0.98, 0.92) * smoothstep(0.9992, 0.9997, sunDot) * 1.4;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // Distance atmospheric haze (tuned so 1000m targets remain sharp inside optics)
    scene.fog = new THREE.FogExp2(0xc4d3dc, 0.00042);

    // Hemisphere sky/ground ambient bounce
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x5c5340, 0.78);
    scene.add(hemi);

    // Crisp afternoon directional sun (tracks tank for local high-res shadows)
    const sun = new THREE.DirectionalLight(0xfff4df, 1.35);
    sun.position.set(160, 145, -180);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 420;
    const d = 55;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    scene.add(sun.target);

    return { skyMesh, sun, hemi };
  }

  function createTerrain(scene) {
    const geo = new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const count = pos.count;
    const colors = new Float32Array(count * 3);

    const cLowGrass = new THREE.Color(0x4f633c);
    const cMidSteppe = new THREE.Color(0x6c7449);
    const cDryRidge = new THREE.Color(0x887f5c);
    const cRock = new THREE.Color(0x63605b);
    const cDirt = new THREE.Color(0x7c6a51);
    const tmp = new THREE.Color();
    const norm = new THREE.Vector3();

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getHeight(x, z);
      pos.setY(i, y);

      getNormal(x, z, norm);
      const slope = 1.0 - norm.y;
      const micro = smoothNoise(x * 0.025, z * 0.025);

      // Height-based biome blend
      if (y < 14) {
        tmp.copy(cLowGrass).lerp(cMidSteppe, Math.max(0, y / 14));
      } else if (y < 42) {
        tmp.copy(cMidSteppe).lerp(cDryRidge, (y - 14) / 28);
      } else {
        tmp.copy(cDryRidge).lerp(cRock, Math.min(1, (y - 42) / 55));
      }

      // Exposed rock on steeper slopes
      if (slope > 0.08) {
        tmp.lerp(cRock, Math.min(1, (slope - 0.08) * 5.2));
      }

      // Proving-ground compacted dirt road on the firing plateau
      const plateauRoad = Math.exp(-Math.pow((z - 0) / 14, 2)) * Math.exp(-Math.pow(x / 170, 2));
      if (plateauRoad > 0.15) {
        tmp.lerp(cDirt, Math.min(0.75, plateauRoad * 0.85));
      }

      // Organic micro tint
      const shade = 0.88 + micro * 0.24;
      colors[i * 3] = tmp.r * shade;
      colors[i * 3 + 1] = tmp.g * shade;
      colors[i * 3 + 2] = tmp.b * shade;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const { map } = createTerrainTextures();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map,
      roughness: 0.94,
      metalness: 0.03
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    scene.add(mesh);

    const env = buildSkyAndLighting(scene);
    const rangeMarkers = buildRangeMarkers(scene);
    buildScenery(scene);

    return {
      mesh,
      env,
      rangeMarkers,
      MAP_SIZE,
      MAP_HALF,
      getHeight,
      getNormal,
      raycastTerrain,
      updateSunForPosition(posVec) {
        // Keep shadow frustum centered around player's tank for razor-sharp local shadows
        env.sun.position.set(posVec.x + 120, posVec.y + 135, posVec.z - 140);
        env.sun.target.position.copy(posVec);
        env.sun.target.updateMatrixWorld();
      }
    };
  }

  TankSim.Terrain = {
    MAP_SIZE,
    MAP_HALF,
    getHeight,
    getNormal,
    raycastTerrain,
    createTerrain
  };
})(window);
