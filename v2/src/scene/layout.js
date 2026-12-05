export const BASE_SIZE = 15.2;
export const BASE_HALF = BASE_SIZE / 2;
export const GROUND_Y = 0.58;
export const ROAD_Y = 0.52;

export const BUILDING = {
  x0: -4.1,
  x1: 2.3,
  z0: -4.2,
  z1: 2.0,
  r: 1.5,
  arcX: 0.8,
  arcZ: 0.5,
  plinth: 0.22,
  f1Top: 2.72,
  band: 0.14,
  f2Top: 4.96,
  f3Top: 7.1,
  parapet: 7.4,
  inset: 0.22,
  r3: 1.28,
  balconyFloor: 3.16,
  balconyDepth: 0.62,
  railTop: 4.26,
  awningInY: 4.93,
  awningOutY: 4.62,
  awningInset: 0.12,
  awningDepth: 0.98,
};

export const TREES = [
  {
    id: 'front-left',
    x: -6.05,
    z: 2.55,
    height: 5.4,
    spread: 0.9,
    lean: [-0.2, -0.02],
    seed: 1107,
    hue: 0,
  },
  {
    id: 'front-right',
    x: 6.86,
    z: 5.45,
    height: 6.0,
    spread: 0.72,
    lean: [0.26, -0.13],
    seed: 2309,
    hue: 0.08,
  },
  {
    id: 'left-mid',
    x: -6.35,
    z: -1.75,
    height: 7.15,
    spread: 0.92,
    lean: [-0.2, 0.02],
    seed: 3719,
    hue: -0.04,
  },
  {
    id: 'right-mid',
    x: 6.65,
    z: -1.35,
    height: 7.25,
    spread: 0.9,
    lean: [0.22, 0.06],
    seed: 4127,
    hue: 0.05,
  },
  {
    id: 'back-left',
    x: -4.9,
    z: -6.05,
    height: 8.95,
    spread: 0.84,
    lean: [-0.22, -0.12],
    seed: 5303,
    hue: -0.02,
  },
  {
    id: 'back-center',
    x: -0.15,
    z: -6.55,
    height: 9.5,
    spread: 0.86,
    lean: [0.03, -0.14],
    seed: 6701,
    hue: 0.03,
  },
  {
    id: 'back-right',
    x: 4.95,
    z: -5.9,
    height: 8.85,
    spread: 0.84,
    lean: [0.22, -0.12],
    seed: 7907,
    hue: -0.06,
  },
];

export const CAMERA_HOME = {
  position: [18.48, 10.47, 24.22],
  target: [0.3, 3.5, 0.1],
  fov: 34,
};

export const LAYOUT = {
  streetFrontZ: [3.4, 6.0],
  streetRightX: [4.2, 6.0],
  farZ: 6.0,
  farX: 6.0,
};

export const PALETTE = {
  cream: 0xf2e7d4,
  creamLight: 0xfbf4e4,
  creamShade: 0xe4d6c0,
  stone: 0xd6cbba,
  sidewalk: 0xe5dccd,
  road: 0x555c6b,
  bark: 0x4f392c,
  iron: 0x2e2b31,
  osmanthusDeep: 0x3e5a35,
  osmanthus: 0x5c7a4a,
  osmanthusLight: 0x8fa86a,
  osmanthusPale: 0xc9d5a6,
  gold: 0xf2b83c,
  goldDeep: 0xd99424,
  warm: 0xffb264,
};

export function treePitPosition(tree) {
  return { x: tree.x, z: tree.z, y: GROUND_Y };
}
