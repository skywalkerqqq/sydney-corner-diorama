import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BUILDING as B, GROUND_Y } from './layout.js';
import {
  box,
  markShadow,
  extrusionFromShape,
  arcSlabGeometry,
  cylinderBetween,
  contactShadow,
} from './geom.js';

function footprintShape(bounds, expand = 0) {
  const x0 = bounds.x0 - expand;
  const z0 = bounds.z0 - expand;
  const x1 = bounds.x1 + expand;
  const z1 = bounds.z1 + expand;
  const r = bounds.r + expand;
  const shape = new THREE.Shape();
  shape.moveTo(x0, z0);
  shape.lineTo(x1, z0);
  shape.lineTo(x1, z1 - r);
  shape.absarc(x1 - r, z1 - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x0, z1);
  shape.closePath();
  return shape;
}

function thirdBounds(expand = 0) {
  return {
    x0: B.x0 + B.inset - expand,
    z0: B.z0 + B.inset - expand,
    x1: B.x1 - B.inset + expand,
    z1: B.z1 - B.inset + expand,
    r: B.r - B.inset + expand,
  };
}

function addSolid(group, bounds, expand, height, y, material, segments = 44) {
  const mesh = markShadow(new THREE.Mesh(extrusionFromShape(footprintShape(bounds, expand), height, segments), material));
  mesh.position.y = y;
  group.add(mesh);
  return mesh;
}

function addBand(group, y, height, expand, material) {
  return addSolid(group, B, expand, height, y, material, 48);
}

function windowBase(M, { w, h, glass = M.glass, style = 'sash' }) {
  const g = new THREE.Group();
  const recess = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.03, h + 0.03), M.darkRecess);
  recess.position.z = 0.012;
  g.add(recess);

  const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), glass);
  glassMesh.position.z = 0.033;
  g.add(glassMesh);

  const glint = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.14), M.glint);
  glint.position.z = 0.037;
  glint.castShadow = false;
  glint.receiveShadow = false;
  g.add(glint);

  const t = 0.06;
  const frameDepth = 0.075;
  const zFrame = 0.045;
  const trimGeos = [];
  const addBar = (bw, bh, x, y, depth = frameDepth, z = zFrame) => {
    const geo = new THREE.BoxGeometry(bw, bh, depth);
    geo.translate(x, y, z);
    trimGeos.push(geo);
  };
  addBar(t, h, -w / 2 + t / 2, 0);
  addBar(t, h, w / 2 - t / 2, 0);
  addBar(w, t, 0, h / 2 - t / 2);
  addBar(w, t, 0, -h / 2 + t / 2);

  if (style === 'french') {
    addBar(0.024, h - 0.04, 0, 0);
    addBar(w - 0.02, 0.022, 0, 0);
    addBar(w - 0.02, 0.022, 0, h * 0.33);
    addBar(w - 0.02, 0.022, 0, -h * 0.31);
  } else if (style === 'tall') {
    addBar(0.022, h - 0.02, 0, 0);
    addBar(w - 0.02, 0.024, 0, h * 0.11);
    addBar(w - 0.02, 0.04, 0, h * 0.41);
    addBar(w - 0.02, 0.022, 0, -h * 0.2);
  } else {
    addBar(0.024, h - 0.02, 0, 0);
    addBar(w - 0.02, 0.024, 0, h * 0.06);
  }

  const side = h + (style === 'tall' ? 0.3 : 0.2);
  addBar(0.085, side, -w / 2 - 0.085, 0.02, 0.105, 0.038);
  addBar(0.085, side, w / 2 + 0.085, 0.02, 0.105, 0.038);
  addBar(w + 0.36, 0.11, 0, h / 2 + (style === 'tall' ? 0.19 : 0.14), 0.135, 0.048);
  if (style === 'tall') {
    addBar(0.14, 0.16, 0, h / 2 + 0.25, 0.15, 0.055);
  }

  const trim = new THREE.Mesh(mergeGeometries(trimGeos, false), M.trim);
  trim.castShadow = true;
  trim.receiveShadow = true;
  g.add(trim);

  const sill = box(w + 0.36, 0.075, 0.18, M.stone);
  sill.position.set(0, -h / 2 - 0.062, 0.07);
  g.add(sill);

  if (style !== 'tall') {
    const apron = box(w + 0.18, 0.07, 0.08, M.trimShade);
    apron.position.set(0, -h / 2 - 0.135, 0.03);
    g.add(apron);
  }

  g.traverse((o) => {
    if (o.isMesh && o !== glint) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

function secondaryWindow(M, { w, h, glass = M.glassDim }) {
  const g = new THREE.Group();
  const recess = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.05, h + 0.05), M.darkRecess);
  recess.position.z = 0.008;
  g.add(recess);

  const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass);
  glassMesh.position.z = 0.024;
  glassMesh.castShadow = false;
  g.add(glassMesh);

  const glint = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.12), M.glint);
  glint.position.z = 0.03;
  g.add(glint);

  const geos = [];
  const bar = (bw, bh, bd, x, y, z = 0.035) => {
    const geo = new THREE.BoxGeometry(bw, bh, bd);
    geo.translate(x, y, z);
    geos.push(geo);
  };
  bar(0.075, h + 0.14, 0.095, -w / 2 - 0.0375, 0.02);
  bar(0.075, h + 0.14, 0.095, w / 2 + 0.0375, 0.02);
  bar(w + 0.22, 0.095, 0.12, 0, h / 2 + 0.1);
  bar(w + 0.2, 0.07, 0.16, 0, -h / 2 - 0.05);
  bar(0.024, h - 0.02, 0.05, 0, 0, 0.045);
  bar(w + 0.02, 0.022, 0.05, 0, h * 0.08, 0.045);
  const trim = new THREE.Mesh(mergeGeometries(geos, false), M.trim);
  trim.castShadow = true;
  trim.receiveShadow = true;
  g.add(trim);
  return g;
}

