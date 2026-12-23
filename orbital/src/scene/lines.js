import * as THREE from 'three';

/** A line of constant pixel width with a bright head and a fading tail. */
export function lineGeometry(points, closed = false) {
  const n = points.length;
  const pos = [], tan = [], side = [], s = [], index = [];
  const t = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = points[closed ? (i - 1 + n - 1) % (n - 1) : Math.max(i - 1, 0)];
    const b = points[closed ? (i + 1) % (n - 1) : Math.min(i + 1, n - 1)];
    t.copy(b).sub(a).normalize();
    for (const k of [-1, 1]) {
      pos.push(points[i].x, points[i].y, points[i].z);
      tan.push(t.x, t.y, t.z);
      side.push(k);
      s.push(i / (n - 1));
    }
    if (i < n - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTan', new THREE.Float32BufferAttribute(tan, 3));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1));
  g.setIndex(index);
  return g;
}

export const lineRes = { value: new THREE.Vector2(1280, 720) };

export function lineMaterial({ width = 1.2, base = 0.25, glow = 0.8, tail = 7, loop = true, color = 0xdcecf6, head = 0x53e5ff, dash = 0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRes: lineRes,
      uWidth: { value: width }, uBase: { value: base }, uGlow: { value: glow }, uTail: { value: tail },
      uHead: { value: 0 }, uLoop: { value: loop ? 1 : 0 }, uShow: { value: 1 }, uDash: { value: dash },
      uColor: { value: new THREE.Color(color).convertLinearToSRGB() },
      uHeadColor: { value: new THREE.Color(head).convertLinearToSRGB() },
      uFade: { value: new THREE.Vector2(1e4, 1e5) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aTan; attribute float aSide; attribute float aS;
      uniform vec2 uRes; uniform float uWidth;
      varying float vS; varying float vSide; varying float vDist;
      void main(){
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vec3 t = (modelViewMatrix * vec4(aTan, 0.0)).xyz;
        vec2 d = vec2(t.x * -p.z + p.x * t.z, t.y * -p.z + p.y * t.z);
        d = length(d) < 1e-6 ? vec2(1.0, 0.0) : normalize(d);
        vec4 c = projectionMatrix * p;
        c.xy += vec2(-d.y, d.x) * aSide * (uWidth + 1.0) / uRes * c.w;
        gl_Position = c;
        vS = aS; vSide = aSide * (uWidth + 1.0); vDist = -p.z;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uWidth, uBase, uGlow, uTail, uHead, uLoop, uShow, uDash;
      uniform vec3 uColor, uHeadColor; uniform vec2 uFade;
      varying float vS; varying float vSide; varying float vDist;
      void main(){
        float back = uHead - vS;
        if (uLoop > 0.5) back = fract(back);
        float tail = back < 0.0 ? 0.0 : exp(-back * uTail);
        float a = uBase + uGlow * tail;
        if (uDash > 0.0) a *= smoothstep(0.42, 0.5, abs(fract(vS * uDash) - 0.5) + 0.22);
        a *= 1.0 - smoothstep(uWidth - 0.4, uWidth + 1.0, abs(vSide));
        a *= 1.0 - smoothstep(uFade.x, uFade.y, vDist);
        gl_FragColor = vec4(mix(uColor, uHeadColor, clamp(tail * 1.4, 0.0, 1.0)), a * uShow);
      }`,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
}

/** Small round lights: spacecraft on their paths. */
export function dotsMaterial(size = 7, color = 0xeaf6ff) {
  return new THREE.ShaderMaterial({
    uniforms: { uPx: { value: 1 }, uSize: { value: size }, uShow: { value: 1 }, uColor: { value: new THREE.Color(color).convertLinearToSRGB() } },
    vertexShader: /* glsl */ `
      uniform float uPx, uSize;
      void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = uSize * uPx; }`,
    fragmentShader: /* glsl */ `
      uniform float uShow; uniform vec3 uColor;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.34, 0.5, d)) + 0.28 * exp(-d * d * 4.0);
        gl_FragColor = vec4(uColor, clamp(a, 0.0, 1.0) * uShow);
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}
