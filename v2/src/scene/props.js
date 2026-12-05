import * as THREE from 'three';
import { GROUND_Y } from './layout.js';
import { box, cylinderBetween, markShadow, contactShadow } from './geom.js';

function makeBench(M) {
  const group = new THREE.Group();
  const steel = M.steel;
  const seatY = 0.46;
  const slatMat = M.wood;
  for (let i = 0; i < 4; i += 1) {
    const slat = box(1.92, 0.035, 0.105, slatMat);
    slat.position.set(0, seatY, -0.18 + i * 0.12);
    group.add(slat);
  }
  for (let i = 0; i < 3; i += 1) {
    const slat = box(1.92, 0.1, 0.035, slatMat);
    slat.position.set(0, 0.66 + i * 0.14, -0.26 - i * 0.03);
    slat.rotation.x = -0.1;
    group.add(slat);
  }
  [-0.84, 0.84].forEach((x) => {
    const leg = box(0.06, seatY, 0.06, steel);
    leg.position.set(x, seatY / 2, 0.19);
    group.add(leg);
    const legBack = box(0.06, seatY, 0.06, steel);
    legBack.position.set(x, seatY / 2, -0.23);
    group.add(legBack);
    const seatRail = box(0.055, 0.055, 0.48, steel);
    seatRail.position.set(x, seatY - 0.03, -0.015);
    group.add(seatRail);
    const backPost = box(0.055, 0.62, 0.055, steel);
    backPost.position.set(x, 0.72, -0.29);
    backPost.rotation.x = -0.1;
    group.add(backPost);
    const arm = box(0.055, 0.05, 0.5, steel);
    arm.position.set(x, 0.83, -0.02);
    group.add(arm);
    const armPost = box(0.05, 0.36, 0.05, steel);
    armPost.position.set(x, 0.64, 0.2);
    group.add(armPost);
  });
  const midSupport = box(0.05, 0.42, 0.42, steel);
  midSupport.position.set(0, 0.23, -0.02);
  group.add(midSupport);
  const shadow = contactShadow(M.contactMat, 2.4, 1.05, 0.5);
  shadow.position.y = 0.008;
  group.add(shadow);
  return group;
}

function makeBike(M) {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x6d8490,
    metalness: 0.65,
    roughness: 0.34,
    envMapIntensity: 1.1,
  });
  const wheelGeo = new THREE.TorusGeometry(0.3, 0.022, 5, 20);
  [-0.52, 0.52].forEach((z) => {
    const wheel = new THREE.Mesh(wheelGeo, M.tyre);
    wheel.position.set(0, 0.3, z);
    wheel.rotation.y = Math.PI / 2;
    wheel.castShadow = true;
    group.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.007, 4, 20), M.steel);
    rim.position.copy(wheel.position);
    rim.rotation.y = Math.PI / 2;
    group.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8), M.steel);
    hub.position.copy(wheel.position);
    hub.rotation.z = Math.PI / 2;
    group.add(hub);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const p1 = new THREE.Vector3(0, 0.3 + Math.cos(a) * 0.25, z + Math.sin(a) * 0.25);
      const p2 = new THREE.Vector3(0, 0.3 + Math.cos(a + 0.4) * 0.03, z + Math.sin(a + 0.4) * 0.03);
      group.add(cylinderBetween(p1, p2, 0.004, M.steel, 3));
    }
  });
  const rear = new THREE.Vector3(0, 0.3, -0.52);
  const front = new THREE.Vector3(0, 0.3, 0.52);
  const crank = new THREE.Vector3(0, 0.35, -0.08);
  const seat = new THREE.Vector3(0, 0.72, -0.26);
  const head = new THREE.Vector3(0, 0.66, 0.32);
  const tubes = [
    [crank, rear],
    [crank, seat],
    [seat, rear],
    [seat, head],
    [head, front],
    [crank, head],
  ];
  tubes.forEach(([a, b]) => group.add(cylinderBetween(a, b, 0.018, frameMat, 5)));
  group.add(cylinderBetween(new THREE.Vector3(0, 0.72, -0.26), new THREE.Vector3(0, 0.87, -0.3), 0.013, M.steel, 5));
  const saddle = box(0.13, 0.045, 0.26, M.tyre);
  saddle.position.set(0, 0.88, -0.31);
  group.add(saddle);
  const bar = box(0.38, 0.025, 0.025, M.steel);
  bar.position.set(0, 0.86, 0.34);
  group.add(bar);
  const stem = cylinderBetween(new THREE.Vector3(0, 0.67, 0.33), new THREE.Vector3(0, 0.86, 0.34), 0.012, M.steel, 5);
  group.add(stem);
  const crankDisc = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 4, 16), M.steel);
  crankDisc.position.set(0, 0.35, -0.08);
  crankDisc.rotation.y = Math.PI / 2;
  group.add(crankDisc);
  const pedal1 = box(0.16, 0.02, 0.05, M.tyre);
  pedal1.position.set(0, 0.27, 0.03);
  group.add(pedal1);
  const pedal2 = pedal1.clone();
  pedal2.position.set(0, 0.43, -0.19);
  group.add(pedal2);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.014, 4, 18, Math.PI * 0.85), frameMat);
  guard.position.set(0, 0.42, -0.42);
  guard.rotation.y = Math.PI / 2;
  group.add(guard);

  group.position.set(2.53, 0.024, -3.22);
  group.rotation.z = 0.14;
  group.rotation.y = 0.025;

  const holder = new THREE.Group();
  const shadow = contactShadow(M.contactMat, 1.0, 1.55, 0.5);
  shadow.position.set(0, 0.008, 0);
  holder.add(shadow);
  holder.add(group);
  return holder;
}