function makeAwning(M, samples) {
  const positions = [];
  const uvs = [];
  const indices = [];
  let dist = 0;
  let prev = null;
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    if (prev) {
      dist += Math.hypot(s.x - prev.x, s.z - prev.z);
    }
    prev = s;
    const ix = s.x + s.nx * B.awningInset;
    const iz = s.z + s.nz * B.awningInset;
    const ox = s.x + s.nx * B.awningDepth;
    const oz = s.z + s.nz * B.awningDepth;
    positions.push(ix, B.awningInY, iz, ox, B.awningOutY, oz);
    uvs.push(dist / 1.62, 0, dist / 1.62, 1);
    if (i < samples.length - 1) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = markShadow(new THREE.Mesh(geo, M.awning));
  mesh.receiveShadow = true;

  const outerPts = samples.map((s) => new THREE.Vector3(s.x + s.nx * (B.awningDepth + 0.015), B.awningOutY, s.z + s.nz * (B.awningDepth + 0.015)));
  const edgeCurve = new THREE.CatmullRomCurve3(outerPts, false, 'centripetal', 0.5);
  const edge = markShadow(new THREE.Mesh(new THREE.TubeGeometry(edgeCurve, 80, 0.026, 5, false), M.awningEdge));

  const supports = new THREE.Group();
  [0.04, 0.24, 0.46, 0.66, 0.86, 0.99].forEach((t) => {
    const idx = Math.round(t * (samples.length - 1));
    const s = samples[idx];
    const wallA = new THREE.Vector3(s.x, B.awningInY - 0.035, s.z);
    const outerB = new THREE.Vector3(s.x + s.nx * (B.awningDepth - 0.02), B.awningOutY + 0.015, s.z + s.nz * (B.awningDepth - 0.02));
    supports.add(cylinderBetween(wallA, outerB, 0.011, M.iron, 5, 0.011));
  });

  const fixtures = new THREE.Group();
  const glows = [];
  [0.16, 0.52, 0.88].forEach((t) => {
    const idx = Math.round(t * (samples.length - 1));
    const s = samples[idx];
    const x = s.x + s.nx * (B.awningDepth - 0.12);
    const z = s.z + s.nz * (B.awningDepth - 0.12);
    const y = B.awningOutY - 0.025;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.032, 0.042, 8), M.iron);
    shade.position.set(x, y + 0.028, z);
    fixtures.add(shade);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.026, 8), M.lampGlass);
    bulb.position.set(x, y - 0.004, z);
    fixtures.add(bulb);
    const glow = new THREE.Sprite(M.halo.clone());
    glow.position.set(x, y - 0.02, z);
    glow.scale.setScalar(0.62);
    glow.material.opacity = 0;
    fixtures.add(glow);
    glows.push(glow);
  });

  const light = new THREE.SpotLight(0xffb877, 0, 5.8, 0.7, 0.72, 1.7);
  light.position.set(B.arcX + 1.25, B.awningOutY - 0.22, B.arcZ + 1.25);
  const target = new THREE.Object3D();
  target.position.set(B.arcX + 2.05, 0.08, B.arcZ + 2.05);
  light.target = target;

  const group = new THREE.Group();
  group.add(mesh, edge, supports, fixtures, light, target);
  return { group, awningLight: light, awningGlows: glows };
}

