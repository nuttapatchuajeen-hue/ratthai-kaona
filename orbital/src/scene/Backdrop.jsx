import { useMemo } from 'react';
import * as THREE from 'three';
import { rig } from '../lib/rig.js';
import { seeded } from '../lib/geo.js';

// The galaxy's plane, tilted so it crosses the frame on a diagonal.
export const galaxyTurn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.62, 2.35, -0.95));

function starColour(k, out) {
  // rough black-body colours, 0 = cool, 1 = hot
  if (k < 0.35) return out.setRGB(1.0, 0.72 + k * 0.5, 0.46 + k * 0.9);
  if (k < 0.65) return out.setRGB(1.0, 0.95, 0.88);
  return out.setRGB(0.78, 0.87, 1.0);
}

function buildStars(count) {
  const rnd = seeded(20411);
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count);
  const v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const inPlane = rnd() < 0.46;
    const lon = rnd() * Math.PI * 2;
    let y;
    if (inPlane) {
      const g = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
      y = Math.sin(g * 0.13);
    } else y = rnd() * 2 - 1;
    const r = Math.sqrt(1 - y * y);
    v.set(r * Math.cos(lon), y, r * Math.sin(lon)).applyQuaternion(galaxyTurn);
    pos.set([v.x, v.y, v.z], i * 3);
    // few bright stars, very many faint ones
    const flux = Math.min(0.15 * Math.pow(1 - rnd(), -0.62), 5);
    starColour(rnd(), c);
    const b = Math.min(flux, 1);
    col.set([c.r * b, c.g * b, c.b * b], i * 3);
    size[i] = 1.25 + Math.min(Math.sqrt(flux) * 1.25, 2.6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  return g;
}

export function Backdrop({ small }) {
  const { stars, starMat, galaxyMat, dome } = useMemo(() => {
    const starMat = new THREE.ShaderMaterial({
      uniforms: { uPx: { value: 1 }, uGain: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aColor; attribute float aSize; uniform float uPx; varying vec3 vC;
        void main(){
          vC = aColor;
          vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
          gl_Position = p.xyww;
          gl_PointSize = aSize * uPx;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; uniform float uGain;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = exp(-d * d * 3.2) * (1.0 - smoothstep(0.8, 1.0, d));
          gl_FragColor = vec4(vC * a * uGain, 1.0);
        }`,
      // drawn after the solid objects and as far away as possible, so worlds, ship and rocks hide the stars behind them
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const galaxyMat = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: null }, uTurn: { value: new THREE.Matrix3() }, uGain: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vD;
        void main(){ vD = position; gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0)).xyww; }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tMap; uniform mat3 uTurn; uniform float uGain; varying vec3 vD;
        void main(){
          vec3 q = uTurn * normalize(vD);
          vec2 uv = vec2(atan(-q.z, q.x) / 6.2831853 + 0.5, asin(clamp(q.y, -1.0, 1.0)) / 3.14159265 + 0.5);
          vec3 c = textureLod(tMap, uv, 0.0).rgb;
          float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          gl_FragColor = vec4(vec3(0.0078, 0.0235, 0.0667) + c * uGain + (n - 0.5) / 255.0, 1.0);
        }`,
      side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false,
    });
    const inv = galaxyTurn.clone().invert();
    galaxyMat.uniforms.uTurn.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(inv));
    return { stars: buildStars(small ? 3200 : 6400), starMat, galaxyMat, dome: new THREE.SphereGeometry(1, 48, 32) };
  }, [small]);

  return (
    <>
      <mesh geometry={dome} material={galaxyMat} frustumCulled={false} renderOrder={-10}
        ref={() => { rig.obj.galaxy = galaxyMat; }} />
      <points geometry={stars} material={starMat} frustumCulled={false} renderOrder={-9}
        ref={() => { rig.obj.stars = starMat; }} />
    </>
  );
}

/** The star itself. Its glare is drawn over everything, so the Director dims it as a planet covers the disc. */
export function Sun() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uShow: { value: 0 }, uTint: { value: new THREE.Color(1, 0.96, 0.9) } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uShow; uniform vec3 uTint;
      void main(){
        float d = length(vUv);
        float disc = 1.0 - smoothstep(0.020, 0.030, d);
        float glare = 0.0042 / (d * d + 0.0032) * (1.0 - smoothstep(0.30, 1.0, d));
        vec3 c = vec3(disc * 1.2) + uTint * glare;
        float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        gl_FragColor = vec4(max(c * uShow + (n - 0.5) / 255.0, 0.0), 1.0); // the noise hides banding in the glare
      }`,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }), []);
  return (
    <mesh material={mat} frustumCulled={false} renderOrder={20} ref={(m) => { rig.obj.sun = m; }}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
