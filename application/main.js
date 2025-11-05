import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.168/build/three.module.js';
import { EffectComposer } from 'https://cdn.jsdelivr.net/npm/three@0.168/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://cdn.jsdelivr.net/npm/three@0.168/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://cdn.jsdelivr.net/npm/three@0.168/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'https://cdn.jsdelivr.net/npm/three@0.168/examples/jsm/postprocessing/ShaderPass.js';

const canvas = document.getElementById('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 300);
camera.position.z = 100;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 1.8, 0.6, 0.1);
composer.addPass(bloom);

const noisePass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float time;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 col = texture2D(tDiffuse, vUv);
      float n = hash(vUv * 80.0 + time * 8.0);
      gl_FragColor = vec4(col.rgb + n * 0.08, col.a);
    }
  `
});
composer.addPass(noisePass);

let PARTICLE_COUNT = 1_500_000;
const MAX_PARTICLES = 3_500_000;
let mesh;

function createParticles() {
  if (mesh) {
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }

  const geometry = new THREE.InstancedBufferGeometry();
  const base = new THREE.SphereGeometry(0.25, 6, 6);
  geometry.copy(base);

  const offsets = new Float32Array(PARTICLE_COUNT * 3);
  const speeds = new Float32Array(PARTICLE_COUNT);
  const phases = new Float32Array(PARTICLE_COUNT);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    const r = 45 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 2 - 1);

    offsets[i3]   = r * Math.sin(phi) * Math.cos(theta);
    offsets[i3+1] = r * Math.sin(phi) * Math.sin(theta);
    offsets[i3+2] = r * Math.cos(phi);

    speeds[i] = 0.6 + Math.random() * 1.2;
    phases[i] = Math.random() * Math.PI * 2;
  }

  geometry.setAttribute('offset', new THREE.InstancedBufferAttribute(offsets, 3));
  geometry.setAttribute('speed', new THREE.InstancedBufferAttribute(speeds, 1));
  geometry.setAttribute('phase', new THREE.InstancedBufferAttribute(phases, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      pointTexture: { value: new THREE.TextureLoader().load('https://threejs.org/examples/textures/sprites/disc.png') }
    },
    vertexShader: await fetch('shaders/particle.vert').then(r => r.text()),
    fragmentShader: await fetch('shaders/particle.frag').then(r => r.text()),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true
  });

  mesh = new THREE.InstancedMesh(geometry, material, PARTICLE_COUNT);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const dummy = new THREE.Object3D();
    dummy.position.set(0, 0, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  scene.add(mesh);

  document.getElementById('count').textContent = PARTICLE_COUNT.toLocaleString();
}

createParticles();

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (PARTICLE_COUNT >= MAX_PARTICLES) return;
  PARTICLE_COUNT = Math.min(PARTICLE_COUNT + 500_000, MAX_PARTICLES);
  createParticles();
});

let frames = 0, last = performance.now();
setInterval(() => {
  document.getElementById('fps').textContent = frames;
  frames = 0;
}, 1000);

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();
  mesh.material.uniforms.time.value = elapsed;
  noisePass.uniforms.time.value = elapsed;

  camera.position.x = Math.sin(elapsed * 0.2) * 110;
  camera.position.z = Math.cos(elapsed * 0.2) * 110;
  camera.lookAt(0, 0, 0);

  composer.render();
  frames++;
}
animate();

window.addEventListener('resize', () => {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
});