function makePlant(M, height = 1) {
  const group = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.115, 0.28, 12), M.terracotta);
  pot.position.y = 0.14;
  pot.castShadow = true;
  group.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 4, 14), M.terracotta);
  rim.position.y = 0.28;
  rim.rotation.x = Math.PI / 2;
  group.add(rim);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.145, 14), M.soil);
  soil.position.y = 0.279;
  soil.rotation.x = -Math.PI / 2;
  group.add(soil);
  const bush = new THREE.Group();
  const counts = height > 1.2 ? 7 : 5;
  for (let i = 0; i < counts; i += 1) {
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + Math.random() * 0.07, 0), i % 2 ? M.leaf : M.leafLight);
    blob.position.set((Math.random() - 0.5) * 0.28, 0.42 + Math.random() * 0.36 * height, (Math.random() - 0.5) * 0.28);
    blob.castShadow = true;
    bush.add(blob);
  }
  for (let i = 0; i < 5; i += 1) {
    const stemTop = new THREE.Vector3((Math.random() - 0.5) * 0.24, 0.7 + Math.random() * 0.25, (Math.random() - 0.5) * 0.24);
    const stem = cylinderBetween(new THREE.Vector3(stemTop.x * 0.2, 0.45, stemTop.z * 0.2), stemTop, 0.006, M.leaf, 4);
    bush.add(stem);
    const bloom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), M.flowerPuff);
    bloom.position.copy(stemTop);
    bush.add(bloom);
  }
  group.add(bush);
  const shadow = contactShadow(M.contactMat, 0.8, 0.8, 0.45);
  shadow.position.y = 0.006;
  group.add(shadow);
  return group;
}