function makeRailing(M) {
  const offset = B.balconyDepth;
  const frontStart = -2.9;
  const rightEnd = -1.95;
  const samples = [];
  const frontN = 9;
  const arcN = 18;
  const rightN = 9;
  for (let i = 0; i <= frontN; i += 1) {
    const x = THREE.MathUtils.lerp(frontStart, B.arcX, i / frontN);
    samples.push({ x, z: B.z1 + offset, nx: 0, nz: 1 });
  }
  for (let i = 1; i <= arcN; i += 1) {
    const a = Math.PI / 2 - (Math.PI / 2) * (i / arcN);
    const r = B.r + offset;
    samples.push({
      x: B.arcX + Math.cos(a) * r,
      z: B.arcZ + Math.sin(a) * r,
      nx: Math.cos(a),
      nz: Math.sin(a),
    });
  }
  for (let i = 1; i <= rightN; i += 1) {
    const z = THREE.MathUtils.lerp(B.arcZ, rightEnd, i / rightN);
    samples.push({ x: B.x1 + offset, z, nx: 1, nz: 0 });
  }

  const curvePts = samples.map((s) => new THREE.Vector3(s.x, B.railTop, s.z));
  const railCurve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.5);
  const group = new THREE.Group();

  const handrail = markShadow(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 90, 0.032, 6, false), M.iron));
  group.add(handrail);
  const bottomCurve = new THREE.CatmullRomCurve3(samples.map((s) => new THREE.Vector3(s.x, 3.35, s.z)), false, 'centripetal', 0.5);
  const lowerRail = markShadow(new THREE.Mesh(new THREE.TubeGeometry(bottomCurve, 90, 0.021, 5, false), M.iron));
  group.add(lowerRail);

  const geos = [];
  const postPositions = [];
  const postCount = 15;
  for (let i = 0; i < postCount; i += 1) {
    const t = i / (postCount - 1);
    const p = railCurve.getPointAt(t);
    postPositions.push(p);
    const g = new THREE.CylinderGeometry(0.025, 0.027, 1.11, 6);
    g.translate(p.x, 3.715, p.z);
    geos.push(g);
    if (i === 0 || i === postCount - 1) {
      const bigger = new THREE.CylinderGeometry(0.039, 0.042, 1.18, 6);
      bigger.translate(p.x, 3.74, p.z);
      geos.push(bigger);
      const finial = new THREE.SphereGeometry(0.058, 8, 6);
      finial.translate(p.x, B.railTop + 0.045, p.z);
      geos.push(finial);
    }
  }

  const total = railCurve.getLength();
  const balusterCount = Math.floor(total / 0.245);
  for (let i = 0; i <= balusterCount; i += 1) {
    const t = i / balusterCount;
    const p = railCurve.getPointAt(t);
    const g = new THREE.CylinderGeometry(0.0085, 0.0095, 0.84, 4);
    g.translate(p.x, 3.79, p.z);
    geos.push(g);
  }

  const scrollCount = 14;
  for (let i = 0; i < scrollCount; i += 1) {
    const t = (i + 1) / (scrollCount + 1);
    const p = railCurve.getPointAt(t);
    const tan = railCurve.getTangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const g = new THREE.TorusGeometry(0.075, 0.0085, 4, 10, Math.PI * 1.35);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0.55));
    m.compose(new THREE.Vector3(p.x, 3.82, p.z), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    geos.push(g);
  }

  const merged = mergeGeometries(geos, false);
  const posts = markShadow(new THREE.Mesh(merged, M.iron));
  group.add(posts);

  return group;
}

