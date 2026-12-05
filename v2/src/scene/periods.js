import * as THREE from 'three';

const PRESETS = {
  day: {
    label: '白天',
    sky: {
      top: '#d9e6f5',
      mid: '#f1eae2',
      bottom: '#c9d2e4',
      glow: '#fff2d4',
      glowPos: [0.7, 0.76],
      glowStrength: 0.2,
      vignette: 0.15,
    },
    exposure: 1.02,
    bloomStrength: 0.12,
    bloomThreshold: 0.92,
    sun: { color: '#fff5e2', intensity: 2.7, position: [12.5, 16.5, 10.5] },
    hemi: { sky: '#dce8f8', ground: '#c9bda8', intensity: 0.95 },
    ambient: { color: '#c6d2e6', intensity: 0.5 },
    fill: { color: '#aebbd6', intensity: 0.42, position: [-11, 7.5, -8] },
    glassEmissive: 0,
    glassDimEmissive: 0,
    flowerEmissive: 0.07,
    lamp: 0,
    door: 0,
  },
  dusk: {
    label: '黄昏',
    sky: {
      top: '#8f9ac5',
      mid: '#efc0a4',
      bottom: '#6f7394',
      glow: '#ffbd78',
      glowPos: [0.77, 0.54],
      glowStrength: 0.6,
      vignette: 0.24,
    },
    exposure: 1.0,
    bloomStrength: 0.3,
    bloomThreshold: 0.8,
    sun: { color: '#ffc089', intensity: 1.75, position: [10.5, 7.2, 13.5] },
    hemi: { sky: '#b9aad2', ground: '#8c786e', intensity: 0.72 },
    ambient: { color: '#9187b8', intensity: 0.52 },
    fill: { color: '#ffae7d', intensity: 0.28, position: [-8, 6, -10] },
    glassEmissive: 0.36,
    glassDimEmissive: 0.42,
    flowerEmissive: 0.09,
    lamp: 0.55,
    door: 0.5,
  },
  night: {
    label: '夜晚',
    sky: {
      top: '#1d2340',
      mid: '#3f3f68',
      bottom: '#141a2e',
      glow: '#8d7ccd',
      glowPos: [0.64, 0.72],
      glowStrength: 0.34,
      vignette: 0.34,
    },
    exposure: 1.04,
    bloomStrength: 0.34,
    bloomThreshold: 0.78,
    sun: { color: '#93a5ea', intensity: 0.56, position: [-8.5, 12.5, 7.5] },
    hemi: { sky: '#4b568c', ground: '#272336', intensity: 0.46 },
    ambient: { color: '#3c4272', intensity: 0.38 },
    fill: { color: '#6d70b4', intensity: 0.24, position: [9, 7, -9] },
    glassEmissive: 1.05,
    glassDimEmissive: 0.88,
    flowerEmissive: 0.17,
    lamp: 1,
    door: 1,
  },
};

function buildState(p) {
  return {
    skyTop: new THREE.Color(p.sky.top),
    skyMid: new THREE.Color(p.sky.mid),
    skyBottom: new THREE.Color(p.sky.bottom),
    glowColor: new THREE.Color(p.sky.glow),
    glowPos: new THREE.Vector2(p.sky.glowPos[0], p.sky.glowPos[1]),
    glowStrength: p.sky.glowStrength,
    vignette: p.sky.vignette,
    exposure: p.exposure,
    bloomStrength: p.bloomStrength,
    bloomThreshold: p.bloomThreshold,
    sunColor: new THREE.Color(p.sun.color),
    sunIntensity: p.sun.intensity,
    sunPos: new THREE.Vector3(...p.sun.position),
    hemiSky: new THREE.Color(p.hemi.sky),
    hemiGround: new THREE.Color(p.hemi.ground),
    hemiIntensity: p.hemi.intensity,
    ambientColor: new THREE.Color(p.ambient.color),
    ambientIntensity: p.ambient.intensity,
    fillColor: new THREE.Color(p.fill.color),
    fillIntensity: p.fill.intensity,
    fillPos: new THREE.Vector3(...p.fill.position),
    glassEmissive: p.glassEmissive,
    glassDimEmissive: p.glassDimEmissive,
    flowerEmissive: p.flowerEmissive,
    lamp: p.lamp,
    door: p.door,
  };
}

const cloneState = (s) => {
  const out = {};
  for (const [key, value] of Object.entries(s)) {
    if (value && value.isColor) out[key] = value.clone();
    else if (value && value.isVector2) out[key] = value.clone();
    else if (value && value.isVector3) out[key] = value.clone();
    else out[key] = value;
  }
  return out;
};

const lerp = (a, b, k) => a + (b - a) * k;

export class Periods {
  constructor({ backdrop, lights, materials, renderer, bloom, lamps, doorLight, doorGlow, awningLight, awningGlows }) {
    this.backdrop = backdrop;
    this.lights = lights;
    this.materials = materials;
    this.renderer = renderer;
    this.bloom = bloom;
    this.lamps = lamps;
    this.doorLight = doorLight;
    this.doorGlow = doorGlow;
    this.awningLight = awningLight;
    this.awningGlows = awningGlows ?? [];
    this.mode = 'day';
    this.current = buildState(PRESETS.day);
    this.target = buildState(PRESETS.day);
    this.apply(this.current);
    this.onChange = null;
  }

