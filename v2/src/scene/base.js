import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BASE_SIZE, BASE_HALF, GROUND_Y, TREES, LAYOUT } from './layout.js';
import { box, markShadow } from './geom.js';
import { cloneRepeating } from './materials.js';

function paverMaterial(M, w, d) {
  const map = cloneRepeating(M.paverTex, w / 1.15, d / 1.15, (w % 3) * 0.07, (d % 5) * 0.05);
  const mat = M.pavement.clone();
  mat.map = map;
  return mat;
}

function roadMaterial(M, w, d) {
  const map = cloneRepeating(M.roadTex, w / 2.4, d / 2.4, 0, 0);
  const mat = M.road.clone();
  mat.map = map;
  return mat;
}

function addSlab(group, M, w, d, x, z) {
  const mesh = markShadow(new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), paverMaterial(M, w, d)));
  mesh.position.set(x, 0.54, z);
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addRoad(group, M, w, d, x, z) {
  const mesh = markShadow(new THREE.Mesh(new THREE.BoxGeometry(w, 0.024, d), roadMaterial(M, w, d)));
  mesh.position.set(x, 0.508, z);
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addCurbLine(geos, from, to, alongX, centerOffset) {
  const total = Math.abs(to - from);
  const pieces = Math.max(1, Math.round(total / 0.86));
  const step = (to - from) / pieces;
  for (let i = 0; i < pieces; i += 1) {
    const a = from + step * i;
    const b = a + step;
    const mid = (a + b) / 2;
    const len = Math.abs(step) - 0.015;
    const g = new THREE.BoxGeometry(alongX ? len : 0.16, 0.078, alongX ? 0.16 : len);
    g.translate(alongX ? mid : centerOffset, 0.541, alongX ? centerOffset : mid);
    geos.push(g);
  }
}

function makePlaqueTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2b2640';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.strokeStyle = '#c9a76b';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 1000, 104);
  ctx.fillStyle = '#e2c38d';
  ctx.textAlign = 'center';
  ctx.font = '600 44px Georgia, "Times New Roman", serif';
  ctx.fillText('J A C A R A N D A   C O R N E R', 512, 64);
  ctx.fillStyle = 'rgba(224,197,150,0.72)';
  ctx.font = '400 22px Georgia, "Times New Roman", serif';
  ctx.fillText('SYDNEY  ·  33.8688° S   151.2093° E', 512, 99);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function addTreePits(group, M) {
  const bars = [];
  TREES.forEach((tree) => {
    const pit = 1.34;
    const frame = 0.11;
    const y = GROUND_Y;
    const frameMat = M.stone;
    [[0, pit / 2 - frame / 2, pit, frame], [0, -pit / 2 + frame / 2, pit, frame], [pit / 2 - frame / 2, 0, frame, pit], [-pit / 2 + frame / 2, 0, frame, pit]].forEach(([dx, dz, w, d]) => {
      const piece = box(w, 0.055, d, frameMat);
      piece.position.set(tree.x + dx, y + 0.02, tree.z + dz);
      group.add(piece);
    });

    const soil = new THREE.Mesh(new THREE.PlaneGeometry(pit - frame * 1.8, pit - frame * 1.8), M.soil);
    soil.rotation.x = -Math.PI / 2;
    soil.position.set(tree.x, y + 0.012, tree.z);
    soil.receiveShadow = true;
    group.add(soil);

    const inner = 1.08;
    const barCount = 7;
    for (let i = 0; i < barCount; i += 1) {
      const off = -inner / 2 + (inner / (barCount - 1)) * i;
      const gx = new THREE.BoxGeometry(inner, 0.02, 0.035);
      gx.translate(tree.x, y + 0.028, tree.z + off);
      bars.push(gx);
      const gz = new THREE.BoxGeometry(0.035, 0.02, inner);
      gz.translate(tree.x + off, y + 0.028, tree.z);
      bars.push(gz);
    }
  });
  const grate = markShadow(new THREE.Mesh(mergeGeometries(bars, false), M.iron));
  grate.castShadow = false;
  group.add(grate);
}

function addDrains(group, M) {
  const makeDrain = (x, z, rotated) => {
    const g = new THREE.Group();
    const plate = box(0.5, 0.018, 0.3, M.darkRecess);
    plate.position.y = GROUND_Y + 0.004;
    plate.castShadow = false;
    g.add(plate);
    for (let i = 0; i < 5; i += 1) {
      const slit = box(0.38, 0.012, 0.022, M.iron);
      slit.position.set(0, GROUND_Y + 0.018, -0.1 + i * 0.05);
      slit.castShadow = false;
      g.add(slit);
    }
    g.position.set(x, 0, z);
    if (rotated) g.rotation.y = Math.PI / 2;
    group.add(g);
  };
  makeDrain(-4.25, LAYOUT.streetFrontZ[0] - 0.11, false);
  makeDrain(LAYOUT.streetRightX[0] - 0.11, -3.35, true);
}

function addRoadDetails(group, M) {
  const dashes = [];
  const zLine = (LAYOUT.streetFrontZ[0] + LAYOUT.streetFrontZ[1]) / 2;
  for (let x = -6.6; x < 3.9; x += 1.5) {
    dashes.push({ w: 0.78, d: 0.11, x, z: zLine });
  }
  const xLine = (LAYOUT.streetRightX[0] + LAYOUT.streetRightX[1]) / 2;
  for (let z = -6.9; z < 3.2; z += 1.5) {
    dashes.push({ w: 0.11, d: 0.78, x: xLine, z });
  }
  dashes.forEach((d) => {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.d), M.paint);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(d.x, 0.5235, d.z);
    stripe.receiveShadow = true;
    group.add(stripe);
  });

  const manhole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.016, 22), M.iron);
  manhole.position.set(2.55, 0.526, 3.95);
  group.add(manhole);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 4, 24), M.lampMetal);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(2.55, 0.536, 3.95);
  group.add(ring);
}

