import * as THREE from 'three';

export function markShadow(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export function box(w, h, d, material) {
  return markShadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material));
}

export function cylinder(rTop, rBottom, height, material, segments = 10) {
  return markShadow(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, height, segments), material));
}

const UP = new THREE.Vector3(0, 1, 0);

export function cylinderBetween(a, b, radius, material, segments = 6, radiusEnd = radius) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radiusEnd, radius, len, segments, 1);
  const mesh = markShadow(new THREE.Mesh(geo, material));
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  return mesh;
}

export function arcSlabGeometry(innerR, outerR, startAngle, endAngle, height, segments = 32) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, startAngle, endAngle, false);
  shape.absarc(0, 0, innerR, endAngle, startAngle, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: segments,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, height, 0);
  return geo;
}

export function extrusionFromShape(shape, height, segments = 40) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: segments,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, height, 0);
  return geo;
}

export function placeOnGround(mesh, y) {
  mesh.position.y = y;
  return mesh;
}

export function contactShadow(material, width, depth, opacity = 0.7) {
  const mat = material.clone();
  mat.opacity = opacity;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 2;
  mesh.receiveShadow = false;
  return mesh;
}

export function disposeObject(root) {
  root.traverse((child) => {
    if (child.isMesh) {
      child.geometry?.dispose?.();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => m?.dispose?.());
    }
  });
}