  setMode(mode, immediate = false) {
    if (!PRESETS[mode]) return;
    this.mode = mode;
    this.target = buildState(PRESETS[mode]);
    if (immediate) {
      this.current = cloneState(this.target);
      this.apply(this.current);
    }
    if (this.onChange) this.onChange(mode, PRESETS[mode].label);
  }

  step(dt) {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 3.2);
    const c = this.current;
    const t = this.target;
    c.skyTop.lerp(t.skyTop, k);
    c.skyMid.lerp(t.skyMid, k);
    c.skyBottom.lerp(t.skyBottom, k);
    c.glowColor.lerp(t.glowColor, k);
    c.glowPos.lerp(t.glowPos, k);
    c.glowStrength = lerp(c.glowStrength, t.glowStrength, k);
    c.vignette = lerp(c.vignette, t.vignette, k);
    c.exposure = lerp(c.exposure, t.exposure, k);
    c.bloomStrength = lerp(c.bloomStrength, t.bloomStrength, k);
    c.bloomThreshold = lerp(c.bloomThreshold, t.bloomThreshold, k);
    c.sunColor.lerp(t.sunColor, k);
    c.sunIntensity = lerp(c.sunIntensity, t.sunIntensity, k);
    c.sunPos.lerp(t.sunPos, k);
    c.hemiSky.lerp(t.hemiSky, k);
    c.hemiGround.lerp(t.hemiGround, k);
    c.hemiIntensity = lerp(c.hemiIntensity, t.hemiIntensity, k);
    c.ambientColor.lerp(t.ambientColor, k);
    c.ambientIntensity = lerp(c.ambientIntensity, t.ambientIntensity, k);
    c.fillColor.lerp(t.fillColor, k);
    c.fillIntensity = lerp(c.fillIntensity, t.fillIntensity, k);
    c.fillPos.lerp(t.fillPos, k);
    c.glassEmissive = lerp(c.glassEmissive, t.glassEmissive, k);
    c.glassDimEmissive = lerp(c.glassDimEmissive, t.glassDimEmissive, k);
    c.flowerEmissive = lerp(c.flowerEmissive, t.flowerEmissive, k);
    c.lamp = lerp(c.lamp, t.lamp, k);
    c.door = lerp(c.door, t.door, k);
    this.apply(c);
  }

  apply(s) {
    const u = this.backdrop.uniforms;
    u.uTop.value.copy(s.skyTop);
    u.uMid.value.copy(s.skyMid);
    u.uBottom.value.copy(s.skyBottom);
    u.uGlowColor.value.copy(s.glowColor);
    u.uGlowPos.value.copy(s.glowPos);
    u.uGlowStrength.value = s.glowStrength;
    u.uVignette.value = s.vignette;

    this.renderer.toneMappingExposure = s.exposure;
    this.bloom.strength = s.bloomStrength;
    this.bloom.threshold = s.bloomThreshold;

    const { sun, hemi, ambient, fill } = this.lights;
    sun.color.copy(s.sunColor);
    sun.intensity = s.sunIntensity;
    sun.position.copy(s.sunPos);
    hemi.color.copy(s.hemiSky);
    hemi.groundColor.copy(s.hemiGround);
    hemi.intensity = s.hemiIntensity;
    ambient.color.copy(s.ambientColor);
    ambient.intensity = s.ambientIntensity;
    fill.color.copy(s.fillColor);
    fill.intensity = s.fillIntensity;
    fill.position.copy(s.fillPos);

    const M = this.materials;
    M.glass.emissiveIntensity = s.glassEmissive;
    M.glassDim.emissiveIntensity = s.glassDimEmissive;
    M.flower.emissiveIntensity = s.flowerEmissive;
    M.flowerPuff.emissiveIntensity = s.flowerEmissive * 0.9;
    M.petal.emissiveIntensity = s.flowerEmissive * 0.8;
    M.lampGlass.emissiveIntensity = 0.04 + s.lamp * 1.7;

    for (let i = 0; i < this.lamps.length; i += 1) {
      const entry = this.lamps[i];
      const base = i === 0 ? 38 : 26;
      entry.light.intensity = base * s.lamp;
      entry.light.visible = s.lamp > 0.02;
      entry.halo.material.opacity = s.lamp * (i === 0 ? 0.66 : 0.5);
    }

    this.doorLight.intensity = 1.6 * s.door;
    this.doorLight.visible = s.door > 0.02;
    this.doorGlow.material.opacity = 0.2 * s.door;
    this.doorGlow.visible = s.door > 0.02;

    if (this.awningLight) {
      this.awningLight.intensity = 4.2 * s.lamp;
      this.awningLight.visible = s.lamp > 0.02;
      this.awningGlows.forEach((glow) => {
        glow.material.opacity = 0.22 * s.lamp;
        glow.visible = s.lamp > 0.02;
      });
    }
  }
}

export const PERIOD_LABELS = {
  day: PRESETS.day.label,
  dusk: PRESETS.dusk.label,
  night: PRESETS.night.label,
};
