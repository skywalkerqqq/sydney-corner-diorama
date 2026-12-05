import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GROUND_Y, TREES } from './layout.js';
import { makeRng } from './random.js';
import { contactShadow } from './geom.js';

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

const LEAF_PALETTE = ['#3d5738', '#486540', '#527247', '#5d7f4e', '#6a8d57', '#789a61', '#88a56c'];
const CANOPY_PALETTE = ['#31492c', '#395432', '#415d38', '#49663e', '#526f45', '#5d7a4c'];
const FLOWER_PALETTE = ['#f2b83c', '#f9c958', '#ffd572', '#eda42c', '#ffcc61', '#dd9226', '#ffe1a0'];
const BUD_PALETTE = ['#e7a329', '#f2b741', '#d98c22', '#ffc75a'];

export function makeOsmanthusBlossomGeometry() {
  const positions = [];
  const pushTri = (a, b, c) => positions.push(...a, ...b, ...c);
  const petals = 4;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2 + Math.PI / 4;
    const aL = a - 0.62;
    const aR = a + 0.62;
    const base = [Math.cos(a) * 0.006, Math.sin(a) * 0.006, 0.008];
    const left = [Math.cos(aL) * 0.028, Math.sin(aL) * 0.028, 0.012];
    const right = [Math.cos(aR) * 0.028, Math.sin(aR) * 0.028, 0.012];
    const mid = [Math.cos(a) * 0.026, Math.sin(a) * 0.026, 0.03];
    const tip = [Math.cos(a) * 0.041, Math.sin(a) * 0.041, 0.036];
    pushTri(base, left, mid);
    pushTri(base, mid, right);
    pushTri(left, tip, mid);
    pushTri(mid, tip, right);
  }
  for (let i = 0; i < petals; i += 1) {
    const a0 = (i / petals) * Math.PI * 2;
    const a1 = ((i + 1) / petals) * Math.PI * 2;
    const p0 = [Math.cos(a0) * 0.013, Math.sin(a0) * 0.013, 0.004];
    const p1 = [Math.cos(a1) * 0.013, Math.sin(a1) * 0.013, 0.004];
    pushTri([0, 0, 0.027], p0, p1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function makeLeafGeometry() {
  const positions = [];
  const pushTri = (a, b, c) => positions.push(...a, ...b, ...c);
  const base = [0, 0, 0];
  const left = [-0.044, 0.004, 0.078];
  const right = [0.044, 0.004, 0.078];
  const ridge = [0, 0.023, 0.08];
  const tip = [0, 0.012, 0.17];
  pushTri(base, left, ridge);
  pushTri(base, ridge, right);
  pushTri(left, tip, ridge);
  pushTri(ridge, tip, right);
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

function buildTree(config, blossomGeo, leafGeo) {
  const rng = makeRng(config.seed);
  const group = new THREE.Group();
  group.position.set(config.x, GROUND_Y, config.z);

  const branchGeos = [];
  const tips = [];
  const sites = [];
  const lean = new THREE.Vector3(config.lean[0], 0, config.lean[1]);

  const addTube = (points, r0, r1, radial = 5) => {
    branchGeos.push(tubeGeometry(points, r0, r1, radial));
  };
  const addNode = (p, radius) => {
    const geo = new THREE.SphereGeometry(radius, 6, 4);
    geo.translate(p.x, p.y, p.z);
    branchGeos.push(geo);
  };

  const trunkPts = [new THREE.Vector3(0, -0.05, 0)];
  const trunkDir = new THREE.Vector3(lean.x * 0.3, 1, lean.z * 0.3).normalize();
  let p = new THREE.Vector3(0, 0, 0);
  let d = trunkDir.clone();
  const trunkSegments = 6;
  const trunkLen = 2.62;
  for (let i = 0; i < trunkSegments; i += 1) {
    d.x += lean.x * 0.08 + (rng.f() - 0.5) * 0.06;
    d.z += lean.z * 0.08 + (rng.f() - 0.5) * 0.06;
    d.y += 0.04;
    d.normalize();
    p = p.clone().addScaledVector(d, trunkLen / trunkSegments);
    trunkPts.push(p.clone());
  }
  addTube(trunkPts, 0.26, 0.13, 7);
  addNode(new THREE.Vector3(0, 0.02, 0), 0.28);

  for (let i = 0; i < 4; i += 1) {
    const yaw = (i / 4) * Math.PI * 2 + rng.range(-0.4, 0.4);
    const rootEnd = new THREE.Vector3(
      Math.cos(yaw) * rng.range(0.34, 0.55),
      0.035,
      Math.sin(yaw) * rng.range(0.34, 0.55),
    );
    const rootPts = [
      new THREE.Vector3(0, 0.14, 0),
      new THREE.Vector3(Math.cos(yaw) * 0.11, 0.11, Math.sin(yaw) * 0.11),
      new THREE.Vector3(Math.cos(yaw) * 0.25, 0.065, Math.sin(yaw) * 0.25),
      rootEnd,
    ];
    addTube(rootPts, 0.095, 0.018, 5);
  }

  // Osmanthus branches low and often, making a rounded evergreen crown.
  const branchQueue = [];
  const attachTs = [0.34, 0.46, 0.58, 0.69, 0.8, 0.9, 0.98];
  const baseYaw = rng.range(0, Math.PI * 2);
  attachTs.forEach((t, i) => {
    const idx = Math.min(trunkPts.length - 1, Math.max(1, Math.floor(t * trunkPts.length)));
    const start = trunkPts[idx].clone();
    const count = i === 0 ? 1 : 2;
    for (let k = 0; k < count; k += 1) {
      const yaw = baseYaw + (i / attachTs.length) * Math.PI * 2 + k * Math.PI + rng.range(-0.45, 0.45);
      const outward = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
      const dir = outward
        .multiplyScalar((0.54 + rng.range(0, 0.26)) * config.spread)
        .add(new THREE.Vector3(lean.x * 0.5, 0.98 + rng.range(0, 0.3), lean.z * 0.5))
        .normalize();
      branchQueue.push({
        start,
        dir,
        length: rng.range(1.45, 1.85),
        radius: rng.range(0.1, 0.13),
        depth: 3,
      });
    }
  });

  function grow(branch) {
    const { start, dir, length, radius, depth } = branch;
    const steps = 4;
    const pts = [start.clone()];
    let pos = start.clone();
    let direction = dir.clone().normalize();
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      direction.x += lean.x * 0.018 * t + (rng.f() - 0.5) * 0.07;
      direction.z += lean.z * 0.018 * t + (rng.f() - 0.5) * 0.07;
      direction.y += (depth >= 2 ? 0.01 : -0.016) + (rng.f() - 0.5) * 0.04;
      if (direction.y < -0.2) direction.y = -0.2;
      direction.normalize();
      pos = pos.clone().addScaledVector(direction, length / steps);
      pts.push(pos.clone());
    }
    const endRadius = radius * 0.55;
    addTube(pts, radius, endRadius, 5);
    addNode(start, radius * 1.02);

    if (depth <= 0) {
      tips.push({ pos: pos.clone(), dir: direction.clone(), size: 1 });
      sites.push({ pos: pos.clone(), dir: direction.clone(), size: 1, tip: true });
      if (rng.chance(0.6)) {
        const mid = pts[Math.max(1, pts.length - 2)].clone();
        tips.push({ pos: mid.clone(), dir: direction.clone(), size: 0.7 });
        sites.push({ pos: mid.clone(), dir: direction.clone(), size: 0.7, tip: true });
      }
      return;
    }

    if (depth <= 2) {
      sites.push({ pos: pos.clone(), dir: direction.clone(), size: depth === 2 ? 0.66 : 0.84, tip: false });
    }

    const childCount = depth >= 2 ? (rng.chance(0.5) ? 3 : 2) : 2;
    const sideYaw = rng.range(0, Math.PI * 2);
    for (let i = 0; i < childCount; i += 1) {
      const yaw = sideYaw + (i / childCount) * Math.PI * 2 + rng.range(-0.45, 0.45);
      const outward = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
      const newDir = direction
        .clone()
        .multiplyScalar(0.6)
        .add(outward.multiplyScalar(0.52 * config.spread))
        .add(new THREE.Vector3(lean.x * 0.26, 0.46 + rng.range(0, 0.3), lean.z * 0.26))
        .normalize();
      grow({
        start: pos.clone(),
        dir: newDir,
        length: length * rng.range(0.62, 0.74),
        radius: radius * rng.range(0.56, 0.65),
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

  const clumpMatrices = [];
  const clumpColors = [];
  const leafMatrices = [];
  const leafColors = [];
  const flowerMatrices = [];
  const flowerColors = [];
  const budMatrices = [];
  const budColors = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const leafPalette = LEAF_PALETTE.map((c) => new THREE.Color(c));
  const canopyPalette = CANOPY_PALETTE.map((c) => new THREE.Color(c));
  const flowerPalette = FLOWER_PALETTE.map((c) => new THREE.Color(c));
  const budPalette = BUD_PALETTE.map((c) => new THREE.Color(c));
  const tmp = new THREE.Vector3();
  const leafDir = new THREE.Vector3();
  const tint = (palette, hueJitter = 0.008) => {
    color
      .copy(rng.pick(palette))
      .offsetHSL(
        config.hue * 0.12 + rng.range(-hueJitter, hueJitter),
        rng.range(-0.05, 0.035),
        rng.range(-0.045, 0.05),
      );
    return color;
  };

  const addClump = (center, radius, palette) => {
    dummy.position.copy(center);
    dummy.rotation.set(rng.range(0, Math.PI * 2), rng.range(0, Math.PI * 2), rng.range(0, Math.PI * 2));
    dummy.scale.set(
      radius * rng.range(0.9, 1.16),
      radius * rng.range(0.76, 0.98),
      radius * rng.range(0.9, 1.16),
    );
    dummy.updateMatrix();
    clumpMatrices.push(dummy.matrix.clone());
    clumpColors.push(tint(palette).clone());
  };

  const addLeaf = (center, radius, outDir, scaleHint = 1) => {
    const dir = tmp
      .set(rng.range(-1, 1), rng.range(-0.55, 1), rng.range(-1, 1))
      .normalize()
      .lerp(outDir, 0.45)
      .normalize();
    const pos = center.clone().addScaledVector(dir, radius * rng.range(0.76, 1.02));
    dummy.position.copy(pos);
    leafDir.copy(dir).add(new THREE.Vector3(0, 0.16, 0)).normalize();
    dummy.quaternion.setFromUnitVectors(Z, leafDir);
    dummy.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(Z, rng.range(0, Math.PI * 2)));
    const s = scaleHint * rng.range(0.85, 1.3);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    leafMatrices.push(dummy.matrix.clone());
    leafColors.push(tint(leafPalette).clone());
  };

  const addBlossomBunch = (center, outDir, size) => {
    const budPos = center.clone().addScaledVector(outDir, 0.012);
    dummy.position.copy(budPos);
    dummy.rotation.set(rng.range(0, Math.PI * 2), rng.range(0, Math.PI * 2), rng.range(0, Math.PI * 2));
    dummy.scale.setScalar(0.05 * size * rng.range(0.85, 1.15));
    dummy.updateMatrix();
    budMatrices.push(dummy.matrix.clone());
    budColors.push(color.copy(rng.pick(budPalette)).offsetHSL(rng.range(-0.01, 0.01), 0, rng.range(-0.04, 0.04)).clone());

    const count = 4 + Math.floor(rng.f() * 3);
    for (let i = 0; i < count; i += 1) {
      const spread = new THREE.Vector3(rng.range(-1, 1), rng.range(-0.7, 0.9), rng.range(-1, 1)).normalize();
      const face = outDir.clone().addScaledVector(spread, 0.55).normalize();
      dummy.position.copy(budPos).addScaledVector(spread, 0.036 * size * rng.range(0.55, 1.15));
      dummy.quaternion.setFromUnitVectors(Z, face);
      dummy.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(Z, rng.range(0, Math.PI * 2)));
      dummy.scale.setScalar(size * rng.range(0.78, 1.08));
      dummy.updateMatrix();
      flowerMatrices.push(dummy.matrix.clone());
      flowerColors.push(color.copy(rng.pick(flowerPalette)).offsetHSL(rng.range(-0.012, 0.012), rng.range(-0.04, 0.04), rng.range(-0.035, 0.04)).clone());
    }
  };

  sites.forEach((site) => {
    const radius = 0.15 + site.size * 0.12;
    addClump(site.pos, radius, canopyPalette);

    // a few smaller satellites break the silhouette, each leaved and blossomed
    if (site.tip) {
      const satellites = rng.chance(0.5) ? 3 : 2;
      for (let i = 0; i < satellites; i += 1) {
        const dir = new THREE.Vector3(rng.range(-1, 1), rng.range(-0.6, 0.9), rng.range(-1, 1)).normalize();
        const c = site.pos.clone().addScaledVector(dir, radius * rng.range(0.7, 1.12));
        const sr = radius * rng.range(0.55, 0.82);
        addClump(c, sr, canopyPalette);
        const satelliteLeaves = 16 + Math.floor(rng.f() * 7);
        for (let j = 0; j < satelliteLeaves; j += 1) {
          addLeaf(c, sr * 1.06, dir, 0.9);
        }
        if (rng.chance(0.5)) {
          addBlossomBunch(c.clone().addScaledVector(dir, sr * 0.86), dir, rng.range(0.92, 1.12));
        }
      }
    }

    const leafCount = site.tip ? 48 : site.size > 0.75 ? 24 : 14;
    for (let i = 0; i < leafCount; i += 1) {
      addLeaf(site.pos, radius * 1.07, site.dir, site.tip ? 1 : 0.92);
    }

    const bunchCount = site.tip ? 3 : rng.chance(0.6) ? 1 : 0;
    for (let i = 0; i < bunchCount; i += 1) {
      const dir = new THREE.Vector3(rng.range(-1, 1), rng.range(-0.4, 1), rng.range(-1, 1)).normalize();
      const c = site.pos.clone().addScaledVector(dir, radius * rng.range(0.82, 1.04));
      addBlossomBunch(c, dir, rng.range(0.96, 1.16));
    }
  });

  const branches = new THREE.Mesh(mergeGeometries(branchGeos, false), null);
  branches.material = null;
  branches.castShadow = true;
  branches.receiveShadow = true;
  branches.frustumCulled = true;
  group.add(branches);

  const clumpGeo = new THREE.IcosahedronGeometry(1, 1);
  const clumpMesh = new THREE.InstancedMesh(clumpGeo, null, clumpMatrices.length);
  clumpMatrices.forEach((matrix, i) => {
    clumpMesh.setMatrixAt(i, matrix);
    clumpMesh.setColorAt(i, clumpColors[i]);
  });
  clumpMesh.instanceMatrix.needsUpdate = true;
  if (clumpMesh.instanceColor) clumpMesh.instanceColor.needsUpdate = true;
  clumpMesh.castShadow = true;
  clumpMesh.receiveShadow = true;
  clumpMesh.computeBoundingSphere();

  const leafMesh = new THREE.InstancedMesh(leafGeo, null, leafMatrices.length);
  leafMatrices.forEach((matrix, i) => {
    leafMesh.setMatrixAt(i, matrix);
    leafMesh.setColorAt(i, leafColors[i]);
  });
  leafMesh.instanceMatrix.needsUpdate = true;
  if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
  leafMesh.castShadow = false;
  leafMesh.receiveShadow = false;
  leafMesh.computeBoundingSphere();

  const flowerMesh = new THREE.InstancedMesh(blossomGeo, null, flowerMatrices.length);
  flowerMatrices.forEach((matrix, i) => {
    flowerMesh.setMatrixAt(i, matrix);
    flowerMesh.setColorAt(i, flowerColors[i]);
  });
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  flowerMesh.castShadow = false;
  flowerMesh.receiveShadow = false;
  flowerMesh.computeBoundingSphere();

  const budMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), null, budMatrices.length);
  budMatrices.forEach((matrix, i) => {
    budMesh.setMatrixAt(i, matrix);
    budMesh.setColorAt(i, budColors[i]);
  });
  budMesh.instanceMatrix.needsUpdate = true;
  if (budMesh.instanceColor) budMesh.instanceColor.needsUpdate = true;
  budMesh.castShadow = false;
  budMesh.receiveShadow = false;
  budMesh.computeBoundingSphere();

  group.add(clumpMesh, leafMesh, flowerMesh, budMesh);

  const shadow = contactShadow(
    new THREE.MeshBasicMaterial({
      map: null,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      color: 0x1d1f18,
      toneMapped: false,
    }),
    2.35,
    2.35,
    0.5,
  );
  shadow.position.y = 0.045;
  group.add(shadow);

  return {
    group,
    branches,
    clumpMesh,
    leafMesh,
    flowerMesh,
    budMesh,
    phase: rng.range(0, Math.PI * 2),
    swayAmp: rng.range(0.0018, 0.0032),
    impulse: 0,
    center: new THREE.Vector3(config.x, GROUND_Y, config.z),
    radius: config.height * 0.34,
    height: config.height,
    shadow,
  };
}

export function createTrees(M) {
  const group = new THREE.Group();
  const blossomGeo = makeOsmanthusBlossomGeometry();
  const leafGeo = makeLeafGeometry();
  const trees = [];

  TREES.forEach((config) => {
    const tree = buildTree(config, blossomGeo, leafGeo);
    tree.branches.material = M.bark;
    tree.clumpMesh.material = M.osmanthusFoliage;
    tree.leafMesh.material = M.osmanthusLeaf;
    tree.flowerMesh.material = M.flower;
    tree.budMesh.material = M.flowerPuff;
    tree.shadow.material.map = M.contactTex;
    tree.shadow.material.needsUpdate = true;
    tree.id = config.id;
    trees.push(tree);
    group.add(tree.group);
  });

  return { group, trees, blossomGeo, leafGeo };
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
