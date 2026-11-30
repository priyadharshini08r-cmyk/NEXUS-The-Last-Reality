import * as THREE from 'three';

export const ENEMY_TYPES = {
  DRONE: {
    id: 'DRONE',
    name: 'MK-II RECON DRONE',
    hp: 65,
    shield: 0,
    speed: 4.8,
    radius: 0.65,
    hoverY: 2.1,
    fireRate: 1.35,
    damage: 10,
    sightRange: 24,
    attackRange: 18,
    color: 0x38bdf8,
  },
  SENTINEL: {
    id: 'SENTINEL',
    name: 'SENTINEL EXO-UNIT',
    hp: 130,
    shield: 45,
    speed: 3.4,
    radius: 0.62,
    hoverY: 0,
    fireRate: 1.05,
    damage: 14,
    sightRange: 28,
    attackRange: 22,
    color: 0xef4444,
  },
  HEAVY: {
    id: 'HEAVY',
    name: 'AEGIS ENFORCER MECH',
    hp: 250,
    shield: 90,
    speed: 2.4,
    radius: 0.85,
    hoverY: 0,
    fireRate: 0.85,
    damage: 18,
    sightRange: 30,
    attackRange: 24,
    color: 0xf59e0b,
  },
  BOSS: {
    id: 'BOSS',
    name: 'NEXUS-09 "THE ARCHITECT"',
    hp: 1150,
    shield: 320,
    speed: 3.6,
    radius: 1.55,
    hoverY: 0.6,
    fireRate: 0.72,
    damage: 20,
    sightRange: 50,
    attackRange: 42,
    color: 0xef4444,
  },
};

export function createEnemyMesh(typeId) {
  const group = new THREE.Group();
  const armorDark = new THREE.MeshStandardMaterial({ color: 0x161f2c, metalness: 0.88, roughness: 0.3 });
  const armorMid = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.84, roughness: 0.35 });
  const hitParts = [];

  if (typeId === 'DRONE') {
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), armorDark);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.08, 8, 24),
      armorMid
    );
    ring.rotation.x = Math.PI / 2;
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 3.0,
    });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), eyeMat);
    eye.position.set(0, 0, 0.36);

    // 4 rotor pods
    [
      [0.52, 0.1, 0.52],
      [-0.52, 0.1, 0.52],
      [0.52, 0.1, -0.52],
      [-0.52, 0.1, -0.52],
    ].forEach(([rx, ry, rz]) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10), armorMid);
      pod.position.set(rx, ry, rz);
      group.add(pod);
    });

    group.add(core, ring, eye);
    hitParts.push({ mesh: core, crit: false }, { mesh: eye, crit: true });
    return { group, eyeMat, hitParts, shieldMesh: null };
  }

  if (typeId === 'SENTINEL' || typeId === 'HEAVY') {
    const scale = typeId === 'HEAVY' ? 1.28 : 1.0;
    const accent = typeId === 'HEAVY' ? 0xf59e0b : 0xef4444;

    // Legs
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.28), armorDark);
    legL.position.set(-0.22, 0.46, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.28), armorDark);
    legR.position.set(0.22, 0.46, 0);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.85, 0.46), armorMid);
    torso.position.set(0, 1.32, 0);
    torso.castShadow = true;

    // Chest reactor core
    const chestMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 2.2,
    });
    const chestCore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.49), chestMat);
    chestCore.position.set(0, 1.38, 0);

    // Head & Visor
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.38), armorDark);
    head.position.set(0, 1.96, 0);
    const visorMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 3.2,
    });
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.4), visorMat);
    visor.position.set(0, 1.98, 0.02);

    // Weapon Arm
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.78), armorDark);
    armR.position.set(0.48, 1.32, 0.24);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), armorDark);
    armL.position.set(-0.48, 1.24, 0);

    // Energy Shield Aura
    const shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 18, 14),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.24,
      })
    );
    shieldMesh.position.set(0, 1.2, 0);

    group.add(legL, legR, torso, chestCore, head, visor, armR, armL, shieldMesh);
    group.scale.setScalar(scale);
    hitParts.push(
      { mesh: torso, crit: false },
      { mesh: head, crit: true },
      { mesh: visor, crit: true },
      { mesh: legL, crit: false },
      { mesh: legR, crit: false }
    );
    return { group, eyeMat: visorMat, hitParts, shieldMesh, legL, legR };
  }

  // BOSS: NEXUS-09 "THE ARCHITECT"
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 1.4), armorDark);
  chassis.position.set(0, 2.2, 0);
  chassis.castShadow = true;

  const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 1.2), armorMid);
  shoulderL.position.set(-1.45, 2.75, 0);
  const shoulderR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 1.2), armorMid);
  shoulderR.position.set(1.45, 2.75, 0);

  const cannonL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.6, 12), armorMid);
  cannonL.rotation.x = Math.PI / 2;
  cannonL.position.set(-1.5, 2.0, 0.8);
  const cannonR = cannonL.clone();
  cannonR.position.set(1.5, 2.0, 0.8);

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 3.6,
  });
  const bossCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 1), eyeMat);
  bossCore.position.set(0, 2.35, 0.65);

  const headUnit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.9), armorDark);
  headUnit.position.set(0, 3.6, 0.1);
  const crownVisor = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 0.94), eyeMat);
  crownVisor.position.set(0, 3.65, 0.12);

  // Orbiting Shield Ring
  const bossRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.08, 10, 36),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 2.5 })
  );
  bossRing.position.set(0, 2.3, 0);
  bossRing.rotation.x = Math.PI / 2.2;

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.26 })
  );
  shieldMesh.position.set(0, 2.2, 0);

  group.add(chassis, shoulderL, shoulderR, cannonL, cannonR, bossCore, headUnit, crownVisor, bossRing, shieldMesh);
  hitParts.push(
    { mesh: chassis, crit: false },
    { mesh: bossCore, crit: true },
    { mesh: headUnit, crit: true },
    { mesh: shoulderL, crit: false },
    { mesh: shoulderR, crit: false }
  );

  return { group, eyeMat, hitParts, shieldMesh, bossRing, bossCore };
}
