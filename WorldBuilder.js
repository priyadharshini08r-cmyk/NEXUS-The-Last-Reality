import * as THREE from 'three';

export class WorldBuilder {
  constructor(scene, materials) {
    this.scene = scene;
    this.mats = materials;
    this.colliders = []; // { minX, maxX, minY, maxY, minZ, maxZ, active: true, tag?: string }
    this.doors = []; // { id, meshLeft, meshRight, collider, isOpen, locked, lockReason, center, openAmount }
    this.interactables = []; // { id, type, label, sublabel, mesh, pos, radius, used, data }
    this.pickups = []; // { id, type, amount, mesh, pos, collected, baseY }
    this.animatedObjects = []; // { update(time, dt) }
    this.flickerLights = [];
    this.sector3Lights = [];
    this.armoryGate = null;
    this.skylineTraffic = [];
    this.rainParticles = null;
    this.steamParticles = [];
    this.bossCoreRings = [];
    this.purgeConsole = null;
  }

  addBox(x, y, z, w, h, d, mat, { collide = true, castShadow = true, receiveShadow = true, tag = null } = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    this.scene.add(mesh);

    let collider = null;
    if (collide) {
      collider = {
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        active: true,
        tag,
      };
      this.colliders.push(collider);
    }
    return { mesh, collider };
  }

  addWallWithDoorway(z, xMin, xMax, doorCenterX, doorWidth, height, mat) {
    const halfDoor = doorWidth / 2;
    const leftEnd = doorCenterX - halfDoor;
    const rightStart = doorCenterX + halfDoor;

    if (leftEnd > xMin) {
      const lw = leftEnd - xMin;
      this.addBox(xMin + lw / 2, height / 2, z, lw, height, 0.8, mat);
    }
    if (xMax > rightStart) {
      const rw = xMax - rightStart;
      this.addBox(rightStart + rw / 2, height / 2, z, rw, height, 0.8, mat);
    }
    // Header lintel above door
    const doorHeight = 3.6;
    if (height > doorHeight) {
      const hh = height - doorHeight;
      this.addBox(doorCenterX, doorHeight + hh / 2, z, doorWidth, hh, 0.8, mat);
    }
  }