function addPlaque(group) {
  const tex = makePlaqueTexture();
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.31), mat);
  plaque.position.set(-2.9, 0.255, BASE_HALF + 0.002);
  group.add(plaque);
}

export function createBase(M) {
  const group = new THREE.Group();

  const plinth = new RoundedBoxGeometry(BASE_SIZE + 0.3, 0.5, BASE_SIZE + 0.3, 4, 0.1);
  const base = markShadow(new THREE.Mesh(plinth, M.base));
  base.position.y = 0.25;
  base.receiveShadow = true;
  group.add(base);

  const underBand = new RoundedBoxGeometry(BASE_SIZE + 0.34, 0.16, BASE_SIZE + 0.34, 4, 0.075);
  const band = markShadow(new THREE.Mesh(underBand, M.baseSide));
  band.position.y = 0.105;
  group.add(band);

  addSlab(group, M, 11.8, 11.0, -1.7, -2.1);
  addSlab(group, M, 15.2, 1.6, 0, 6.8);
  addSlab(group, M, 1.6, 13.6, 6.8, -0.8);

  addRoad(group, M, 13.6, 2.6, -0.8, 4.7);
  addRoad(group, M, 1.8, 11.0, 5.1, -2.1);

  const curbGeos = [];
  addCurbLine(curbGeos, -BASE_HALF, LAYOUT.streetRightX[0], true, LAYOUT.streetFrontZ[0] - 0.08);
  addCurbLine(curbGeos, -BASE_HALF, LAYOUT.streetRightX[1], true, LAYOUT.streetFrontZ[1] + 0.08);
  addCurbLine(curbGeos, -BASE_HALF, LAYOUT.streetFrontZ[0], false, LAYOUT.streetRightX[0] - 0.08);
  addCurbLine(curbGeos, -BASE_HALF, LAYOUT.streetFrontZ[1], false, LAYOUT.streetRightX[1] + 0.08);
  const curbs = markShadow(new THREE.Mesh(mergeGeometries(curbGeos, false), M.curb));
  curbs.receiveShadow = true;
  group.add(curbs);

  addRoadDetails(group, M);
  addDrains(group, M);
  addTreePits(group, M);
  addPlaque(group);

  return { group };
}