function makeBalconyFloor(M) {
  const group = new THREE.Group();
  const top = B.balconyFloor;
  const thick = 0.16;
  const addSlab = (cx, cz, w, d) => {
    const slab = box(w, thick, d, M.trim);
    slab.position.set(cx, top - thick / 2, cz);
    group.add(slab);
  };
  addSlab((-2.9 + B.arcX) / 2, (B.z1 + B.z1 + B.balconyDepth) / 2, B.arcX + 2.9, B.balconyDepth);
  addSlab((B.x1 + B.x1 + B.balconyDepth) / 2, (-1.95 + B.arcZ) / 2, B.balconyDepth, B.arcZ + 1.95);

  const corner = markShadow(
    new THREE.Mesh(
      arcSlabGeometry(B.r, B.r + B.balconyDepth, 0, Math.PI / 2, thick, 36),
      M.trim,
    ),
  );
  corner.position.set(B.arcX, top - thick, B.arcZ);
  group.add(corner);

  const under = markShadow(
    new THREE.Mesh(
      arcSlabGeometry(B.r + 0.015, B.r + B.balconyDepth + 0.005, 0, Math.PI / 2, 0.045, 32),
      M.trimShade,
    ),
  );
  under.position.set(B.arcX, top - thick - 0.045, B.arcZ);
  group.add(under);

  [-2.6, -1.7, -0.8, 0.1].forEach((x) => {
    const bracket = box(0.05, 0.28, 0.34, M.iron);
    bracket.position.set(x, top - thick - 0.16, B.z1 + 0.16);
    bracket.rotation.x = -0.55;
    group.add(bracket);
  });
  [-1.5, -0.6, 0.2].forEach((z) => {
    const bracket = box(0.34, 0.28, 0.05, M.iron);
    bracket.position.set(B.x1 + 0.16, top - thick - 0.16, z);
    bracket.rotation.z = 0.55;
    group.add(bracket);
  });

  return group;
}

function makeAwningSamples() {
  const samples = [];
  const offsetIn = 0;
  const frontStart = -2.9;
  const rightEnd = -1.95;
  const frontN = 10;
  const arcN = 18;
  const rightN = 10;
  for (let i = 0; i <= frontN; i += 1) {
    const x = THREE.MathUtils.lerp(frontStart, B.arcX, i / frontN);
    samples.push({ x, z: B.z1 + offsetIn, nx: 0, nz: 1 });
  }
  for (let i = 1; i <= arcN; i += 1) {
    const a = Math.PI / 2 - (Math.PI / 2) * (i / arcN);
    samples.push({
      x: B.arcX + Math.cos(a) * B.r,
      z: B.arcZ + Math.sin(a) * B.r,
      nx: Math.cos(a),
      nz: Math.sin(a),
    });
  }
  for (let i = 1; i <= rightN; i += 1) {
    const z = THREE.MathUtils.lerp(B.arcZ, rightEnd, i / rightN);
    samples.push({ x: B.x1 + offsetIn, z, nx: 1, nz: 0 });
  }
  return samples;
}