function makePosterTexture(variant) {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 440;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = variant === 0 ? '#f4ecdd' : '#eee7da';
  ctx.fillRect(0, 0, 320, 440);
  ctx.strokeStyle = variant === 0 ? '#7863a8' : '#7c6a5c';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 288, 408);
  ctx.strokeStyle = variant === 0 ? '#6c589c' : '#8a6a58';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(78, 330);
  ctx.bezierCurveTo(120, 280, 140, 210, 188, 130);
  ctx.stroke();
  ctx.lineWidth = 2;
  [
    [102, 292, 146, 250],
    [120, 254, 170, 218],
    [144, 214, 196, 186],
    [166, 176, 216, 150],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2 - 13, (y1 + y2) / 2 + 10, x2, y2);
    ctx.stroke();
  });
  const colors = variant === 0 ? ['#7a64bb', '#9680d3', '#b3a0e8', '#cbbcf4'] : ['#8d6d9e', '#a987b2', '#c0a3c7'];
  for (let i = 0; i < 44; i += 1) {
    const t = i / 44;
    const x = 100 + t * 118 + Math.sin(i * 2.2) * 38;
    const y = 300 - t * 188 + Math.cos(i * 1.7) * 24;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, y, 5 + (i % 4) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = variant === 0 ? '#3d3548' : '#4b403a';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText(variant === 0 ? 'JACARANDA' : 'SPRING', 40, 78);
  ctx.font = '400 13px Georgia, serif';
  ctx.fillText(variant === 0 ? 'IN BLOOM · SYDNEY' : 'STREET NOTES · 24', 40, 100);
  ctx.fillStyle = 'rgba(72,60,92,0.5)';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(40, 368 + i * 10, 110 - i * 22, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makePoster(M, variant) {
  const group = new THREE.Group();
  const tex = makePosterTexture(variant);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.63), new THREE.MeshToonMaterial({ map: tex, gradientMap: M.g4 }));
  paper.position.z = 0.012;
  group.add(paper);
  const frameMat = M.trimShade;
  const bar = (w, h, x, y) => {
    const b = box(w, h, 0.024, frameMat);
    b.position.set(x, y, 0.003);
    group.add(b);
  };
  bar(0.54, 0.035, 0, 0.335);
  bar(0.54, 0.035, 0, -0.335);
  bar(0.035, 0.67, -0.27, 0);
  bar(0.035, 0.67, 0.27, 0);
  return group;
}

function makeNewsStand(M) {
  const group = new THREE.Group();
  const metal = M.iron;
  const body = box(0.44, 0.88, 0.3, metal);
  body.position.y = 0.54;
  group.add(body);
  const top = box(0.5, 0.05, 0.36, metal);
  top.position.y = 1.01;
  group.add(top);
  const paperMat = M.paper;
  for (let i = 0; i < 3; i += 1) {
    const stack = box(0.33, 0.045, 0.24, paperMat);
    stack.position.set(0, 0.38 + i * 0.14, 0.025);
    stack.rotation.z = 0.03;
    group.add(stack);
    const fold = box(0.26, 0.006, 0.02, M.paperShade);
    fold.position.set(0, 0.407 + i * 0.14, 0.13);
    group.add(fold);
  }
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 96;
  const ctx = signCanvas.getContext('2d');
  ctx.fillStyle = '#2f2b3c';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#d9c59d';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 240, 80);
  ctx.fillStyle = '#f2e5c8';
  ctx.font = '600 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE CORNER', 128, 58);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.135), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
  sign.position.set(0, 0.96, 0.153);
  group.add(sign);
  const shadow = contactShadow(M.contactMat, 0.8, 0.7, 0.45);
  shadow.position.y = 0.007;
  group.add(shadow);
  return group;
}

