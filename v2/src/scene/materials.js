import * as THREE from 'three';

const gradients = new Map();

function gradientMap(steps) {
  const key = steps.join(',');
  if (gradients.has(key)) return gradients.get(key);
  const data = new Uint8Array(steps.map((v) => Math.round(v * 255)));
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  gradients.set(key, tex);
  return tex;
}

function makeCanvasTexture(w, h, draw, { repeat = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

export function makePaverTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#dfd6c7';
    ctx.fillRect(0, 0, w, h);
    const rows = 4;
    const rh = h / rows;
    for (let row = 0; row < rows; row += 1) {
      const offset = row % 2 === 0 ? 0 : -rh / 2;
      for (let col = -1; col < rows + 1; col += 1) {
        const x = col * rh + offset;
        const y = row * rh;
        const tone = 224 + ((row * 7 + col * 13) % 5) * 2;
        ctx.fillStyle = `rgb(${tone + 3},${tone - 3},${tone - 14})`;
        ctx.fillRect(x + 2, y + 2, rh - 4, rh - 4);
      }
    }
    ctx.strokeStyle = 'rgba(158,146,128,0.55)';
    ctx.lineWidth = 2;
    for (let row = 0; row < rows; row += 1) {
      const y = row * rh;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const offset = row % 2 === 0 ? 0 : rh / 2;
      for (let col = 0; col < rows; col += 1) {
        const x = col * rh + offset;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rh);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 480; i += 1) {
      const x = (i * 137.5) % w;
      const y = (i * 71.3) % h;
      ctx.fillRect(x, y, 1.3, 1.3);
    }
    ctx.fillStyle = 'rgba(120,108,92,0.10)';
    for (let i = 0; i < 260; i += 1) {
      const x = (i * 97.7) % w;
      const y = (i * 53.9) % h;
      ctx.fillRect(x, y, 1.6, 1.6);
    }
  });
}

export function makeRoadTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7b8290';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3600; i += 1) {
      const x = (i * 97.31) % w;
      const y = (i * 57.77) % h;
      const a = 0.035 + ((i * 7) % 9) * 0.008;
      ctx.fillStyle = i % 3 === 0 ? `rgba(255,255,255,${a})` : `rgba(18,20,28,${a})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    ctx.fillStyle = 'rgba(255,235,205,0.035)';
    ctx.beginPath();
    ctx.ellipse(w * 0.72, h * 0.62, w * 0.3, h * 0.18, 0.4, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function makeAwningTexture() {
  const tex = makeCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f2e6cf';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      const g = ctx.createLinearGradient(x, 0, x + 8, 0);
      g.addColorStop(0, '#e4d2b5');
      g.addColorStop(0.32, '#fbf2e0');
      g.addColorStop(0.66, '#f4e8d1');
      g.addColorStop(1, '#ddc9aa');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 8, h);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function makeGlintTexture() {
  return makeCanvasTexture(
    128,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const band = (x, width, alpha) => {
        const g = ctx.createLinearGradient(x - width, 0, x + width, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.42, `rgba(238,246,255,${alpha})`);
        g.addColorStop(0.58, `rgba(255,255,255,${alpha * 1.2})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save();
        ctx.translate(x, 0);
        ctx.rotate(0.5);
        ctx.translate(-x, 0);
        ctx.fillStyle = g;
        ctx.fillRect(x - width * 2, -h, width * 4, h * 3);
        ctx.restore();
      };
      band(36, 26, 0.5);
      band(86, 13, 0.36);
      const veil = ctx.createLinearGradient(0, 0, w, h);
      veil.addColorStop(0, 'rgba(226,240,255,0.16)');
      veil.addColorStop(0.5, 'rgba(255,255,255,0.02)');
      veil.addColorStop(1, 'rgba(198,216,240,0.12)');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);
    },
    { repeat: false },
  );
}

export function makeWoodTexture() {
  return makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#8c6c46';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 56; i += 1) {
      const y = (i * 17.3) % h;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(74,52,30,0.24)' : 'rgba(214,189,150,0.20)';
      ctx.lineWidth = 0.8 + (i % 4) * 0.35;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + 2, w * 0.7, y - 2, w, y + 1);
      ctx.stroke();
    }
  });
}

export function makeHaloTexture() {
  return makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,228,180,1)');
      g.addColorStop(0.22, 'rgba(255,201,132,0.55)');
      g.addColorStop(0.55, 'rgba(255,184,105,0.16)');
      g.addColorStop(1, 'rgba(255,175,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { repeat: false },
  );
}

export function makeContactShadowTexture() {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(0,0,0,0.42)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.22)');
      g.addColorStop(0.75, 'rgba(0,0,0,0.06)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { repeat: false },
  );
}

