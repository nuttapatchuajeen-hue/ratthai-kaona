import * as THREE from 'three';
import { bakeVert, aubadeFrag, galaxyFrag } from './planetShaders.js';

const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

function draw(gl, target, fragmentShader) {
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: bakeVert, fragmentShader, depthTest: false, depthWrite: false,
  });
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(tri, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const before = gl.getRenderTarget();
  gl.setRenderTarget(target);
  gl.render(scene, new THREE.Camera());
  gl.setRenderTarget(before);
  material.dispose();
}

const common = {
  depthBuffer: false,
  magFilter: THREE.LinearFilter,
  wrapS: THREE.RepeatWrapping,
  wrapT: THREE.ClampToEdgeWrapping,
};

export function bakeAubade(gl, width) {
  const target = new THREE.WebGLRenderTarget(width, width / 2, {
    ...common, count: 3, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()),
  });
  draw(gl, target, aubadeFrag);
  const [day, pack, night] = target.textures;
  return { day, pack, night, target };
}

export function bakeGalaxy(gl) {
  const target = new THREE.WebGLRenderTarget(1024, 512, { ...common, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter });
  draw(gl, target, galaxyFrag);
  return target;
}
