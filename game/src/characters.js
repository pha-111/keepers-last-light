// The two people in the lamp room: Bram the keeper (NPC) and Wren the apprentice
// (the player). Low-poly figures built from primitives, with a simple walk bob.
import * as THREE from 'three';

/** A hooded figure: robe cone, head, beard, hat and a lantern for Bram. */
export function makeKeeper() {
  const group = new THREE.Group();
  const robe = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.7, 10),
    new THREE.MeshLambertMaterial({ color: 0x4a3a5e }),
  );
  robe.position.y = 0.85;
  const shoulders = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0x4a3a5e }),
  );
  shoulders.scale.set(1.15, 0.7, 1);
  shoulders.position.y = 1.62;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 10),
    new THREE.MeshLambertMaterial({ color: 0xd9a986 }),
  );
  head.position.y = 1.98;
  const beard = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.55, 8),
    new THREE.MeshLambertMaterial({ color: 0xe8e2d2 }),
  );
  beard.position.set(0, 1.72, 0.16);
  beard.rotation.x = 0.25;
  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 0.5, 10),
    new THREE.MeshLambertMaterial({ color: 0x2e2438 }),
  );
  hat.position.y = 2.28;
  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12),
    new THREE.MeshLambertMaterial({ color: 0x2e2438 }),
  );
  brim.position.y = 2.06;
  // lantern in his left hand, warm glow
  const lantern = new THREE.Group();
  const cage = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.28, 0.2),
    new THREE.MeshLambertMaterial({ color: 0x3a2a1a }),
  );
  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.2, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xffc861 }),
  );
  lantern.add(cage, glow);
  lantern.position.set(-0.55, 1.15, 0.15);
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.6, 6),
    new THREE.MeshLambertMaterial({ color: 0x4a3a5e }),
  );
  arm.position.set(-0.45, 1.45, 0.1);
  arm.rotation.z = 0.5;
  group.add(robe, shoulders, head, beard, hat, brim, lantern, arm);
  group.userData.lanternGlow = glow;
  return group;
}

/** Wren, the apprentice: teal cloak, red scarf, small and quick. */
export function makeApprentice() {
  const group = new THREE.Group();
  const cloak = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 1.25, 10),
    new THREE.MeshLambertMaterial({ color: 0x35908a }),
  );
  cloak.position.y = 0.62;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 10),
    new THREE.MeshLambertMaterial({ color: 0xe8b890 }),
  );
  head.position.y = 1.42;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshLambertMaterial({ color: 0x3a2a1a }),
  );
  hair.position.y = 1.46;
  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.07, 8, 12),
    new THREE.MeshLambertMaterial({ color: 0xc23a2e }),
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.24;
  // legs that swing while walking
  const legMat = new THREE.MeshLambertMaterial({ color: 0x2a2a34 });
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.12), legMat);
  legL.position.set(-0.12, 0.2, 0);
  const legR = legL.clone();
  legR.position.x = 0.12;
  group.add(cloak, head, hair, scarf, legL, legR);
  group.userData.legL = legL;
  group.userData.legR = legR;
  group.userData.cloak = cloak;
  return group;
}

/**
 * Walks a figure toward a floor target. Returns true when it arrives.
 * Handles facing, leg swing and a small bob, so movement answers at once.
 */
export function stepWalk(figure, target, deltaSeconds, speed = 3.2) {
  const dx = target.x - figure.position.x;
  const dz = target.z - figure.position.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.12) {
    figure.userData.legL.rotation.x = 0;
    figure.userData.legR.rotation.x = 0;
    figure.position.y = 0;
    return true;
  }
  const step = Math.min(distance, speed * deltaSeconds);
  figure.position.x += (dx / distance) * step;
  figure.position.z += (dz / distance) * step;
  figure.rotation.y = Math.atan2(dx, dz);
  const phase = performance.now() / 130;
  figure.userData.legL.rotation.x = Math.sin(phase) * 0.7;
  figure.userData.legR.rotation.x = -Math.sin(phase) * 0.7;
  figure.position.y = Math.abs(Math.sin(phase)) * 0.05;
  return false;
}