function makeDoor(M, arcX, arcZ) {
  const group = new THREE.Group();
  group.position.set(arcX, B.plinth, arcZ);
  const center = Math.PI / 4;
  const half = 0.55;
  const span = half * 2;
  const start = center - half;
  const R = 1.5;

  const curved = (radius, height, y, thetaStart, thetaLength, material, segments = 18) => {
    const geo = new THREE.CylinderGeometry(radius, radius, height, segments, 1, true, thetaStart, thetaLength);
    const mesh = markShadow(new THREE.Mesh(geo, material));
    mesh.position.y = y;
    return mesh;
  };

  const reveal = curved(R + 0.008, 2.56, 1.28, start - 0.02, span + 0.04, M.wallShade, 22);
  group.add(reveal);

  [-1, 1].forEach((side) => {
    const leafStart = side < 0 ? start + 0.015 : center + 0.008;
    const leafSpan = half - 0.022;
    const lower = curved(R + 0.046, 1.08, 0.56, leafStart, leafSpan, M.trim, 18);
    lower.position.z = 0;
    group.add(lower);
    const upper = curved(R + 0.05, 0.86, 1.55, leafStart + 0.012, leafSpan - 0.024, M.glass, 18);
    group.add(upper);
    const midRail = curved(R + 0.055, 0.07, 1.1, leafStart - 0.004, leafSpan + 0.008, M.trim, 18);
    group.add(midRail);
    const topRail = curved(R + 0.055, 0.06, 2.0, leafStart - 0.004, leafSpan + 0.008, M.trim, 18);
    group.add(topRail);

    const panelTheta = leafStart + leafSpan / 2;
    [0.33, 0.77].forEach((py) => {
      const panel = curved(R + 0.058, 0.28, py, panelTheta - 0.17, 0.34, M.wallShade, 12);
      group.add(panel);
    });

    const edgeOuter = curved(R + 0.055, 2.0, 1.0, side < 0 ? leafStart - 0.006 : center - 0.008, 0.03, M.trim, 8);
    group.add(edgeOuter);
  });

  const seam = curved(R + 0.055, 2.0, 1.0, center - 0.006, 0.012, M.trimShade, 6);
  group.add(seam);

  const transomY = 2.24;
  const transom = curved(R + 0.052, 0.32, transomY, start + 0.05, span - 0.1, M.glass, 20);
  group.add(transom);
  const transomRailBottom = curved(R + 0.056, 0.05, 2.058, start, span, M.trim, 20);
  const transomRailTop = curved(R + 0.056, 0.07, 2.435, start, span, M.trim, 20);
  group.add(transomRailBottom, transomRailTop);
  [center - 0.2, center + 0.2].forEach((a) => {
    const muntin = curved(R + 0.058, 0.32, transomY, a - 0.006, 0.012, M.trim, 5);
    group.add(muntin);
  });

  const jambL = curved(R + 0.058, 2.6, 1.3, start - 0.008, 0.04, M.trim, 8);
  const jambR = curved(R + 0.058, 2.6, 1.3, start + span + 0.008, 0.04, M.trim, 8);
  const head = curved(R + 0.058, 0.11, 2.59, start - 0.02, span + 0.04, M.trim, 20);
  group.add(jambL, jambR, head);

  const threshold = curved(R + 0.034, 0.055, 0.026, start - 0.015, span + 0.03, M.stone, 20);
  group.add(threshold);

  [-1, 1].forEach((side) => {
    const a = center + side * 0.09;
    const hx = (R + 0.075) * Math.sin(a);
    const hz = (R + 0.075) * Math.cos(a);
    const handle = cylinderBetween(
      new THREE.Vector3(hx, 1.0, hz),
      new THREE.Vector3(hx, 1.27, hz),
      0.021,
      M.brass,
      7,
    );
    group.add(handle);
    const rose = box(0.075, 0.13, 0.02, M.brass);
    rose.position.set(hx - Math.sin(a) * 0.012, 1.13, hz - Math.cos(a) * 0.012);
    rose.rotation.y = a;
    group.add(rose);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 6), M.brass);
    knob.position.set(hx, 1.0, hz);
    group.add(knob);
  });

  // curved steps down to the pavement
  const upper = markShadow(new THREE.Mesh(arcSlabGeometry(1.48, 1.98, start + 0.06, start + span - 0.06, 0.22, 34), M.stoneLight));
  const lower = markShadow(new THREE.Mesh(arcSlabGeometry(1.98, 2.3, start + 0.03, start + span - 0.03, 0.11, 34), M.stone));
  const steps = new THREE.Group();
  steps.add(upper, lower);
  steps.position.y = -B.plinth;

  const lightAngle = Math.PI / 4;
  const plaque = box(0.32, 0.15, 0.025, M.brass);
  plaque.position.set((R + 0.075) * Math.sin(lightAngle), 2.63, (R + 0.075) * Math.cos(lightAngle));
  plaque.rotation.y = lightAngle;
  group.add(plaque);

  const porch = new THREE.Group();
  const armA = new THREE.Vector3((R + 0.06) * Math.sin(lightAngle), 2.96, (R + 0.06) * Math.cos(lightAngle));
  const armB = new THREE.Vector3((R + 0.31) * Math.sin(lightAngle), 2.96, (R + 0.31) * Math.cos(lightAngle));
  const arm = cylinderBetween(armA, armB, 0.02, M.iron, 6);
  porch.add(arm);
  const hook = cylinderBetween(
    new THREE.Vector3(armB.x, 2.96, armB.z),
    new THREE.Vector3(armB.x, 2.88, armB.z),
    0.012,
    M.iron,
    5,
  );
  porch.add(hook);
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.2, 6), M.lampGlass);
  lanternGlass.position.set(armB.x, 2.79, armB.z);
  lanternGlass.castShadow = false;
  porch.add(lanternGlass);
  const lanternCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.05, 6), M.iron);
  lanternCap.position.set(armB.x, 2.905, armB.z);
  porch.add(lanternCap);
  const lanternTip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), M.iron);
  lanternTip.position.set(armB.x, 2.68, armB.z);
  porch.add(lanternTip);
  group.add(porch);

  const glowSprite = new THREE.Sprite(M.halo.clone());
  glowSprite.material.opacity = 0;
  glowSprite.scale.setScalar(1.25);
  glowSprite.position.set(armB.x, 2.79, armB.z);
  group.add(glowSprite);

  const light = new THREE.PointLight(0xffb264, 0, 6, 1.8);
  light.position.set(armB.x, 2.82, armB.z);
  group.add(light);

  group.add(steps);
  return { group, porchLight: light, glowSprite, plaque };
}