  createDoor(id, x, z, width = 4.4, locked = false, lockReason = 'SEALED') {
    const group = new THREE.Group();
    const doorHeight = 3.6;
    const panelW = width / 2;

    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.88,
    });
    const stripColor = locked ? 0xef4444 : 0x38bdf8;
    const stripMat = new THREE.MeshStandardMaterial({
      color: stripColor,
      emissive: stripColor,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });

    const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(panelW, doorHeight, 0.45), doorMat);
    leftPanel.position.set(-panelW / 2, doorHeight / 2, 0);
    leftPanel.castShadow = true;
    leftPanel.receiveShadow = true;

    const leftStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorHeight - 0.5, 0.5), stripMat);
    leftStrip.position.set(panelW / 2 - 0.14, 0, 0);
    leftPanel.add(leftStrip);

    const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(panelW, doorHeight, 0.45), doorMat);
    rightPanel.position.set(panelW / 2, doorHeight / 2, 0);
    rightPanel.castShadow = true;
    rightPanel.receiveShadow = true;

    const rightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorHeight - 0.5, 0.5), stripMat);
    rightStrip.position.set(-panelW / 2 + 0.14, 0, 0);
    rightPanel.add(rightStrip);

    group.add(leftPanel, rightPanel);
    group.position.set(x, 0, z);
    this.scene.add(group);

    // Frame pillars
    this.addBox(x - width / 2 - 0.25, doorHeight / 2, z, 0.5, doorHeight, 1.0, this.mats.darkTrimMat);
    this.addBox(x + width / 2 + 0.25, doorHeight / 2, z, 0.5, doorHeight, 1.0, this.mats.darkTrimMat);

    const collider = {
      minX: x - width / 2,
      maxX: x + width / 2,
      minY: 0,
      maxY: doorHeight,
      minZ: z - 0.35,
      maxZ: z + 0.35,
      active: true,
      tag: `door_${id}`,
    };
    this.colliders.push(collider);

    const doorObj = {
      id,
      group,
      leftPanel,
      rightPanel,
      stripMat,
      panelW,
      collider,
      isOpen: false,
      locked,
      lockReason,
      openProgress: 0,
      center: new THREE.Vector3(x, 1.6, z),
    };
    this.doors.push(doorObj);

    this.interactables.push({
      id: `door_int_${id}`,
      type: 'door',
      label: locked ? `BLAST DOOR [${lockReason}]` : 'PNEUMATIC BLAST DOOR',
      sublabel: locked ? 'Requires security override' : 'Press [E] to open/close',
      pos: new THREE.Vector3(x, 1.5, z),
      radius: 3.4,
      used: false,
      data: doorObj,
    });

    return doorObj;
  }

  addCeilingLightStrip(x, y, z, length = 3.2, color = 0x93c5fd, intensity = 14, rotateY = false, flicker = false, registerSector3 = false) {
    const stripGeo = rotateY ? new THREE.BoxGeometry(length, 0.08, 0.28) : new THREE.BoxGeometry(0.28, 0.08, length);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 2.6,
      roughness: 0.2,
    });
    const strip = new THREE.Mesh(stripGeo, mat);
    strip.position.set(x, y, z);
    this.scene.add(strip);

    const light = new THREE.PointLight(color, intensity, 18, 1.6);
    light.position.set(x, y - 0.35, z);
    this.scene.add(light);

    const entry = { light, mat, baseIntensity: intensity, baseEmissive: 2.6, phase: Math.random() * 10 };
    if (flicker) this.flickerLights.push(entry);
    if (registerSector3) this.sector3Lights.push(entry);
    return entry;
  }

  addClueDatapad(id, clueId, x, y, z) {
    const group = new THREE.Group();
    const padGeo = new THREE.BoxGeometry(0.42, 0.04, 0.3);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.3,
      metalness: 0.85,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.22),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 2.0,
      })
    );
    screen.rotation.x = -Math.PI / 2;
    screen.position.y = 0.022;
    group.add(pad, screen);
    group.position.set(x, y, z);
    group.rotation.y = Math.random() * 0.8 - 0.4;
    this.scene.add(group);

    // Subtle beacon halo
    const beacon = new THREE.PointLight(0x38bdf8, 3.5, 4.5, 2);
    beacon.position.set(x, y + 0.35, z);
    this.scene.add(beacon);

    this.interactables.push({
      id,
      type: 'clue',
      label: 'ENCRYPTED DATAPAD',
      sublabel: 'Press [E] to decrypt log',
      mesh: group,
      beacon,
      pos: new THREE.Vector3(x, y, z),
      radius: 2.8,
      used: false,
      data: { clueId },
    });
  }

  addPickup(id, type, amount, x, y, z) {
    const group = new THREE.Group();
    let color = 0x10b981;
    let mesh;

    if (type === 'health') {
      color = 0x10b981;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.28, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.5 })
      );
      const cross = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.3, 0.1),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4 })
      );
      const cross2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.3, 0.24),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4 })
      );
      group.add(box, cross, cross2);
    } else if (type === 'ammo') {
      color = 0x38bdf8;
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.26, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.8 })
      );
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.07, 0.34),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.2 })
      );
      group.add(mesh, band);
    } else if (type === 'energy') {
      color = 0x22d3ee;
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.44, 12),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.25 })
      );
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.2, 12),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.6 })
      );
      group.add(cyl, core);
    } else if (type === 'rail_ammo') {
      color = 0xf59e0b;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.24, 0.3),
        new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.85, roughness: 0.3 })
      );
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.08, 0.32),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.5 })
      );
      group.add(box, band);
    } else if (type === 'weapon_pulse' || type === 'weapon_railgun') {
      color = type === 'weapon_railgun' ? 0xf59e0b : 0x38bdf8;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.22, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.25 })
      );
      const barrel = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.08, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.92, roughness: 0.2 })
      );
      barrel.position.set(0.5, 0.04, 0);
      const coil = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.06, 0.2),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.8 })
      );
      group.add(body, barrel, coil);
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.44, 24),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.35;
    group.add(ring);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.pickups.push({
      id,
      type,
      amount,
      mesh: group,
      pos: new THREE.Vector3(x, y, z),
      baseY: y,
      collected: false,
    });
  }

  build() {
    // 1. Atmosphere & Lighting
    this.scene.background = new THREE.Color(0x030712);
    this.scene.fog = new THREE.FogExp2(0x040914, 0.022);

    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x090d16, 0.42);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    dirLight.position.set(-30, 28, -20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 140;
    dirLight.shadow.camera.left = -40;
    dirLight.shadow.camera.right = 40;
    dirLight.shadow.camera.top = 40;
    dirLight.shadow.camera.bottom = -40;
    this.scene.add(dirLight);

    // 2. Continuous Sub-Facility Floor & Ceilings
    // Floor Sectors 1-3 (z from +11 to -82)
    this.addBox(0, -0.25, -35.5, 36, 0.5, 95, this.mats.floorMat, { castShadow: false });
    // Floor Sector 4 Core Chamber (z from -82 to -128)
    this.addBox(0, -0.25, -105, 46, 0.5, 46, this.mats.floorMat, { castShadow: false });

    // Ceilings Sectors 1-3 (h = 5.2)
    this.addBox(0, 5.45, -35.5, 36, 0.5, 95, this.mats.ceilingMat, { castShadow: false });
    // Ceiling Sector 4 Core Cathedral (h = 12.0)
    this.addBox(0, 12.25, -105, 46, 0.5, 46, this.mats.ceilingMat, { castShadow: false });

    // =========================================================================
    // SECTOR 1: CRYO-ATRIUM & PANORAMIC 2099 SKYLINE OBSERVATION DECK
    // x: [-12, 12], z: [+10, -14]
    // =========================================================================
    this.addBox(0, 2.6, 10.4, 24.8, 5.2, 0.8, this.mats.bulkheadMat); // South back wall
    this.addBox(12.4, 2.6, -2, 0.8, 5.2, 24.8, this.mats.bulkheadMat); // East wall

    // West Panoramic Window Wall (x = -12, z from +10 to -14)
    this.addBox(-12.2, 0.55, -2, 0.8, 1.1, 24, this.mats.bulkheadMat); // Low sill
    this.addBox(-12.2, 4.7, -2, 0.8, 1.0, 24, this.mats.bulkheadMat); // Top lintel
    this.addBox(-12.2, 2.6, -2, 0.15, 3.2, 23.6, this.mats.glassMat, { castShadow: false }); // Glass pane
    // Mullion beams
    [-8, -2, 4].forEach((mz) => {
      this.addBox(-12.15, 2.6, mz, 0.45, 5.0, 0.45, this.mats.darkTrimMat);
    });

    // Build 2099 Rainy Neon Megacity Skyline outside the glass (x < -18)
    this.buildNeonSkyline();

    // Cryo-Pods along East wall
    [5, 0.5, -4].forEach((cz, idx) => {
      this.addBox(9.6, 1.5, cz, 1.8, 3.0, 1.8, this.mats.darkTrimMat);
      const podColor = idx === 1 ? 0xef4444 : 0x38bdf8;
      const podGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 2.3, 16),
        new THREE.MeshStandardMaterial({
          color: podColor,
          emissive: podColor,
          emissiveIntensity: idx === 1 ? 0.6 : 1.1,
          transparent: true,
          opacity: 0.45,
          roughness: 0.15,
        })
      );
      podGlass.position.set(8.5, 1.35, cz);
      this.scene.add(podGlass);
      if (idx === 1) {
        const strobe = new THREE.PointLight(0xef4444, 8, 10);
        strobe.position.set(7.8, 2.6, cz);
        this.scene.add(strobe);
        this.flickerLights.push({ light: strobe, mat: podGlass.material, baseIntensity: 8, baseEmissive: 1.0, phase: 1.2 });
      }
    });

    // Weapon Pedestal & Clue 01 in Sector 1
    this.addBox(0, 0.45, 1.5, 1.3, 0.9, 1.1, this.mats.darkTrimMat);
    this.addPickup('pickup_pulse_starter', 'weapon_pulse', 1, 0, 1.18, 1.5);
    this.addPickup('pickup_s1_ammo', 'ammo', 32, -2.5, 0.45, 1.5);

    this.addBox(-9.2, 0.45, -3.2, 1.8, 0.9, 0.9, this.mats.darkTrimMat);
    this.addClueDatapad('int_clue_01', 'clue_01', -9.2, 0.95, -3.2);

    this.addCeilingLightStrip(0, 5.12, 4, 3.5, 0x7dd3fc, 13);
    this.addCeilingLightStrip(0, 5.12, -6, 3.5, 0x7dd3fc, 12, false, true);

    // Wall & Door 1 (Sector 1 -> Sector 2 at z = -14)
    this.addWallWithDoorway(-14, -12.4, 12.4, 0, 4.4, 5.2, this.mats.bulkheadMat);
    this.createDoor('sector1_exit', 0, -14, 4.4, false, 'UNLOCKED');

    // =========================================================================
    // SECTOR 2: UNDERGROUND BIO-RESEARCH LABS
    // x: [-14, 14], z: [-14, -44]
    // =========================================================================
    this.addBox(-14.4, 2.6, -29, 0.8, 5.2, 30.8, this.mats.labWallMat); // West wall
    this.addBox(14.4, 2.6, -29, 0.8, 5.2, 30.8, this.mats.labWallMat); // East wall

    // Bio-containment Specimen Vats on West side
    [-21, -28, -35].forEach((vz, idx) => {
      this.addBox(-9.5, 0.45, vz, 2.2, 0.9, 2.2, this.mats.darkTrimMat);
      this.addBox(-9.5, 4.5, vz, 2.2, 1.4, 2.2, this.mats.darkTrimMat);
      const vatFluid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 2.8, 18),
        new THREE.MeshStandardMaterial({
          color: idx === 1 ? 0x10b981 : 0x06b6d4,
          emissive: idx === 1 ? 0x059669 : 0x0891b2,
          emissiveIntensity: 1.25,
          transparent: true,
          opacity: 0.48,
          roughness: 0.1,
        })
      );
      vatFluid.position.set(-9.5, 2.35, vz);
      this.scene.add(vatFluid);

      // Suspended cyber-specimen silhouette inside vat
      const spec = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.28, 1.1, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.4, metalness: 0.6 })
      );
      spec.position.set(-9.5, 2.35, vz);
      this.scene.add(spec);

      const vLight = new THREE.PointLight(idx === 1 ? 0x10b981 : 0x22d3ee, 7, 10);
      vLight.position.set(-8.0, 2.5, vz);
      this.scene.add(vLight);
    });

    // Lab Benches & Cover on East side
    this.addBox(8.5, 0.5, -22, 4.2, 1.0, 1.6, this.mats.darkTrimMat);
    this.addBox(9.2, 0.5, -29, 4.2, 1.0, 1.8, this.mats.darkTrimMat);
    this.addBox(4.0, 0.65, -34, 2.4, 1.3, 1.2, this.mats.bulkheadMat); // Tactical cover barrier
    this.addBox(-3.8, 0.65, -26, 2.4, 1.3, 1.2, this.mats.bulkheadMat);

    // Lab Clue 02 + Pickups
    this.addClueDatapad('int_clue_02', 'clue_02', 9.2, 1.04, -29);
    this.addPickup('pickup_s2_med', 'health', 35, 8.5, 1.3, -22);
    this.addPickup('pickup_s2_ammo', 'ammo', 32, -4.0, 0.45, -34);
    this.addPickup('pickup_s2_energy', 'energy', 40, 9.2, 0.45, -38);

    this.addCeilingLightStrip(0, 5.12, -21, 3.6, 0xa5f3fc, 14);
    this.addCeilingLightStrip(0, 5.12, -31, 3.6, 0xa5f3fc, 12, false, true);
    this.addCeilingLightStrip(0, 5.12, -39, 3.6, 0x38bdf8, 12);

    // Bio-Containment Override Terminal beside Door 2
    this.addBox(3.4, 0.75, -42.8, 1.1, 1.5, 0.8, this.mats.darkTrimMat);
    const termScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 2.0 })
    );
    termScreen.position.set(3.4, 1.25, -42.38);
    this.scene.add(termScreen);
    const termLight = new THREE.PointLight(0xf59e0b, 6, 6);
    termLight.position.set(3.4, 1.6, -42.0);
    this.scene.add(termLight);

    // Wall & Door 2 (Sector 2 -> Sector 3 at z = -44)
    this.addWallWithDoorway(-44, -14.4, 14.4, 0, 4.4, 5.2, this.mats.bulkheadMat);
    const door2 = this.createDoor('sector2_exit', 0, -44, 4.4, true, 'BIO-OVERRIDE REQUIRED');

    this.interactables.push({
      id: 'bio_terminal',
      type: 'terminal_bio',
      label: 'BIO-CONTAINMENT OVERRIDE TERMINAL',
      sublabel: 'Press [E] to hack security lock',
      pos: new THREE.Vector3(3.4, 1.3, -42.4),
      radius: 3.0,
      used: false,
      data: { door: door2, screenMat: termScreen.material, light: termLight },
    });

    // =========================================================================
    // SECTOR 3: QUANTUM SERVER CONDUIT & ARMORY
    // x: [-16, 16], z: [-44, -82]
    // =========================================================================
    this.addBox(-16.4, 2.6, -63, 0.8, 5.2, 38.8, this.mats.bulkheadMat); // West wall
    this.addBox(16.4, 2.6, -63, 0.8, 5.2, 38.8, this.mats.bulkheadMat); // East wall

    // Quantum Server Monoliths (2 inner rows, 2 outer rows)
    const serverZ = [-52, -59, -66, -73];
    serverZ.forEach((sz) => {
      this.addBox(-5.2, 2.1, sz, 1.5, 4.2, 3.6, this.mats.serverMat);
      this.addBox(5.2, 2.1, sz, 1.5, 4.2, 3.6, this.mats.serverMat);
    });
    [-55, -67].forEach((sz) => {
      this.addBox(-11.2, 2.1, sz, 1.5, 4.2, 4.2, this.mats.serverMat);
      this.addBox(11.2, 2.1, sz, 1.5, 4.2, 4.2, this.mats.serverMat);
    });

    // Sector 3 lights (will shift to crimson on Blackout Ambush!)
    [-50, -60, -70, -78].forEach((lz) => {
      this.addCeilingLightStrip(0, 5.12, lz, 4.0, 0x38bdf8, 15, false, false, true);
    });

    // Clue 03 at entrance of Server Conduit
    this.addBox(-2.8, 0.45, -47.5, 1.2, 0.9, 0.8, this.mats.darkTrimMat);
    this.addClueDatapad('int_clue_03', 'clue_03', -2.8, 0.95, -47.5);

    // 3 Power Relays + glowing floor conduit guide strips
    const relays = [
      { id: 'relay_1', name: 'RELAY ALPHA (WEST)', x: -14.8, z: -54 },
      { id: 'relay_2', name: 'RELAY BETA (EAST)', x: 14.8, z: -64 },
      { id: 'relay_3', name: 'RELAY GAMMA (NORTH)', x: -13.5, z: -76 },
    ];
    relays.forEach((r) => {
      this.addBox(r.x, 1.1, r.z, 1.1, 2.2, 1.1, this.mats.darkTrimMat);
      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 2.5,
      });
      const orb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.45), beaconMat);
      orb.position.set(r.x, 1.5, r.z);
      this.scene.add(orb);
      const rLight = new THREE.PointLight(0xef4444, 6, 8);
      rLight.position.set(r.x > 0 ? r.x - 1 : r.x + 1, 1.8, r.z);
      this.scene.add(rLight);

      // Floor conduit strip leading toward center
      const stripLen = Math.abs(r.x) - 1.5;
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(stripLen, 0.03, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.5 })
      );
      strip.position.set(r.x / 2, 0.02, r.z);
      this.scene.add(strip);

      this.interactables.push({
        id: r.id,
        type: 'relay',
        label: r.name,
        sublabel: 'Press [E] to route quantum power',
        pos: new THREE.Vector3(r.x, 1.3, r.z),
        radius: 3.0,
        used: false,
        data: { beaconMat, light: rLight, stripMat: strip.material },
      });
    });

    // Sub-Level Armory Cage (NE corner of Sector 3: x from 9 to 16, z from -74 to -81)
    this.addBox(9.0, 2.6, -77.5, 0.6, 5.2, 8.0, this.mats.bulkheadMat);
    this.addBox(12.5, 4.4, -73.8, 7.0, 1.6, 0.6, this.mats.bulkheadMat);
    // Laser containment gate that drops once 3/3 relays are active
    const gateMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 2.2,
      transparent: true,
      opacity: 0.55,
    });
    const gateMesh = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.6, 0.2), gateMat);
    gateMesh.position.set(12.5, 1.8, -73.8);
    this.scene.add(gateMesh);
    const gateCollider = {
      minX: 9.2,
      maxX: 15.8,
      minY: 0,
      maxY: 3.6,
      minZ: -74.1,
      maxZ: -73.5,
      active: true,
      tag: 'armory_gate',
    };
    this.colliders.push(gateCollider);
    this.armoryGate = { mesh: gateMesh, collider: gateCollider };

    // VORTEX-9 Railgun & Supplies inside Armory
    this.addBox(12.8, 0.45, -78.2, 1.6, 0.9, 1.1, this.mats.darkTrimMat);
    this.addPickup('pickup_railgun', 'weapon_railgun', 1, 12.8, 1.18, -78.2);
    this.addPickup('pickup_armory_rail_ammo', 'rail_ammo', 8, 14.5, 0.45, -78.2);
    this.addPickup('pickup_armory_med', 'health', 50, 11.2, 0.45, -78.2);

    // Extra Sector 3 supplies
    this.addPickup('pickup_s3_ammo', 'ammo', 48, 0, 0.45, -62);
    this.addPickup('pickup_s3_energy', 'energy', 50, -14.2, 0.45, -68);
    this.addPickup('pickup_s3_med', 'health', 35, 14.2, 0.45, -52);

    // Wall & Door 3 (Core Blast Gate at z = -82)
    this.addWallWithDoorway(-82, -16.4, 16.4, 0, 4.8, 5.2, this.mats.bulkheadMat);
    this.createDoor('core_gate', 0, -82, 4.8, true, '3 POWER RELAYS REQUIRED');

    // =========================================================================
    // SECTOR 4: THE NEXUS CORE CHAMBER (BOSS ARENA)
    // x: [-22, 22], z: [-82, -126], ceiling y = 12
    // =========================================================================
    this.addBox(-22.4, 6, -104, 0.8, 12, 44.8, this.mats.bulkheadMat); // West wall
    this.addBox(22.4, 6, -104, 0.8, 12, 44.8, this.mats.bulkheadMat); // East wall
    this.addBox(0, 6, -126.4, 45.6, 12, 0.8, this.mats.bulkheadMat); // North far wall
    // Fill South wall flanks of Core Chamber connecting to Sector 3
    this.addBox(-19.4, 6, -82, 6.0, 12, 0.8, this.mats.bulkheadMat);
    this.addBox(19.4, 6, -82, 6.0, 12, 0.8, this.mats.bulkheadMat);
    this.addBox(0, 8.6, -82, 32.8, 6.8, 0.8, this.mats.bulkheadMat);

    // 4 Towering Coolant Cover Pillars
    const pillarCoords = [
      [-9.5, -96],
      [9.5, -96],
      [-9.5, -112],
      [9.5, -112],
    ];
    pillarCoords.forEach(([px, pz]) => {
      this.addBox(px, 6.0, pz, 2.6, 12.0, 2.6, this.mats.darkTrimMat);
      const glowBand = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 0.35, 2.7),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 2.4 })
      );
      glowBand.position.set(px, 2.8, pz);
      this.scene.add(glowBand);
      const glowBand2 = glowBand.clone();
      glowBand2.position.y = 7.5;
      this.scene.add(glowBand2);
    });

    // Overhead Rotating Holographic NEXUS Core Matrix
    const corePos = new THREE.Vector3(0, 8.2, -106);
    const coreSphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.75, 2),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.8,
        wireframe: true,
      })
    );
    coreSphere.position.copy(corePos);
    this.scene.add(coreSphere);
    this.bossCoreRings.push(coreSphere);

    [2.8, 3.8, 4.9].forEach((radius, i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.12, 12, 48),
        new THREE.MeshStandardMaterial({
          color: i === 1 ? 0xef4444 : 0x38bdf8,
          emissive: i === 1 ? 0xef4444 : 0x38bdf8,
          emissiveIntensity: 2.0,
          metalness: 0.8,
          roughness: 0.2,
        })
      );
      ring.position.copy(corePos);
      ring.rotation.x = i * 0.7;
      ring.rotation.y = i * 0.5;
      this.scene.add(ring);
      this.bossCoreRings.push(ring);
    });

    const coreLight = new THREE.PointLight(0x38bdf8, 42, 48, 1.3);
    coreLight.position.set(0, 8.0, -106);
    this.scene.add(coreLight);

    // Clue 05 & Arena Supplies
    this.addBox(-5.5, 0.45, -86, 1.2, 0.9, 0.8, this.mats.darkTrimMat);
    this.addClueDatapad('int_clue_05', 'clue_05', -5.5, 0.95, -86);

    this.addPickup('pickup_boss_ammo_w', 'ammo', 48, -18.5, 0.45, -104);
    this.addPickup('pickup_boss_rail_w', 'rail_ammo', 6, -18.5, 0.45, -107);
    this.addPickup('pickup_boss_med_w', 'health', 50, -18.5, 0.45, -101);

    this.addPickup('pickup_boss_ammo_e', 'ammo', 48, 18.5, 0.45, -104);
    this.addPickup('pickup_boss_energy_e', 'energy', 60, 18.5, 0.45, -107);
    this.addPickup('pickup_boss_med_e', 'health', 50, 18.5, 0.45, -101);

    // Central Override Console (activates after Boss is defeated!)
    this.addBox(0, 0.6, -121.5, 2.4, 1.2, 1.4, this.mats.darkTrimMat);
    const purgeMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0xef4444,
      emissiveIntensity: 0.6,
    });
    const purgeHolo = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 0.12), purgeMat);
    purgeHolo.position.set(0, 1.6, -121.5);
    this.scene.add(purgeHolo);
    const purgeLight = new THREE.PointLight(0x10b981, 0, 14);
    purgeLight.position.set(0, 2.5, -121.5);
    this.scene.add(purgeLight);

    this.purgeConsole = {
      id: 'core_purge_console',
      type: 'purge_console',
      label: 'CENTRAL NEURAL PURGE CONSOLE [LOCKED]',
      sublabel: 'Destroy NEXUS-09 to unlock override',
      pos: new THREE.Vector3(0, 1.4, -121.5),
      radius: 3.4,
      used: false,
      active: false,
      data: { holoMat: purgeMat, light: purgeLight },
    };
    this.interactables.push(this.purgeConsole);
  }

  buildNeonSkyline() {
    // Towering futuristic skyscrapers west of the Observation Window
    const towerSpecs = [
      { x: -34, z: -18, w: 12, h: 68, d: 12 },
      { x: -48, z: 6, w: 16, h: 86, d: 14 },
      { x: -38, z: 22, w: 11, h: 55, d: 11 },
      { x: -62, z: -26, w: 18, h: 95, d: 18 },
      { x: -52, z: -48, w: 14, h: 72, d: 14 },
      { x: -28, z: 2, w: 8, h: 48, d: 9 },
      { x: -72, z: 12, w: 20, h: 110, d: 20 },
    ];

    towerSpecs.forEach((t, idx) => {
      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), this.mats.skyscraperMat);
      bMesh.position.set(t.x, t.h / 2 - 22, t.z);
      this.scene.add(bMesh);

      // Neon rooftop spire / sign
      const neonColor = idx % 2 === 0 ? 0x38bdf8 : 0xf43f5e;
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(t.w * 0.7, 1.1, t.d * 0.7),
        new THREE.MeshStandardMaterial({ color: neonColor, emissive: neonColor, emissiveIntensity: 3.0 })
      );
      sign.position.set(t.x, t.h - 22 + 0.6, t.z);
      this.scene.add(sign);
    });

    // Flying Spinner Vehicle Light Trails in the night city
    for (let i = 0; i < 14; i++) {
      const col = i % 3 === 0 ? 0xf43f5e : 0x38bdf8;
      const craft = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.25, 2.2),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 3.5 })
      );
      const x = -22 - Math.random() * 40;
      const y = -6 + Math.random() * 24;
      const z = -50 + Math.random() * 90;
      craft.position.set(x, y, z);
      this.scene.add(craft);
      this.skylineTraffic.push({
        mesh: craft,
        speed: (8 + Math.random() * 14) * (i % 2 === 0 ? 1 : -1),
      });
    }

    // Rain particles outside window
    const rainCount = 650;
    const rainGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      positions[i * 3] = -14 - Math.random() * 28;
      positions[i * 3 + 1] = -8 + Math.random() * 26;
      positions[i * 3 + 2] = -25 + Math.random() * 45;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.14,
      transparent: true,
      opacity: 0.55,
    });
    this.rainParticles = new THREE.Points(rainGeo, rainMat);
    this.scene.add(this.rainParticles);
  }

  triggerSector3Blackout() {
    this.sector3Lights.forEach((entry) => {
      const crimson = new THREE.Color(0xef4444);
      entry.light.color.copy(crimson);
      entry.mat.color.copy(crimson);
      entry.mat.emissive.copy(crimson);
      entry.baseIntensity = 11;
      this.flickerLights.push(entry);
    });
  }

  restoreSector3Power() {
    this.sector3Lights.forEach((entry) => {
      const cyan = new THREE.Color(0x38bdf8);
      entry.light.color.copy(cyan);
      entry.mat.color.copy(cyan);
      entry.mat.emissive.copy(cyan);
      entry.baseIntensity = 18;
      entry.light.intensity = 18;
      entry.mat.emissiveIntensity = 2.6;
      const idx = this.flickerLights.indexOf(entry);
      if (idx !== -1) this.flickerLights.splice(idx, 1);
    });

    // Drop armory containment gate
    if (this.armoryGate) {
      this.armoryGate.mesh.visible = false;
      this.armoryGate.collider.active = false;
    }
  }

  activatePurgeConsole() {
    if (!this.purgeConsole) return;
    this.purgeConsole.active = true;
    this.purgeConsole.label = 'CENTRAL NEURAL PURGE CONSOLE';
    this.purgeConsole.sublabel = 'Press [E] to PURGE NEXUS-09 & Save Earth';
    this.purgeConsole.data.holoMat.color.setHex(0x10b981);
    this.purgeConsole.data.holoMat.emissive.setHex(0x10b981);
    this.purgeConsole.data.holoMat.emissiveIntensity = 3.2;
    this.purgeConsole.data.light.intensity = 14;
  }

  update(time, dt) {
    // Animate sliding doors
    for (const d of this.doors) {
      const target = d.isOpen ? 1 : 0;
      d.openProgress += (target - d.openProgress) * Math.min(1, dt * 6.5);
      const slide = d.openProgress * (d.panelW - 0.15);
      d.leftPanel.position.x = -d.panelW / 2 - slide;
      d.rightPanel.position.x = d.panelW / 2 + slide;
      d.collider.active = d.openProgress < 0.72;
    }

    // Animate pickups (bob & rotate)
    for (const p of this.pickups) {
      if (p.collected) continue;
      p.mesh.rotation.y += dt * 1.6;
      p.mesh.position.y = p.baseY + Math.sin(time * 2.8 + p.pos.x) * 0.09;
    }

    // Flickering damaged lights
    for (const fl of this.flickerLights) {
      const n = Math.sin(time * 19 + fl.phase) * Math.sin(time * 7.3 + fl.phase * 2);
      const mult = n > 0.35 ? 0.15 : 0.85 + Math.sin(time * 31) * 0.15;
      fl.light.intensity = fl.baseIntensity * mult;
      if (fl.mat) fl.mat.emissiveIntensity = fl.baseEmissive * mult;
    }

    // Skyline flying traffic
    for (const craft of this.skylineTraffic) {
      craft.mesh.position.z += craft.speed * dt;
      if (craft.mesh.position.z > 55) craft.mesh.position.z = -55;
      if (craft.mesh.position.z < -55) craft.mesh.position.z = 55;
    }

    // Rain streaks
    if (this.rainParticles) {
      const posAttr = this.rainParticles.geometry.getAttribute('position');
      for (let i = 0; i < posAttr.count; i++) {
        let ry = posAttr.getY(i) - 24 * dt;
        if (ry < -10) ry = 18;
        posAttr.setY(i, ry);
      }
      posAttr.needsUpdate = true;
    }

    // Boss core holographic rings rotation
    this.bossCoreRings.forEach((ring, i) => {
      ring.rotation.x += dt * (0.35 + i * 0.14);
      ring.rotation.y += dt * (0.52 - i * 0.1);
    });
  }
}
