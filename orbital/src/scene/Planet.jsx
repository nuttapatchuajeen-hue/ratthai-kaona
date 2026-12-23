import { useMemo } from 'react';
import * as THREE from 'three';
import { rig } from '../lib/rig.js';
import { surfaceVert, surfaceFrag, skyFrag } from './planetShaders.js';

// Two weights of each sphere: a world inside a headline O is only thirty pixels wide.
const ball = new THREE.SphereGeometry(1, 160, 96), bead = new THREE.SphereGeometry(1, 48, 32);

const AIR = {
  earth: {
    kind: 0, gas: [0.044, 0.102, 0.245], dust: [0.010, 0.010, 0.010], g: 0.76, h: 0.0080, top: 1.055,
    sun: [1.0, 0.97, 0.92], power: 11, bump: 0.0105, texel: 1 / 4096,
  },
  mars: {
    kind: 1, gas: [0.020, 0.017, 0.014], dust: [0.085, 0.060, 0.036], g: 0.62, h: 0.0068, top: 1.045,
    sun: [1.0, 0.96, 0.90], power: 10.5, bump: 0.017, texel: 1 / 2048,
  },
  aubade: {
    kind: 2, gas: [0.085, 0.088, 0.150], dust: [0.026, 0.018, 0.015], g: 0.72, h: 0.0100, top: 1.068,
    sun: [1.0, 0.82, 0.66], power: 12.5, bump: 0.020, texel: 1 / 2048,
  },
};

const blank = new THREE.DataTexture(new Uint8Array([10, 14, 22, 255]), 1, 1);
blank.needsUpdate = true;

export function Planet({ id }) {
  const parts = useMemo(() => {
    const a = AIR[id];
    const shared = {
      uSun: { value: new THREE.Vector3(0, 0, 1) },
      uSunCol: { value: new THREE.Color(...a.sun) },
      uGas: { value: new THREE.Vector3(...a.gas) },
      uDust: { value: new THREE.Vector3(...a.dust) },
      uG: { value: a.g },
      uH: { value: a.h },
      uTop: { value: a.top },
      uAir: { value: 1 },
      uPower: { value: a.power },
      uCam: { value: new THREE.Vector3(0, 0, 5) },
    };
    const uniforms = {
      ...shared,
      uToBody: { value: new THREE.Matrix3() },
      tDay: { value: blank }, tPack: { value: blank }, tNight: { value: blank },
      uBump: { value: a.bump },
      uCloud: { value: 0 },
      uTexel: { value: a.texel },
      uTime: { value: 0 },
      uGrid: { value: 0 },
      uAim: { value: new THREE.Vector4(1, 0, 0, 0) },
      uAimLL: { value: new THREE.Vector2() },
    };
    const surface = new THREE.ShaderMaterial({
      defines: { KIND: a.kind }, uniforms, vertexShader: surfaceVert, fragmentShader: surfaceFrag,
    });
    const sky = new THREE.ShaderMaterial({
      uniforms: shared, vertexShader: surfaceVert, fragmentShader: skyFrag,
      side: THREE.BackSide, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const ground = new THREE.Mesh(ball, surface), air = new THREE.Mesh(new THREE.SphereGeometry(a.top, 160, 80), sky);
    const shell = air.geometry, shellBead = new THREE.SphereGeometry(a.top, 48, 32);
    air.renderOrder = 3;
    const setTiny = (tiny) => { ground.geometry = tiny ? bead : ball; air.geometry = tiny ? shellBead : shell; };
    return { uniforms, ground, air, setTiny };
  }, [id]);

  return (
    <group
      visible={false}
      ref={(group) => { rig.obj[id] = group ? { group, uniforms: parts.uniforms, setTiny: parts.setTiny } : null; }}
    >
      <primitive object={parts.ground} />
      <primitive object={parts.air} />
    </group>
  );
}
