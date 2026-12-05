import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createMaterials, createEnvironment } from './scene/materials.js';
import { createBackdrop } from './scene/backdrop.js';
import { createBase } from './scene/base.js';
import { createBuilding } from './scene/building.js';
import { createTrees, updateTrees } from './scene/trees.js';
import { createProps } from './scene/props.js';
import { createPetals } from './scene/petals.js';
import { Periods, PERIOD_LABELS } from './scene/periods.js';
import { CAMERA_HOME, GROUND_Y } from './scene/layout.js';

const canvas = document.querySelector('#scene');
const stage = document.querySelector('#stage');
const nowLabel = document.querySelector('#nowLabel');
const periodButtons = Array.from(document.querySelectorAll('[data-period]'));
const resetButton = document.querySelector('#reset');

const READOUTS = {
  day: 'DAYLIGHT · 15:40',
  dusk: 'GOLDEN HOUR · 18:10',
  night: 'NIGHT · 21:45',
};

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.environment = createEnvironment(renderer);
scene.environmentIntensity = 0.8;

const camera = new THREE.PerspectiveCamera(CAMERA_HOME.fov, 1, 0.1, 140);
camera.position.set(...CAMERA_HOME.position);

const controls = new OrbitControls(camera, canvas);
controls.target.set(...CAMERA_HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.rotateSpeed = 0.52;
controls.zoomSpeed = 0.68;
controls.enablePan = false;
controls.minDistance = 9.5;
controls.maxDistance = 36;
controls.minPolarAngle = 0.4;
controls.maxPolarAngle = Math.PI * 0.485;
controls.update();

const backdrop = createBackdrop();
scene.add(backdrop.mesh);

const hemi = new THREE.HemisphereLight(0xdce8f8, 0xc9bda8, 0.95);
const ambient = new THREE.AmbientLight(0xc6d2e6, 0.5);
const sun = new THREE.DirectionalLight(0xfff5e2, 2.7);
sun.position.set(12.5, 16.5, 10.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -11.5;
sun.shadow.camera.right = 11.5;
sun.shadow.camera.top = 11.5;
sun.shadow.camera.bottom = -11.5;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 48;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.022;
sun.shadow.radius = 2.4;
sun.target.position.set(-0.2, 1.5, -0.4);
const fill = new THREE.DirectionalLight(0xaebbd6, 0.42);
fill.position.set(-11, 7.5, -8);
scene.add(hemi, ambient, sun, sun.target, fill);

const M = createMaterials();

const base = createBase(M);
const building = createBuilding(M);
const treeSet = createTrees(M);
const props = createProps(M);
const petals = createPetals(M, treeSet.trees);

base.group.name = 'base';
building.group.name = 'building';
treeSet.group.name = 'trees';
props.group.name = 'props';
petals.group.name = 'petals';

scene.add(base.group, building.group, treeSet.group, props.group, petals.group);

const composer = new EffectComposer(renderer);
composer.renderTarget1.samples = 4;
composer.renderTarget2.samples = 4;
const renderPass = new RenderPass(scene, camera);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.12, 0.55, 0.92);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloom);
composer.addPass(outputPass);

const periods = new Periods({
  backdrop,
  lights: { sun, hemi, ambient, fill },
  materials: M,
  renderer,
  bloom,
  lamps: props.lamps,
  doorLight: building.doorLight,
  doorGlow: building.doorGlow,
  awningLight: building.awningLight,
  awningGlows: building.awningGlows,
});
periods.onChange = (mode) => {
  nowLabel.textContent = READOUTS[mode];
  document.body.dataset.period = mode;
};