export function createEnvironment(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#a8c4e8');
  sky.addColorStop(0.36, '#dbe7f5');
  sky.addColorStop(0.52, '#f6eee2');
  sky.addColorStop(0.58, '#d9cfc4');
  sky.addColorStop(0.72, '#948d92');
  sky.addColorStop(1, '#4d4a58');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);
  const sun = ctx.createRadialGradient(740, 176, 0, 740, 176, 90);
  sun.addColorStop(0, 'rgba(255,249,230,1)');
  sun.addColorStop(0.2, 'rgba(255,236,199,0.8)');
  sun.addColorStop(1, 'rgba(255,226,180,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = 'rgba(143,123,174,0.16)';
  ctx.beginPath();
  ctx.ellipse(300, 210, 190, 52, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(860, 245, 140, 34, -0.1, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  return env;
}

export function createMaterials() {
  const g4 = gradientMap([0.34, 0.6, 0.83, 1.0]);
  const g3 = gradientMap([0.42, 0.7, 1.0]);

  const toon = (color, gradient = g4, extra = {}) =>
    new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra });

  const paverTex = makePaverTexture();
  const roadTex = makeRoadTexture();
  const awningTex = makeAwningTexture();
  const glintTex = makeGlintTexture();
  const woodTex = makeWoodTexture();
  const halo = makeHaloTexture();
  const contact = makeContactShadowTexture();

  const M = {
    g3,
    g4,
    paverTex,
    roadTex,
    awningTex,
    haloTex: halo,
    contactTex: contact,

    base: toon(0xe9e1d2),
    baseSide: toon(0xdcd2c1),
    pavement: toon(0xe7dfd2, g4, { map: paverTex }),
    curb: toon(0xefe7da),
    road: toon(0xf0f2f6, g4, { map: roadTex }),
    paint: new THREE.MeshBasicMaterial({ color: 0xe9dfc9, toneMapped: false }),
    soil: toon(0x483a30, g3),
    stone: toon(0xcfc4b3),
    stoneLight: toon(0xe2d8c8),

    wall: toon(0xf2e7d4),
    wallShade: toon(0xe7dbc6),
    trim: toon(0xfbf4e4),
    trimShade: toon(0xe3d5bf),
    interior: toon(0x3b3541),
    darkRecess: toon(0x2f2b33),

    iron: new THREE.MeshStandardMaterial({
      color: 0x2c2a31,
      metalness: 0.82,
      roughness: 0.34,
      envMapIntensity: 1.15,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xd8d5cb,
      metalness: 0.94,
      roughness: 0.24,
      envMapIntensity: 1.25,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xc6a063,
      metalness: 0.92,
      roughness: 0.3,
      envMapIntensity: 1.3,
    }),

    glass: new THREE.MeshPhysicalMaterial({
      color: 0x91a6b9,
      metalness: 0.25,
      roughness: 0.075,
      transparent: true,
      opacity: 0.8,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.35,
      emissive: new THREE.Color(0xffb466),
      emissiveIntensity: 0,
    }),
    glassDim: new THREE.MeshPhysicalMaterial({
      color: 0x8798a8,
      metalness: 0.2,
      roughness: 0.12,
      transparent: true,
      opacity: 0.84,
      clearcoat: 0.8,
      envMapIntensity: 1.1,
      emissive: new THREE.Color(0xffa95a),
      emissiveIntensity: 0,
    }),
    glint: new THREE.MeshBasicMaterial({
      map: glintTex,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),

    bark: toon(0x74695d, g3),
    barkShade: toon(0x5f5449, g3),

    osmanthusFoliage: toon(0xffffff, g4),
    osmanthusLeaf: toon(0xffffff, g3, { side: THREE.DoubleSide }),
    flower: toon(0xffffff, g3, {
      side: THREE.DoubleSide,
      emissive: new THREE.Color(0xffa63a),
      emissiveIntensity: 0.05,
    }),
    flowerPuff: toon(0xffffff, g3, {
      emissive: new THREE.Color(0xf59a2e),
      emissiveIntensity: 0.05,
    }),
    petal: toon(0xffffff, g3, {
      side: THREE.DoubleSide,
      emissive: new THREE.Color(0xf28f2c),
      emissiveIntensity: 0.04,
    }),

    wood: toon(0x8a6a45, g3, { map: woodTex }),
    woodShade: toon(0x765737, g3),
    leaf: toon(0x718f6d, g3),
    leafLight: toon(0x94ac83, g3),
    terracotta: toon(0xbf7a5b, g3),
    awning: toon(0xf5ecd9, g4, {
      map: awningTex,
      side: THREE.DoubleSide,
    }),
    awningEdge: toon(0xe4d2b4),
    paper: toon(0xf3eee2),
    paperShade: toon(0xded6c6),
    posterInk: toon(0x5f6a3a),
    tyre: toon(0x2e2d33, g3),
    lampGlass: new THREE.MeshStandardMaterial({
      color: 0xfff2d8,
      emissive: new THREE.Color(0xffb15f),
      emissiveIntensity: 0.04,
      roughness: 0.35,
      metalness: 0.05,
      toneMapped: false,
    }),
    lampMetal: new THREE.MeshStandardMaterial({
      color: 0x262a2c,
      metalness: 0.8,
      roughness: 0.42,
      envMapIntensity: 0.9,
    }),
    contactMat: new THREE.MeshBasicMaterial({
      map: contact,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      toneMapped: false,
    }),
    halo: new THREE.SpriteMaterial({
      map: halo,
      color: 0xffc98a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  };

  return M;
}

export function cloneRepeating(texture, repeatX, repeatY, offsetX = 0, offsetY = 0) {
  const t = texture.clone();
  t.needsUpdate = true;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.offset.set(offsetX, offsetY);
  return t;
}
