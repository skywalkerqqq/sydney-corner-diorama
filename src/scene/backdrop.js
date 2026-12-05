import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uBottom;
  uniform vec3 uGlowColor;
  uniform vec2 uGlowPos;
  uniform float uGlowStrength;
  uniform float uAspect;
  uniform float uVignette;
  varying vec2 vUv;

  void main() {
    float v = clamp(vUv.y, 0.0, 1.0);
    vec3 col = mix(uBottom, uMid, smoothstep(0.0, 0.54, v));
    col = mix(col, uTop, smoothstep(0.5, 1.0, v));

    vec2 d = vUv - uGlowPos;
    d.x *= uAspect;
    float glow = exp(-dot(d, d) * 8.5) * uGlowStrength;
    col += uGlowColor * glow;

    vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
    float vig = smoothstep(0.34, 0.92, length(q));
    col *= 1.0 - vig * uVignette;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createBackdrop() {
  const uniforms = {
    uTop: { value: new THREE.Color('#dce8f4') },
    uMid: { value: new THREE.Color('#f0e9e1') },
    uBottom: { value: new THREE.Color('#c8cfe1') },
    uGlowColor: { value: new THREE.Color('#fff0cf') },
    uGlowPos: { value: new THREE.Vector2(0.68, 0.72) },
    uGlowStrength: { value: 0.24 },
    uAspect: { value: 1.7 },
    uVignette: { value: 0.18 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;

  return {
    mesh,
    uniforms,
    setAspect(aspect) {
      uniforms.uAspect.value = aspect;
    },
  };
}