function setPeriod(mode) {
  if (!PERIOD_LABELS[mode]) return;
  periods.setMode(mode);
  periodButtons.forEach((button) => {
    const active = button.dataset.period === mode;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

periodButtons.forEach((button) => {
  button.addEventListener('click', () => setPeriod(button.dataset.period));
});

const homeTarget = new THREE.Vector3(...CAMERA_HOME.target);
const homePosition = new THREE.Vector3(...CAMERA_HOME.position);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let cameraTween = null;
function tweenCamera(toPosition, toTarget, duration = 0.95, intro = false) {
  cameraTween = {
    fromPosition: camera.position.clone(),
    toPosition: toPosition.clone(),
    fromTarget: controls.target.clone(),
    toTarget: toTarget.clone(),
    t: 0,
    duration,
    intro,
  };
  controls.enabled = false;
  canvas.classList.add('is-moving');
}

function resetCamera() {
  tweenCamera(homePosition, homeTarget, 0.9);
}

resetButton.addEventListener('click', resetCamera);

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// intro: settle gently into the default three-quarter view
if (!reduceMotion) {
  const start = homePosition.clone().multiplyScalar(1.075);
  start.y += 1.7;
  camera.position.copy(start);
  tweenCamera(homePosition, homeTarget, 2.2, true);
}

// ---- interaction ----------------------------------------------------------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const canopySpheres = treeSet.trees.map(
  (tree) => new THREE.Sphere(
    new THREE.Vector3(tree.center.x, GROUND_Y + tree.height * 0.64, tree.center.z),
    tree.height * 0.38,
  ),
);
const sphereHit = new THREE.Vector3();
const pointerState = { down: false, x: 0, y: 0, time: 0, moved: false };

function pickCanopy(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  ndc.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(ndc, camera);
  let best = null;
  let bestIndex = -1;
  let bestDist = Infinity;
  canopySpheres.forEach((sphere, index) => {
    const hit = raycaster.ray.intersectSphere(sphere, sphereHit);
    if (hit) {
      const d = hit.distanceTo(raycaster.ray.origin);
      if (d < bestDist) {
        bestDist = d;
        best = hit.clone();
        bestIndex = index;
      }
    }
  });
  return best ? { point: best, index: bestIndex } : null;
}

canvas.addEventListener('pointerdown', (event) => {
  if (cameraTween) {
    cameraTween = null;
    controls.enabled = true;
    canvas.classList.remove('is-moving');
  }
  pointerState.down = true;
  pointerState.x = event.clientX;
  pointerState.y = event.clientY;
  pointerState.time = performance.now();
  pointerState.moved = false;
  canvas.classList.add('is-dragging');
});

window.addEventListener('pointermove', (event) => {
  if (pointerState.down) {
    const dx = event.clientX - pointerState.x;
    const dy = event.clientY - pointerState.y;
    if (dx * dx + dy * dy > 36) pointerState.moved = true;
    return;
  }
  const hit = pickCanopy(event.clientX, event.clientY);
  canvas.classList.toggle('is-hovering', Boolean(hit));
});

window.addEventListener('pointerup', (event) => {
  if (!pointerState.down) return;
  pointerState.down = false;
  canvas.classList.remove('is-dragging');
  const dt = performance.now() - pointerState.time;
  if (!pointerState.moved && dt < 650) {
    const hit = pickCanopy(event.clientX, event.clientY);
    if (hit) {
      petals.burst(hit.point, 96);
      const tree = treeSet.trees[hit.index];
      if (tree) tree.impulse = 0.0075;
    }
  }
});
window.addEventListener('pointercancel', () => {
  pointerState.down = false;
  canvas.classList.remove('is-dragging');
});

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLButtonElement) return;
  const key = event.key.toLowerCase();
  if (key === '1') setPeriod('day');
  else if (key === '2') setPeriod('dusk');
  else if (key === '3') setPeriod('night');
  else if (key === 'r') resetCamera();
});

// ---- resize ----------------------------------------------------------------
let viewportW = 1;
let viewportH = 1;
function resize() {
  const w = Math.max(1, stage.clientWidth);
  const h = Math.max(1, stage.clientHeight);
  viewportW = w;
  viewportH = h;
  const dpr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w / h < 0.92 ? 40 : CAMERA_HOME.fov;
  camera.updateProjectionMatrix();
  backdrop.setAspect(camera.aspect);
  bloom.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
}
const ro = new ResizeObserver(resize);
ro.observe(stage);
resize();

// ---- loop ------------------------------------------------------------------
const clock = new THREE.Clock();
let elapsed = 0;
let firstFrame = true;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  if (cameraTween) {
    cameraTween.t += dt / cameraTween.duration;
    const t = Math.min(1, cameraTween.t);
    const e = cameraTween.intro ? easeOut(t) : easeInOut(t);
    camera.position.lerpVectors(cameraTween.fromPosition, cameraTween.toPosition, e);
    controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, e);
    camera.lookAt(controls.target);
    if (t >= 1) {
      cameraTween = null;
      controls.enabled = true;
      controls.update();
      canvas.classList.remove('is-moving');
    }
  } else {
    controls.update();
  }

  updateTrees(treeSet.trees, elapsed, dt);
  petals.update(dt, elapsed);
  periods.step(dt);
  composer.render();

  if (firstFrame) {
    firstFrame = false;
    requestAnimationFrame(() => document.body.classList.add('is-ready'));
  }
}
animate();

document.body.dataset.period = 'day';
setPeriod('day');
periodButtons.forEach((button) => {
  const active = button.dataset.period === 'day';
  button.classList.toggle('is-active', active);
  button.setAttribute('aria-pressed', String(active));
});

window.__jacaranda = {
  THREE,
  scene,
  camera,
  controls,
  renderer,
  composer,
  periods,
  setPeriod,
  resetCamera,
  petals,
  trees: treeSet.trees,
  groups: { base: base.group, building: building.group, trees: treeSet.group, props: props.group, petals: petals.group },
  viewport: () => ({ w: viewportW, h: viewportH }),
};
