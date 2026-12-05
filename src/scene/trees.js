import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GROUND_Y, TREES } from './layout.js';
import { makeRng } from './random.js';
import { contactShadow } from './geom.js';

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

const PALETTE = ['#6c56b4', '#816ac8', '#9982d9', '#b19ce8', '#cbbaf4'];
const PUFF_PALETTE = ['#574399', '#634fae', '#6d59bb'];

function makeFlowerGeometry() {
  const positions = [];
  const pushTri = (a, b, c) => positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const petals = 5;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2;
    const a0 = a - 0.52;
    const a1 = a + 0.52;
    const base = new THREE.Vector3(Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0.018);
    const left = new THREE.Vector3(Math.cos(a0) * 0.052, Math.sin(a0) * 0.052, 0.033);
    const right = new THREE.Vector3(Math.cos(a1) * 0.052, Math.sin(a1) * 0.052, 0.033);
    const mid = new THREE.Vector3(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.046);
    const tip = new THREE.Vector3(Math.cos(a) * 0.087, Math.sin(a) * 0.087, 0.061);
    pushTri(base, left, mid);
    pushTri(base, mid, right);
    pushTri(left, tip, mid);
    pushTri(mid, tip, right);
    const throatA = new THREE.Vector3(Math.cos(a0) * 0.02, Math.sin(a0) * 0.02, 0.018);
    const throatB = new THREE.Vector3(Math.cos(a1) * 0.02, Math.sin(a1) * 0.02, 0.018);
    const throatBase = new THREE.Vector3(0, 0, -0.025);
    pushTri(throatBase, throatA, throatB);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function tubeGeometry(points, rStart, rEnd, radial = 5) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let tangent = new THREE.Vector3().subVectors(points[1], points[0]).normalize();
  let normal = Math.abs(tangent.dot(UP)) > 0.92 ? new THREE.Vector3(1, 0, 0) : UP.clone();
  normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
  let prevTangent = tangent.clone();
  const frames = [];

  for (let i = 0; i < points.length; i += 1) {
    const isLast = i === points.length - 1;
    if (i > 0) {
      const a = points[i];
      const b = points[isLast ? i : i + 1];
      tangent = new THREE.Vector3().subVectors(b, a).normalize();
      if (tangent.lengthSq() < 0.2) tangent.copy(prevTangent);
      const q = new THREE.Quaternion().setFromUnitVectors(prevTangent, tangent);
      normal.applyQuaternion(q);
      normal.addScaledVector(tangent, -normal.dot(tangent));
      if (normal.lengthSq() < 0.1) {
        normal.set(0, 1, 0).addScaledVector(tangent, -tangent.y);
      }
      normal.normalize();
      prevTangent.copy(tangent);
    }
    const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
    frames.push({ tangent: tangent.clone(), normal: normal.clone(), binormal });
  }

  const radialSegments = radial;
  for (let i = 0; i < points.length; i += 1) {
    const t = i / (points.length - 1);
    const radius = THREE.MathUtils.lerp(rStart, rEnd, t);
    const p = points[i];
    const f = frames[i];
    for (let j = 0; j < radialSegments; j += 1) {
      const angle = (j / radialSegments) * Math.PI * 2;
      const nx = f.normal.x * Math.cos(angle) + f.binormal.x * Math.sin(angle);
      const ny = f.normal.y * Math.cos(angle) + f.binormal.y * Math.sin(angle);
      const nz = f.normal.z * Math.cos(angle) + f.binormal.z * Math.sin(angle);
      positions.push(p.x + nx * radius, p.y + ny * radius, p.z + nz * radius);
      normals.push(nx, ny, nz);
      uvs.push(j / radialSegments, t);
    }
  }

  const ring = radialSegments;
  for (let i = 0; i < points.length - 1; i += 1) {
    for (let j = 0; j < ring; j += 1) {
      const j1 = (j + 1) % ring;
      const a = i * ring + j;
      const b = i * ring + j1;
      const c = (i + 1) * ring + j1;
      const d = (i + 1) * ring + j;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildTree(config, flowerGeo) {
  const rng = makeRng(config.seed);
  const group = new THREE.Group();
  group.position.set(config.x, GROUND_Y, config.z);

  const branchGeos = [];
  const tips = [];
  const lean = new THREE.Vector3(config.lean[0], 0, config.lean[1]);

  const addTube = (points, r0, r1, radial = 5) => {
    branchGeos.push(tubeGeometry(points, r0, r1, radial));
  };
  const addNode = (p, radius) => {
    const geo = new THREE.SphereGeometry(radius, 6, 4);
    geo.translate(p.x, p.y, p.z);
    branchGeos.push(geo);
  };

  // trunk
  const trunkPts = [new THREE.Vector3(0, -0.05, 0)];
  const trunkDir = new THREE.Vector3(lean.x * 0.3, 1, lean.z * 0.3).normalize();
  let p = new THREE.Vector3(0, 0, 0);
  let d = trunkDir.clone();
  const trunkSegments = 6;
  const trunkLen = 2.75;
  for (let i = 0; i < trunkSegments; i += 1) {
    d.x += lean.x * 0.075 + (rng.f() - 0.5) * 0.05;
    d.z += lean.z * 0.075 + (rng.f() - 0.5) * 0.05;
    d.y += 0.035;
    d.normalize();
    p = p.clone().addScaledVector(d, trunkLen / trunkSegments);
    trunkPts.push(p.clone());
  }
  addTube(trunkPts, 0.25, 0.115, 7);
  addNode(new THREE.Vector3(0, 0.02, 0), 0.27);

  // buttress roots
  for (let i = 0; i < 3; i += 1) {
    const yaw = (i / 3) * Math.PI * 2 + rng.range(-0.4, 0.4);
    const rootEnd = new THREE.Vector3(Math.cos(yaw) * rng.range(0.34, 0.52), 0.035, Math.sin(yaw) * rng.range(0.34, 0.52));
    const rootPts = [
      new THREE.Vector3(0, 0.14, 0),
      new THREE.Vector3(Math.cos(yaw) * 0.11, 0.11, Math.sin(yaw) * 0.11),
      new THREE.Vector3(Math.cos(yaw) * 0.25, 0.065, Math.sin(yaw) * 0.25),
      rootEnd,
    ];
    addTube(rootPts, 0.09, 0.018, 5);
  }

  const branchQueue = [];
  const attachTs = [0.45, 0.6, 0.74, 0.86, 0.96, 1.0];
  const baseYaw = rng.range(0, Math.PI * 2);
  attachTs.forEach((t, i) => {
    const idx = Math.min(trunkPts.length - 1, Math.floor(t * trunkPts.length));
    const start = trunkPts[idx].clone();
    const count = i >= 4 ? 2 : 1;
    for (let k = 0; k < count; k += 1) {
      const yaw = baseYaw + (i / attachTs.length) * Math.PI * 2 + k * Math.PI + rng.range(-0.5, 0.5);
      const outward = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
      const dir = outward
        .multiplyScalar((0.62 + rng.range(0, 0.3)) * config.spread)
        .add(new THREE.Vector3(lean.x * 0.55, 0.95 + rng.range(0, 0.35), lean.z * 0.55))
        .normalize();
      branchQueue.push({
        start,
        dir,
        length: rng.range(1.5, 1.95),
        radius: rng.range(0.105, 0.135),
        depth: 3,
      });
    }
  });

  const MAX_DEPTH = 3;

  function grow(branch) {
    const { start, dir, length, radius, depth } = branch;
    const steps = 4;
    const pts = [start.clone()];
    let pos = start.clone();
    let direction = dir.clone().normalize();
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      direction.x += lean.x * 0.018 * t + (rng.f() - 0.5) * 0.06;
      direction.z += lean.z * 0.018 * t + (rng.f() - 0.5) * 0.06;
      direction.y += (depth >= 2 ? 0.012 : -0.01) + (rng.f() - 0.5) * 0.035;
      if (direction.y < -0.15) direction.y = -0.15;
      direction.normalize();
      pos = pos.clone().addScaledVector(direction, length / steps);
      pts.push(pos.clone());
    }
    const endRadius = radius * 0.55;
    addTube(pts, radius, endRadius, 5);
    addNode(start, radius * 1.02);

    if (depth <= 0) {
      tips.push({ pos: pos.clone(), dir: direction.clone(), size: 1 });
      if (rng.chance(0.7)) {
        const mid = pts[Math.max(1, pts.length - 2)].clone();
        tips.push({ pos: mid.clone(), dir: direction.clone(), size: 0.72 });
      }
      return;
    }

    if (depth <= 1 && rng.chance(0.5)) {
      tips.push({ pos: pts[Math.max(1, pts.length - 2)].clone(), dir: direction.clone(), size: 0.68 });
    }

    const childCount = depth >= 2 ? (rng.chance(0.4) ? 3 : 2) : 2;
    const sideYaw = rng.range(0, Math.PI * 2);
    for (let i = 0; i < childCount; i += 1) {
      const yaw = sideYaw + (i / childCount) * Math.PI * 2 + rng.range(-0.4, 0.4);
      const outward = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
      const newDir = direction
        .clone()
        .multiplyScalar(0.58)
        .add(outward.multiplyScalar(0.62 * config.spread))
        .add(new THREE.Vector3(lean.x * 0.28, 0.48 + rng.range(0, 0.3), lean.z * 0.28))
        .normalize();
      grow({
        start: pos.clone(),
        dir: newDir,
        length: length * rng.range(0.6, 0.72),
        radius: radius * rng.range(0.55, 0.64),
        depth: depth - 1,
      });
    }
  }

  branchQueue.forEach((b) => grow(b));

  let maxY = 0;
  tips.forEach((tip) => {
    maxY = Math.max(maxY, tip.pos.y);
  });
  const target = config.height * 0.92;
  const scale = target / Math.max(0.001, maxY);
  group.scale.setScalar(scale);

  // gather flower data (in local tree space; group scaling applies)
  const flowerMatrices = [];
  const flowerColors = [];
  const puffMatrices = [];
  const puffColors = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const basePalette = PALETTE.map((c) => new THREE.Color(c));
  const puffPalette = PUFF_PALETTE.map((c) => new THREE.Color(c));

  const addCluster = (center, dir, size, depthFactor) => {
    const clusterR = 0.23 * size * rng.range(0.9, 1.3);
    const puffCount = 3 + (rng.chance(0.5) ? 1 : 0);
    for (let i = 0; i < puffCount; i += 1) {
      const u = new THREE.Vector3(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).normalize();
      const pos = center.clone().addScaledVector(u, clusterR * rng.range(0.1, 0.6));
      dummy.position.copy(pos);
      dummy.rotation.set(rng.range(0, 3), rng.range(0, 3), rng.range(0, 3));
      dummy.scale.setScalar(clusterR * rng.range(0.65, 1.02));
      dummy.updateMatrix();
      puffMatrices.push(dummy.matrix.clone());
      color.copy(rng.pick(puffPalette)).offsetHSL((config.hue + rng.range(-0.01, 0.01)), rng.range(-0.02, 0.02), rng.range(-0.04, 0.03));
      puffColors.push(color.clone());
    }

    const nFlowers = Math.round(12 + size * 8 + rng.range(0, 6));
    for (let i = 0; i < nFlowers; i += 1) {
      const u = new THREE.Vector3(rng.range(-1, 1), rng.range(-0.85, 1), rng.range(-1, 1)).normalize();
      const radius = clusterR * rng.range(0.45, 1.1);
      const pos = center.clone().addScaledVector(u, radius);
      const outDir = u
        .clone()
        .multiplyScalar(0.8)
        .addScaledVector(dir, 0.35)
        .add(new THREE.Vector3(0, -0.22, 0))
        .normalize();
      dummy.position.copy(pos);
      dummy.quaternion.setFromUnitVectors(Z, outDir);
      const roll = new THREE.Quaternion().setFromAxisAngle(Z, rng.range(0, Math.PI * 2));
      dummy.quaternion.multiply(roll);
      const flowerScale = rng.range(0.72, 1.2) * (0.82 + size * 0.35);
      dummy.scale.setScalar(flowerScale);
      dummy.updateMatrix();
      flowerMatrices.push(dummy.matrix.clone());

      const outer = THREE.MathUtils.clamp(radius / clusterR, 0, 1);
      const paletteIndex = THREE.MathUtils.clamp(
        Math.floor(outer * 4.2 + rng.range(-0.5, 0.8) - depthFactor * 0.35),
        0,
        basePalette.length - 1,
      );
      color.copy(basePalette[paletteIndex]).offsetHSL(config.hue + rng.range(-0.015, 0.015), rng.range(-0.03, 0.02), rng.range(-0.03, 0.045));
      flowerColors.push(color.clone());
    }
  };

  tips.forEach((tip) => {
    const center = tip.pos.clone();
    addCluster(center, tip.dir, tip.size, rng.range(0, 1.5));
    if (rng.chance(0.24)) {
      const lower = center.clone().add(new THREE.Vector3(rng.range(-0.12, 0.12), -rng.range(0.18, 0.34), rng.range(-0.12, 0.12)));
      addCluster(lower, tip.dir, tip.size * 0.7, rng.range(0.5, 2));
    }
  });

  const branches = new THREE.Mesh(mergeGeometries(branchGeos, false), null);
  branches.material = null;
  // material assigned by caller via closure
  branches.castShadow = true;
  branches.receiveShadow = true;
  branches.frustumCulled = true;
  group.add(branches);

  const flowerMesh = new THREE.InstancedMesh(flowerGeo, null, flowerMatrices.length);
  flowerMatrices.forEach((matrix, i) => {
    flowerMesh.setMatrixAt(i, matrix);
    flowerMesh.setColorAt(i, flowerColors[i]);
  });
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  flowerMesh.castShadow = false;
  flowerMesh.receiveShadow = false;
  flowerMesh.computeBoundingSphere();

  const puffGeo = new THREE.IcosahedronGeometry(0.17, 1);
  const puffMesh = new THREE.InstancedMesh(puffGeo, null, puffMatrices.length);
  puffMatrices.forEach((matrix, i) => {
    puffMesh.setMatrixAt(i, matrix);
    puffMesh.setColorAt(i, puffColors[i]);
  });
  puffMesh.instanceMatrix.needsUpdate = true;
  if (puffMesh.instanceColor) puffMesh.instanceColor.needsUpdate = true;
  puffMesh.castShadow = false;
  puffMesh.receiveShadow = false;
  puffMesh.computeBoundingSphere();

  group.add(flowerMesh, puffMesh);

  const shadow = contactShadow(
    new THREE.MeshBasicMaterial({
      map: null,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      color: 0x1d1820,
      toneMapped: false,
    }),
    2.2,
    2.2,
    0.5,
  );
  // contactShadow needs the shared radial texture; caller patches map below
  shadow.position.y = 0.045;
  group.add(shadow);

  return {
    group,
    branches,
    flowerMesh,
    puffMesh,
    phase: rng.range(0, Math.PI * 2),
    swayAmp: rng.range(0.0025, 0.0045),
    impulse: 0,
    center: new THREE.Vector3(config.x, GROUND_Y, config.z),
    radius: config.height * 0.33,
    height: config.height,
    shadow,
  };
}

export function createTrees(M) {
  const group = new THREE.Group();
  const flowerGeo = makeFlowerGeometry();
  const trees = [];

  TREES.forEach((config) => {
    const tree = buildTree(config, flowerGeo);
    tree.branches.material = M.bark;
    tree.flowerMesh.material = M.flower;
    tree.puffMesh.material = M.flowerPuff;
    tree.shadow.material.map = M.contactTex;
    tree.shadow.material.needsUpdate = true;
    tree.id = config.id;
    trees.push(tree);
    group.add(tree.group);
  });

  return { group, trees, flowerGeo };
}

export function updateTrees(trees, elapsed, dt = 0.016) {
  for (let i = 0; i < trees.length; i += 1) {
    const t = trees[i];
    const a = t.swayAmp;
    if (t.impulse > 0.0001) {
      t.impulse *= Math.exp(-dt * 2.1);
    } else {
      t.impulse = 0;
    }
    const kick = Math.sin(elapsed * 8.2 + t.phase) * t.impulse;
    t.group.rotation.z =
      Math.sin(elapsed * 0.52 + t.phase) * a + Math.sin(elapsed * 0.27 + t.phase * 2.1) * a * 0.45 + kick;
    t.group.rotation.x =
      Math.sin(elapsed * 0.43 + t.phase + 1.7) * a * 0.8 + kick * 0.35;
  }
}
