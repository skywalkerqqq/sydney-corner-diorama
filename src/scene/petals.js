import * as THREE from 'three';
import { BUILDING as B, GROUND_Y, ROAD_Y, TREES } from './layout.js';
import { makeRng } from './random.js';

const STATIC_COLORS = ['#c3b0f0', '#d6c7f7', '#ad96e5', '#e0d4fb', '#9c83d8', '#cbbcF4'];
const FALL_COLORS = ['#b7a2ea', '#cbbcf4', '#a68de3', '#d9cdf8', '#8f79cf'];

function makePetalGeometry() {
  const verts = [
    [0, 0, -0.036],
    [-0.021, 0.003, -0.012],
    [-0.026, 0.007, 0.012],
    [-0.012, 0.011, 0.031],
    [0, 0.013, 0.04],
    [0.012, 0.011, 0.031],
    [0.026, 0.007, 0.012],
    [0.021, 0.003, -0.012],
  ];
  const positions = [];
  for (let i = 0; i < verts.length - 1; i += 1) {
    const a = verts[0];
    const b = verts[i];
    const c = verts[i + 1];
    positions.push(...a, ...b, ...c);
  }
  // a gentle cup: lift the centre ridge a touch by adding a narrow top strip
  positions.push(-0.004, 0.016, -0.01, 0.004, 0.016, -0.01, 0, 0.02, 0.03);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function insideBuilding(x, z, expand = 0) {
  const x0 = B.x0 - expand;
  const x1 = B.x1 + expand;
  const z0 = B.z0 - expand;
  const z1 = B.z1 + expand;
  if (x < x0 || x > x1 || z < z0 || z > z1) return false;
  const r = B.r + expand;
  const cx = x1 - r;
  const cz = z1 - r;
  if (x > cx && z > cz) {
    const dx = x - cx;
    const dz = z - cz;
    if (dx * dx + dz * dz > r * r) return false;
  }
  return true;
}

function roadHeight(x, z) {
  if (x >= 4.2 && x <= 6.0 && z >= -7.6 && z <= 3.4) return ROAD_Y;
  if (z >= 3.4 && z <= 6.0 && x >= -7.6 && x <= 6.0) return ROAD_Y;
  return null;
}

export function surfaceYAt(x, z) {
  if (insideBuilding(x, z)) return GROUND_Y + 7.44;
  const frontAwning =
    x > -2.98 && x < B.arcX && z > B.z1 && z < B.z1 + B.awningDepth + 0.08;
  const rightAwning =
    z > -2.02 && z < B.arcZ && x > B.x1 && x < B.x1 + B.awningDepth + 0.08;
  const dx = x - B.arcX;
  const dz = z - B.arcZ;
  const d = Math.hypot(dx, dz);
  const cornerAwning =
    dx > 0 && dz > 0 && d > B.r - 0.02 && d < B.r + B.awningDepth + 0.08;
  if (frontAwning) {
    const t = THREE.MathUtils.clamp((z - B.z1) / B.awningDepth, 0, 1);
    return GROUND_Y + THREE.MathUtils.lerp(B.awningInY, B.awningOutY, t) + 0.01;
  }
  if (rightAwning) {
    const t = THREE.MathUtils.clamp((x - B.x1) / B.awningDepth, 0, 1);
    return GROUND_Y + THREE.MathUtils.lerp(B.awningInY, B.awningOutY, t) + 0.01;
  }
  if (cornerAwning) {
    const t = THREE.MathUtils.clamp((d - B.r) / B.awningDepth, 0, 1);
    return GROUND_Y + THREE.MathUtils.lerp(B.awningInY, B.awningOutY, t) + 0.01;
  }
  for (let i = 0; i < TREES.length; i += 1) {
    const tree = TREES[i];
    if (Math.hypot(x - tree.x, z - tree.z) < 0.6) return GROUND_Y + 0.032;
  }
  const road = roadHeight(x, z);
  if (road !== null) return road + 0.004;
  return GROUND_Y + 0.004;
}

export function createPetals(M, trees) {
  const rng = makeRng(9281);
  const group = new THREE.Group();
  const petalGeo = makePetalGeometry();
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const qYaw = new THREE.Quaternion();
  const qTilt = new THREE.Quaternion();
  const axis = new THREE.Vector3();

  // ---- static fallen petals -------------------------------------------------
  const staticMats = [];
  const staticCols = [];

  const pushStatic = (x, y, z, scale = 1, tiltAxis = null, tilt = 0) => {
    qYaw.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.range(0, Math.PI * 2));
    if (tiltAxis) {
      qTilt.setFromAxisAngle(tiltAxis, tilt);
      dummy.quaternion.copy(qTilt).multiply(qYaw);
    } else {
      dummy.quaternion.copy(qYaw);
      dummy.rotateX(rng.range(-0.1, 0.1));
      dummy.rotateZ(rng.range(-0.1, 0.1));
    }
    dummy.position.set(x, y, z);
    const s = scale * rng.range(0.75, 1.3);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    staticMats.push(dummy.matrix.clone());
    color
      .set(rng.pick(STATIC_COLORS))
      .offsetHSL(rng.range(-0.02, 0.02), rng.range(-0.04, 0.03), rng.range(-0.05, 0.02));
    staticCols.push(color.clone());
  };

  const addGround = (x, z, scale = 1) => {
    if (insideBuilding(x, z, 0.03)) return;
    const y = surfaceYAt(x, z);
    pushStatic(x, y + 0.004, z, scale);
  };

  // dense carpets under the seven trees, thinning outwards
  trees.forEach((tree) => {
    const cx = tree.center.x;
    const cz = tree.center.z;
    const reach = Math.min(2.7, tree.height * 0.36);
    for (let i = 0; i < 150; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const d = Math.sqrt(rng.f()) * reach * rng.range(0.6, 1.1);
      if (d < 0.26) continue;
      addGround(cx + Math.cos(a) * d, cz + Math.sin(a) * d, rng.range(0.8, 1.25));
    }
    for (let i = 0; i < 26; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const d = rng.range(0.24, 0.56);
      addGround(cx + Math.cos(a) * d, cz + Math.sin(a) * d, rng.range(0.75, 1.1));
    }
  });

  // drifts along the kerbs
  for (let i = 0; i < 90; i += 1) {
    addGround(rng.range(-7.05, 3.9), rng.range(3.12, 3.62), rng.range(0.8, 1.2));
  }
  for (let i = 0; i < 80; i += 1) {
    addGround(rng.range(3.98, 4.5), rng.range(-6.9, 2.9), rng.range(0.8, 1.2));
  }
  // a looser scatter across the footpath
  for (let i = 0; i < 150; i += 1) {
    addGround(rng.range(-7.25, 4.05), rng.range(-7.2, 3.25), rng.range(0.75, 1.15));
  }
  // gutter drifts
  for (let i = 0; i < 70; i += 1) {
    addGround(rng.range(-6.8, 5.7), rng.range(3.5, 4.85), rng.range(0.8, 1.2));
  }
  for (let i = 0; i < 55; i += 1) {
    addGround(rng.range(4.35, 5.7), rng.range(-6.8, 2.9), rng.range(0.8, 1.2));
  }
  // far pavement
  for (let i = 0; i < 55; i += 1) {
    addGround(rng.range(-7.2, 7.2), rng.range(6.15, 7.4), rng.range(0.8, 1.2));
  }
  for (let i = 0; i < 45; i += 1) {
    pushStatic(rng.range(6.15, 7.4), GROUND_Y + 0.006, rng.range(-7.2, 5.8), rng.range(0.8, 1.2));
  }

  // petals resting on the awning (follow its slope)
  const tiltX = new THREE.Vector3(1, 0, 0);
  const tiltZ = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < 34; i += 1) {
    const t = rng.range(0.08, 0.94);
    const x = rng.range(-2.82, B.arcX - 0.08);
    const z = B.z1 + t * B.awningDepth;
    const y = GROUND_Y + THREE.MathUtils.lerp(B.awningInY, B.awningOutY, t) + 0.016;
    pushStatic(x, y, z, rng.range(0.7, 1.0), tiltX, 0.31);
  }
  for (let i = 0; i < 26; i += 1) {
    const t = rng.range(0.08, 0.94);
    const z = rng.range(-1.9, B.arcZ - 0.08);
    const x = B.x1 + t * B.awningDepth;
    const y = GROUND_Y + THREE.MathUtils.lerp(B.awningInY, B.awningOutY, t) + 0.016;
    pushStatic(x, y, z, rng.range(0.7, 1.0), tiltZ, -0.31);
  }
  for (let i = 0; i < 18; i += 1) {
    const a = rng.range(0.12, Math.PI / 2 - 0.12);
    const t = rng.range(0.1, 0.94);
    const rr = B.r + t * B.awningDepth;
    const x = B.arcX + Math.cos(a) * rr;
    const z = B.arcZ + Math.sin(a) * rr;
    const y = GROUND_Y + THREE.MathUtils.lerp(B.awningInY, B.awningOutY, t) + 0.016;
    axis.set(-Math.sin(a), 0, Math.cos(a)).normalize();
    pushStatic(x, y, z, rng.range(0.7, 1.0), axis, 0.31);
  }

  // sills (world-space, slightly proud of the facade)
  const sills = [
    [-3.02, 1.7, 1.8, 0], [0.18, 1.72, 1.52, 0],
    [-2.32, 4.03, 1.58, 0], [-1.08, 4.03, 1.58, 0],
    [-2.66, 6.18, 1.52, 2], [-1.25, 6.18, 1.52, 2], [0.16, 6.18, 1.52, 2],
  ];
  sills.forEach(([x, cy, h, inset]) => {
    const y = GROUND_Y + cy - h / 2 - 0.062 + 0.0375 + 0.004;
    const z = inset ? B.z1 - B.inset + 0.09 : B.z1 + 0.13;
    const n = 2 + Math.floor(rng.f() * 2);
    for (let i = 0; i < n; i += 1) {
      pushStatic(x + rng.range(-0.16, 0.16), y, z + rng.range(-0.02, 0.03), rng.range(0.55, 0.8));
    }
  });
  const rightSills = [
    [-1.35, 1.7, 1.7, 0], [-0.62, 4.03, 1.58, 0], [-1.58, 4.03, 1.58, 0],
  ];
  rightSills.forEach(([z, cy, h, inset]) => {
    const y = GROUND_Y + cy - h / 2 - 0.062 + 0.0375 + 0.004;
    const x = inset ? B.x1 - B.inset + 0.09 : B.x1 + 0.13;
    const n = 2 + Math.floor(rng.f() * 2);
    for (let i = 0; i < n; i += 1) {
      pushStatic(x + rng.range(-0.02, 0.03), y, z + rng.range(-0.16, 0.16), rng.range(0.55, 0.8));
    }
  });
  [-2.72, -1.28, 0.06].forEach((z) => {
    const y = GROUND_Y + 6.18 - 0.76 - 0.062 + 0.0375 + 0.004;
    const x = B.x1 - B.inset + 0.09;
    pushStatic(x + 0.01, y, z + rng.range(-0.12, 0.12), rng.range(0.55, 0.8));
  });

  // bench seat and porch mat
  for (let i = 0; i < 9; i += 1) {
    pushStatic(-1.5 + rng.range(-0.78, 0.78), GROUND_Y + 0.483, 2.38 + rng.range(-0.15, 0.17), rng.range(0.65, 0.95));
  }
  for (let i = 0; i < 4; i += 1) {
    pushStatic(2.06 + rng.range(-0.3, 0.3), GROUND_Y + 0.239, 1.8 + rng.range(-0.18, 0.18), rng.range(0.6, 0.9));
  }
  // a small drift at the foot of the steps
  for (let i = 0; i < 10; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const d = Math.sqrt(rng.f()) * 0.72;
    const x = B.arcX + Math.cos(a) * (1.62 + d);
    const z = B.arcZ + Math.sin(a) * (1.62 + d);
    if (!insideBuilding(x, z)) pushStatic(x, GROUND_Y + 0.007, z, rng.range(0.7, 1.05));
  }

  const staticMesh = new THREE.InstancedMesh(petalGeo, M.petal, staticMats.length);
  staticMats.forEach((m, i) => {
    staticMesh.setMatrixAt(i, m);
    staticMesh.setColorAt(i, staticCols[i]);
  });
  staticMesh.instanceMatrix.needsUpdate = true;
  if (staticMesh.instanceColor) staticMesh.instanceColor.needsUpdate = true;
  staticMesh.castShadow = false;
  staticMesh.receiveShadow = false;
  staticMesh.frustumCulled = false;
  group.add(staticMesh);

  // ---- falling petals -------------------------------------------------------
  const CAP = 380;
  const fallMats = new Array(CAP).fill(null).map(() => new THREE.Matrix4());
  const fallMesh = new THREE.InstancedMesh(petalGeo, M.petal, CAP);
  fallMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fallMesh.castShadow = false;
  fallMesh.receiveShadow = false;
  fallMesh.frustumCulled = false;
  for (let i = 0; i < CAP; i += 1) {
    fallMats[i].makeScale(0, 0, 0);
    fallMesh.setMatrixAt(i, fallMats[i]);
  }
  fallMesh.instanceMatrix.needsUpdate = true;
  group.add(fallMesh);

  const fall = {
    active: new Uint8Array(CAP),
    pos: new Float32Array(CAP * 3),
    vel: new Float32Array(CAP * 3),
    spin: new Float32Array(CAP * 3),
    base: new Float32Array(CAP * 3),
    phase: new Float32Array(CAP),
    age: new Float32Array(CAP),
    scale: new Float32Array(CAP),
    fallSpeed: new Float32Array(CAP),
  };
  let cursor = 0;
  let spawnAccumulator = 0;
  const ambientTarget = 150;

  const findSlot = () => {
    for (let k = 0; k < CAP; k += 1) {
      const i = (cursor + k) % CAP;
      if (!fall.active[i]) {
        cursor = (i + 1) % CAP;
        return i;
      }
    }
    return -1;
  };

  const spawn = (x, y, z, burst = false) => {
    const i = findSlot();
    if (i < 0) return;
    const p3 = i * 3;
    fall.active[i] = 1;
    fall.pos[p3] = x;
    fall.pos[p3 + 1] = y;
    fall.pos[p3 + 2] = z;
    const a = rng.range(0, Math.PI * 2);
    const speed = burst ? rng.range(0.3, 1.15) : rng.range(0.02, 0.16);
    fall.vel[p3] = Math.cos(a) * speed;
    fall.vel[p3 + 1] = burst ? rng.range(0.55, 1.5) : rng.range(-0.03, 0.04);
    fall.vel[p3 + 2] = Math.sin(a) * speed;
    fall.spin[p3] = rng.range(-2.2, 2.2);
    fall.spin[p3 + 1] = rng.range(-1.6, 1.6);
    fall.spin[p3 + 2] = rng.range(-2.6, 2.6);
    fall.base[p3] = rng.range(0, Math.PI * 2);
    fall.base[p3 + 1] = rng.range(0, Math.PI * 2);
    fall.base[p3 + 2] = rng.range(0, Math.PI * 2);
    fall.phase[i] = rng.range(0, Math.PI * 2);
    fall.age[i] = 0;
    fall.scale[i] = burst ? rng.range(0.8, 1.25) : rng.range(0.7, 1.15);
    fall.fallSpeed[i] = burst ? rng.range(0.42, 0.78) : rng.range(0.2, 0.42);
    color
      .set(rng.pick(FALL_COLORS))
      .offsetHSL(rng.range(-0.02, 0.02), rng.range(-0.03, 0.03), rng.range(-0.03, 0.06));
    fallMesh.setColorAt(i, color);
    fallMesh.instanceColor.needsUpdate = true;
  };

  const spawnFromTree = (burst = false) => {
    const tree = trees[Math.floor(rng.f() * trees.length)];
    if (!tree) return;
    const a = rng.range(0, Math.PI * 2);
    const rr = tree.height * rng.range(0.06, 0.3);
    const x = tree.center.x + Math.cos(a) * rr;
    const z = tree.center.z + Math.sin(a) * rr;
    const y = tree.center.y + tree.height * rng.range(0.56, 0.93);
    spawn(x, y, z, burst);
  };

  const deactivate = (i) => {
    fall.active[i] = 0;
    fallMats[i].makeScale(0, 0, 0);
    fallMesh.setMatrixAt(i, fallMats[i]);
  };

  const tmpColor = new THREE.Color();
  for (let i = 0; i < CAP; i += 1) {
    tmpColor.set(FALL_COLORS[i % FALL_COLORS.length]);
    fallMesh.setColorAt(i, tmpColor);
  }
  fallMesh.instanceColor.needsUpdate = true;

  const update = (dt, elapsed) => {
    const step = Math.min(dt, 0.05);
    let activeCount = 0;
    for (let i = 0; i < CAP; i += 1) {
      if (!fall.active[i]) continue;
      activeCount += 1;
      const p3 = i * 3;
      fall.age[i] += step;
      const age = fall.age[i];
      const sway = Math.sin(elapsed * 1.6 + fall.phase[i]) * 0.16;
      fall.pos[p3] += (fall.vel[p3] + sway) * step;
      fall.pos[p3 + 1] += fall.vel[p3 + 1] * step;
      fall.pos[p3 + 2] += (fall.vel[p3 + 2] + Math.cos(elapsed * 1.3 + fall.phase[i]) * 0.11) * step;
      fall.vel[p3 + 1] -= 1.35 * step;
      if (fall.vel[p3 + 1] < -fall.fallSpeed[i]) fall.vel[p3 + 1] = -fall.fallSpeed[i];
      fall.vel[p3] *= Math.exp(-step * 0.55);
      fall.vel[p3 + 2] *= Math.exp(-step * 0.55);

      const x = fall.pos[p3];
      const y = fall.pos[p3 + 1];
      const z = fall.pos[p3 + 2];
      const sy = surfaceYAt(x, z);
      if (y <= sy + 0.005 || age > 16 || Math.abs(x) > 7.5 || Math.abs(z) > 7.5) {
        deactivate(i);
        continue;
      }

      const spinScale = 1 - Math.exp(-age * 1.4);
      dummy.position.set(x, y, z);
      dummy.rotation.set(
        fall.base[p3] + fall.spin[p3] * age * spinScale,
        fall.base[p3 + 1] + fall.spin[p3 + 1] * age * spinScale,
        fall.base[p3 + 2] + fall.spin[p3 + 2] * age * spinScale,
      );
      const s = fall.scale[i];
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      fallMats[i].copy(dummy.matrix);
      fallMesh.setMatrixAt(i, fallMats[i]);
    }

    if (activeCount < ambientTarget) {
      spawnAccumulator += step;
      const interval = 0.16;
      while (spawnAccumulator > interval) {
        spawnAccumulator -= interval;
        spawnFromTree(false);
      }
    } else {
      spawnAccumulator = 0;
    }
    fallMesh.instanceMatrix.needsUpdate = true;
  };

  const burst = (point, count = 90) => {
    const n = Math.min(count, 150);
    for (let i = 0; i < n; i += 1) {
      const u = new THREE.Vector3(rng.range(-1, 1), rng.range(-0.7, 1), rng.range(-1, 1)).normalize();
      const r = rng.range(0.05, 0.55);
      spawn(point.x + u.x * r, point.y + u.y * r, point.z + u.z * r, true);
    }
  };

  const ambient = (count = 120) => {
    for (let i = 0; i < count; i += 1) spawnFromTree(true);
  };

  return { group, staticMesh, fallMesh, update, burst, ambient, surfaceYAt };
}