export function createBuilding(M) {
  const group = new THREE.Group();
  group.position.y = GROUND_Y;

  addSolid(group, B, 0.075, B.plinth, 0, M.stone);
  const body = addSolid(group, B, 0, B.f2Top - B.plinth, B.plinth, M.wall);
  body.receiveShadow = true;

  addBand(group, B.f1Top, B.band, 0.055, M.trim);
  addBand(group, B.f2Top - 0.015, 0.13, 0.1, M.trim);
  addBand(group, B.f2Top - 0.15, 0.05, 0.045, M.trimShade);

  const third = addSolid(group, thirdBounds(), 0, B.f3Top - (B.f2Top + 0.1), B.f2Top + 0.1, M.wall, 40);
  third.receiveShadow = true;

  const roof = addSolid(group, thirdBounds(-0.19), 0, 0.09, B.f3Top, M.stone, 36);
  roof.receiveShadow = true;

  const parapetOuter = footprintShape(thirdBounds(0.045));
  const holeShape = footprintShape(thirdBounds(-0.16));
  const holePts = holeShape.getPoints(40).reverse();
  parapetOuter.holes.push(new THREE.Path(holePts));
  const parapetGeo = extrusionFromShape(parapetOuter, B.parapet - B.f3Top, 40);
  const parapet = markShadow(new THREE.Mesh(parapetGeo, M.trim));
  parapet.position.y = B.f3Top;
  group.add(parapet);

  const chimney = new THREE.Group();
  const stack = box(0.55, 0.82, 0.5, M.trimShade);
  stack.position.set(-2.5, B.f3Top + 0.45, -2.65);
  chimney.add(stack);
  const cap = box(0.72, 0.09, 0.66, M.stone);
  cap.position.set(-2.5, B.f3Top + 0.9, -2.65);
  chimney.add(cap);
  [-2.66, -2.34].forEach((x) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.35, 8), M.terracotta);
    pot.position.set(x, B.f3Top + 1.1, -2.65);
    pot.castShadow = true;
    chimney.add(pot);
  });
  group.add(chimney);

  const frontZ = B.z1 + 0.006;
  const rightX = B.x1 + 0.006;
  const thirdFrontZ = B.z1 - B.inset + 0.006;
  const thirdRightX = B.x1 - B.inset + 0.006;

  const addAt = (win, position, rotationY = 0) => {
    win.position.copy(position);
    win.rotation.y = rotationY;
    group.add(win);
  };

  // ground floor
  addAt(windowBase(M, { w: 1.55, h: 1.8, style: 'sash' }), new THREE.Vector3(-3.02, 1.7, frontZ));
  addAt(windowBase(M, { w: 0.86, h: 1.52, style: 'tall', glass: M.glassDim }), new THREE.Vector3(0.18, 1.72, frontZ));
  addAt(windowBase(M, { w: 1.28, h: 1.7, style: 'sash' }), new THREE.Vector3(rightX, 1.7, -1.35), Math.PI / 2);

  // second floor
  addAt(windowBase(M, { w: 1.02, h: 1.58, style: 'french' }), new THREE.Vector3(-2.32, 4.03, frontZ));
  addAt(windowBase(M, { w: 1.02, h: 1.58, style: 'french', glass: M.glassDim }), new THREE.Vector3(-1.08, 4.03, frontZ));
  addAt(windowBase(M, { w: 1.02, h: 1.58, style: 'french' }), new THREE.Vector3(rightX, 4.03, -0.62), Math.PI / 2);
  addAt(windowBase(M, { w: 1.02, h: 1.58, style: 'french' }), new THREE.Vector3(rightX, 4.03, -1.58), Math.PI / 2);

  // third floor tall windows
  [-2.66, -1.25, 0.16].forEach((x) => {
    addAt(windowBase(M, { w: 0.8, h: 1.52, style: 'tall' }), new THREE.Vector3(x, 6.18, thirdFrontZ));
  });
  [-2.72, -1.28, 0.06].forEach((z) => {
    addAt(windowBase(M, { w: 0.8, h: 1.52, style: 'tall', glass: M.glassDim }), new THREE.Vector3(thirdRightX, 6.18, z), Math.PI / 2);
  });

  // secondary windows on the quieter side walls
  const leftX = B.x0 - 0.006;
  const leftThirdX = B.x0 + B.inset - 0.006;
  const backZ = B.z0 - 0.006;
  const backThirdZ = B.z0 + B.inset - 0.006;
  [-2.78, -0.92].forEach((z) => {
    addAt(secondaryWindow(M, { w: 1.05, h: 1.62 }), new THREE.Vector3(leftX, 1.74, z), -Math.PI / 2);
    addAt(secondaryWindow(M, { w: 0.98, h: 1.52 }), new THREE.Vector3(leftX, 4.02, z), -Math.PI / 2);
    addAt(secondaryWindow(M, { w: 0.78, h: 1.4 }), new THREE.Vector3(leftThirdX, 6.15, z), -Math.PI / 2);
  });
  [-2.7, -0.75].forEach((x) => {
    addAt(secondaryWindow(M, { w: 1.05, h: 1.62 }), new THREE.Vector3(x, 1.74, backZ), Math.PI);
    addAt(secondaryWindow(M, { w: 0.98, h: 1.52 }), new THREE.Vector3(x, 4.02, backZ), Math.PI);
    addAt(secondaryWindow(M, { w: 0.78, h: 1.4 }), new THREE.Vector3(x, 6.15, backThirdZ), Math.PI);
  });

  const door = makeDoor(M, B.arcX, B.arcZ);
  group.add(door.group);
  group.add(makeBalconyFloor(M));
  group.add(makeRailing(M));
  const awning = makeAwning(M, makeAwningSamples());
  group.add(awning.group);

  const downpipe = (x, z) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 6.55, 8), M.trimShade);
    pipe.position.set(x, 3.5, z);
    pipe.castShadow = true;
    group.add(pipe);
    [1.2, 2.6, 4.0, 5.4].forEach((y) => {
      const bracket = box(0.13, 0.045, 0.06, M.iron);
      bracket.position.set(x - 0.055, y, z + 0.01);
      group.add(bracket);
    });
  };
  downpipe(B.x0 + 0.09, B.z1 + 0.055);
  downpipe(B.x1 + 0.055, B.z0 + 0.7);

  const shadow = contactShadow(M.contactMat, 8.6, 8.4, 0.52);
  shadow.position.set(-0.9, 0.004, -1.05);
  group.add(shadow);

  return {
    group,
    doorLight: door.porchLight,
    doorGlow: door.glowSprite,
    awningLight: awning.awningLight,
    awningGlows: awning.awningGlows,
    windowMats: [M.glass, M.glassDim],
  };
}