function makeLamp(M, { x, z, rotation = Math.PI, targetLocal, castShadow = false }) {
  const group = new THREE.Group();
  group.position.set(x, GROUND_Y, z);
  group.rotation.y = rotation;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.1, 10), M.lampMetal);
  base.position.y = 0.05;
  base.castShadow = true;
  group.add(base);
  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.12, 10), M.lampMetal);
  baseRing.position.y = 0.14;
  group.add(baseRing);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.8, 10), M.lampMetal);
  pole.position.y = 1.55;
  pole.castShadow = true;
  group.add(pole);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.09, 8), M.lampMetal);
  collar.position.y = 0.6;
  group.add(collar);
  const collarTop = collar.clone();
  collarTop.position.y = 2.86;
  group.add(collarTop);

  const armCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 2.78, 0),
    new THREE.Vector3(0.34, 3.3, 0),
    new THREE.Vector3(0.64, 3.12, 0),
  );
  const arm = markShadow(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.033, 6, false), M.lampMetal));
  group.add(arm);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.07, 8), M.lampMetal);
  cap.position.set(0.64, 3.16, 0);
  group.add(cap);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.175, 0.12, 8), M.lampMetal);
  shade.position.set(0.64, 3.1, 0);
  group.add(shade);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.085, 0.27, 6), M.lampGlass);
  glass.position.set(0.64, 2.94, 0);
  group.add(glass);
  const capBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.06, 6), M.lampMetal);
  capBottom.position.set(0.64, 2.77, 0);
  group.add(capBottom);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), M.lampMetal);
  finial.position.set(0.64, 2.73, 0);
  group.add(finial);

  const halo = new THREE.Sprite(M.halo.clone());
  halo.position.set(0.64, 2.94, 0);
  halo.scale.setScalar(2.4);
  halo.material.opacity = 0;
  group.add(halo);

  const light = new THREE.SpotLight(0xffb46a, 0, 14, 0.72, 0.65, 1.65);
  light.position.set(0.62, 3.0, 0);
  const target = new THREE.Object3D();
  target.position.copy(targetLocal);
  group.add(target);
  light.target = target;
  if (castShadow) {
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.camera.near = 0.4;
    light.shadow.camera.far = 14;
    light.shadow.bias = -0.0008;
    light.shadow.normalBias = 0.025;
    light.shadow.radius = 3;
  }
  light.visible = false;
  group.add(light);

  const shadow = contactShadow(M.contactMat, 0.9, 0.9, 0.5);
  shadow.position.y = 0.008;
  group.add(shadow);

  return { group, light, halo, glass };
}

export function createProps(M) {
  const group = new THREE.Group();

  const bench = makeBench(M);
  bench.position.set(-1.5, GROUND_Y, 2.38);
  group.add(bench);

  const bike = makeBike(M);
  bike.position.y = GROUND_Y;
  group.add(bike);

  const plant1 = makePlant(M, 1.2);
  plant1.position.set(-0.34, GROUND_Y, 2.4);
  group.add(plant1);
  const plant2 = makePlant(M, 1.45);
  plant2.position.set(2.62, GROUND_Y, -0.98);
  group.add(plant2);
  const poster1 = makePoster(M, 0);
  poster1.position.set(2.312, 2.0, -2.22);
  poster1.rotation.y = Math.PI / 2;
  group.add(poster1);
  const poster2 = makePoster(M, 1);
  poster2.position.set(2.312, 1.68, -2.82);
  poster2.rotation.y = Math.PI / 2;
  group.add(poster2);

  const stand = makeNewsStand(M);
  stand.position.set(2.5, GROUND_Y, -0.22);
  stand.rotation.y = Math.PI / 2;
  group.add(stand);

  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.015, 0.52), M.woodShade);
  mat.position.set(2.1, GROUND_Y + 0.225, 1.8);
  mat.rotation.y = Math.PI / 4;
  mat.receiveShadow = true;
  group.add(mat);

  const lampA = makeLamp(M, {
    x: -4.5,
    z: 3.08,
    rotation: Math.PI,
    targetLocal: new THREE.Vector3(1.36, 1.5, 0.5),
    castShadow: true,
  });
  group.add(lampA.group);

  const lampB = makeLamp(M, {
    x: 6.32,
    z: 2.0,
    rotation: Math.PI,
    targetLocal: new THREE.Vector3(1.62, 0.85, 0.4),
    castShadow: true,
  });
  group.add(lampB.group);

  return {
    group,
    lamps: [lampA, lampB],
    bench: {
      position: new THREE.Vector3(-1.5, GROUND_Y, 2.38),
      seatY: GROUND_Y + 0.48,
    },
  };
}
