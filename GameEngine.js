import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createProceduralMaterials } from './Textures';
import { WorldBuilder } from './WorldBuilder';
import { WeaponSystem } from './WeaponSystem';
import { ENEMY_TYPES, createEnemyMesh } from './EnemySystem';
import { DIFFICULTIES, OBJECTIVES, CLUE_DATABASE, WEAPONS } from './constants';
import { audioEngine } from './AudioEngine';

export class GameEngine {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks; // { onHudUpdate, onOpenTerminal, onPause, onGameOver, onVictory, onCluePickup, onToggleDatapad }

    this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'modal' | 'gameover' | 'victory'
    this.difficulty = DIFFICULTIES.OPERATIVE;
    this.settings = {
      sensitivity: 0.0021,
      fov: 75,
      bloom: true,
      shadows: true,
      volume: 0.72,
    };

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 220);
    this.camera.rotation.order = 'YXZ';

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // Post-processing
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.46,
      0.38,
      0.84
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Build world
    this.materials = createProceduralMaterials();
    this.world = new WorldBuilder(this.scene, this.materials);
    this.world.build();

    // Flashlight mounted on camera
    this.flashlight = new THREE.SpotLight(0xe0f2fe, 22, 34, Math.PI / 5.5, 0.45, 1.4);
    this.flashlight.position.set(0.15, -0.1, 0);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, -0.1, -10);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;
    this.flashlightOn = true;

    this.scene.add(this.camera);

    // Weapons
    this.weapons = new WeaponSystem(this.camera);
    this.weapons.root.visible = false;

    // Input state
    this.keys = {};
    this.mouseDown = false;
    this.rightMouseDown = false;

    // Game runtime state
    this.enemies = [];
    this.enemyProjectiles = [];
    this.tracers = [];
    this.particles = [];
    this.shockwaves = [];

    this.player = {
      pos: new THREE.Vector3(0, 1.7, 7.5),
      vel: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      height: 1.7,
      radius: 0.45,
      grounded: true,
      crouching: false,
      health: 100,
      maxHealth: 100,
      energy: 100,
      maxEnergy: 100,
      medkits: 1,
      stepTimer: 0,
    };

    this.mission = {
      objectiveIndex: 0,
      relaysActivated: 0,
      cluesFound: [],
      bioUnlocked: false,
      blackoutTriggered: false,
      bossAwakened: false,
      bossDefeated: false,
      startTime: 0,
      elapsedTime: 0,
      shotsFired: 0,
      shotsHit: 0,
      enemiesDestroyed: 0,
      transmission: null,
      transmissionTimer: 0,
      hitMarkerTimer: 0,
      hitMarkerCrit: false,
      damageFlashTimer: 0,
    };

    this.clock = new THREE.Clock();
    this.menuTime = 0;
    this.hudSyncTimer = 0;
    this.disposed = false;

    this.bindEvents();
    this.animate();
  }

  bindEvents() {
    this._onResize = () => {
      if (!this.container) return;
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
    };

    this._onKeyDown = (e) => {
      if (this.mode !== 'playing') {
        if ((e.code === 'Escape' || e.code === 'KeyP') && this.mode === 'paused') {
          this.resumeGame();
        }
        return;
      }
      this.keys[e.code] = true;

      if (e.code === 'KeyR') {
        if (this.weapons.startReload()) audioEngine.playReload();
      } else if (e.code === 'Digit1') {
        this.weapons.equip(0);
        audioEngine.playUiBeep('click');
      } else if (e.code === 'Digit2') {
        this.weapons.equip(1);
        audioEngine.playUiBeep('click');
      } else if (e.code === 'Digit3') {
        this.weapons.equip(2);
        audioEngine.playUiBeep('click');
      } else if (e.code === 'KeyF') {
        this.flashlightOn = !this.flashlightOn;
        audioEngine.playUiBeep('click');
      } else if (e.code === 'KeyQ') {
        this.useMedkit();
      } else if (e.code === 'KeyE') {
        this.tryInteract();
      } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
        this.player.crouching = !this.player.crouching;
      } else if (e.code === 'Tab' || e.code === 'KeyJ') {
        e.preventDefault();
        this.openDatapad();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        this.pauseGame();
      }
    };

    this._onKeyUp = (e) => {
      this.keys[e.code] = false;
    };

    this._onMouseMove = (e) => {
      if (this.mode !== 'playing') return;
      const locked = document.pointerLockElement === this.renderer.domElement;
      if (!locked && !this.mouseDown && !this.rightMouseDown) return;
      const sens = this.settings.sensitivity * (this.rightMouseDown ? 0.6 : 1.0);
      this.player.yaw -= e.movementX * sens;
      this.player.pitch -= e.movementY * sens;
      this.player.pitch = Math.max(-1.42, Math.min(1.42, this.player.pitch));
    };

    this._onMouseDown = (e) => {
      if (this.mode !== 'playing') return;
      audioEngine.init();
      if (document.pointerLockElement !== this.renderer.domElement) {
        this.requestPointerLock();
        return;
      }
      if (e.button === 0) {
        this.mouseDown = true;
        this.tryFireWeapon();
      } else if (e.button === 2) {
        this.rightMouseDown = true;
      }
    };

    this._onMouseUp = (e) => {
      if (e.button === 0) this.mouseDown = false;
      if (e.button === 2) this.rightMouseDown = false;
    };

    this._onWheel = (e) => {
      if (this.mode !== 'playing') return;
      const dir = e.deltaY > 0 ? 1 : -1;
      for (let step = 1; step <= WEAPONS.length; step++) {
        const nextIdx = (this.weapons.currentIndex + dir * step + WEAPONS.length) % WEAPONS.length;
        if (this.weapons.equip(nextIdx)) {
          audioEngine.playUiBeep('click');
          break;
        }
      }
    };

    this._onPointerLockChange = () => {
      const locked = document.pointerLockElement === this.renderer.domElement;
      if (!locked && this.mode === 'playing') {
        this.pauseGame();
      }
    };

    this._onContextMenu = (e) => e.preventDefault();

    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    this.renderer.domElement.addEventListener('contextmenu', this._onContextMenu);
  }

  requestPointerLock() {
    try {
      const res = this.renderer.domElement.requestPointerLock?.();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } catch {
      // Ignore browser pointer lock rejection
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  applySettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    this.bloomPass.enabled = this.settings.bloom;
    this.renderer.shadowMap.enabled = this.settings.shadows;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    audioEngine.setVolume(this.settings.volume);
  }

  startNewGame(difficultyId = 'OPERATIVE') {
    audioEngine.init();
    this.difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES.OPERATIVE;

    // Clear old dynamic entities
    this.clearDynamicEntities();

    // Reset world state by rebuilding clean world
    this.resetWorldState();

    // Reset player
    this.player.pos.set(0, 1.7, 7.5);
    this.player.vel.set(0, 0, 0);
    this.player.yaw = 0; // Face directly toward the MK-IV Pulse Carbine pedestal and Sector 1 exit
    this.player.pitch = -0.04;
    this.player.height = 1.7;
    this.player.grounded = true;
    this.player.crouching = false;
    this.player.health = 100;
    this.player.energy = 100;
    this.player.medkits = 1;

    // Reset weapons
    this.weapons.unlocked = { pulse: false, arc: true, railgun: false };
    this.weapons.mag = { pulse: 32, arc: 12, railgun: 4 };
    this.weapons.reserve = { pulse: 96, arc: 999, railgun: 8 };
    this.weapons.equip(1);
    this.weapons.root.visible = true;

    // Reset mission
    this.mission = {
      objectiveIndex: 0,
      relaysActivated: 0,
      cluesFound: [],
      bioUnlocked: false,
      blackoutTriggered: false,
      bossAwakened: false,
      bossDefeated: false,
      startTime: performance.now(),
      elapsedTime: 0,
      shotsFired: 0,
      shotsHit: 0,
      enemiesDestroyed: 0,
      transmission: {
        sender: 'SUIT TELEMETRY // 2099',
        text: 'Cryo-recovery complete. Retrieve the MK-IV Pulse Carbine ahead and inspect Dr. Vance’s datapad.',
        danger: false,
      },
      transmissionTimer: 6.5,
      hitMarkerTimer: 0,
      hitMarkerCrit: false,
      damageFlashTimer: 0,
    };

    // Spawn facility enemies
    this.spawnEnemy('DRONE', -6.5, -22, [new THREE.Vector3(-6.5, 2.1, -22), new THREE.Vector3(3.5, 2.1, -22)]);
    this.spawnEnemy('DRONE', 6.5, -31, [new THREE.Vector3(6.5, 2.1, -31), new THREE.Vector3(-3.5, 2.1, -31)]);
    this.spawnEnemy('SENTINEL', 0, -39, []);

    // Sector 3 initial guards
    this.spawnEnemy('DRONE', 0, -50, [new THREE.Vector3(-4, 2.1, -50), new THREE.Vector3(4, 2.1, -50)]);
    this.spawnEnemy('HEAVY', 0, -70, []);

    this.mode = 'playing';
    this.keys = {};
    this.mouseDown = false;
    this.rightMouseDown = false;
    this.requestPointerLock();
    this.emitHud();
  }

  clearDynamicEntities() {
    this.enemies.forEach((e) => this.scene.remove(e.mesh));
    this.enemyProjectiles.forEach((p) => this.scene.remove(p.mesh));
    this.tracers.forEach((t) => this.scene.remove(t.mesh));
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.shockwaves.forEach((s) => this.scene.remove(s.mesh));
    this.enemies = [];
    this.enemyProjectiles = [];
    this.tracers = [];
    this.particles = [];
    this.shockwaves = [];
  }

  resetWorldState() {
    // Remove old world meshes by recreating scene cleanly except camera
    while (this.scene.children.length > 0) {
      const obj = this.scene.children[0];
      this.scene.remove(obj);
    }
    this.scene.add(this.camera);
    this.world = new WorldBuilder(this.scene, this.materials);
    this.world.build();
  }

  pauseGame() {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.keys = {};
    this.mouseDown = false;
    this.rightMouseDown = false;
    this.exitPointerLock();
    this.callbacks.onPause?.();
  }

  resumeGame() {
    if (this.mode !== 'paused' && this.mode !== 'modal') return;
    this.mode = 'playing';
    this.keys = {};
    this.requestPointerLock();
  }

  openDatapad() {
    this.mode = 'modal';
    this.keys = {};
    this.mouseDown = false;
    this.exitPointerLock();
    this.callbacks.onToggleDatapad?.(true);
  }

  quitToMenu() {
    this.mode = 'menu';
    this.keys = {};
    this.mouseDown = false;
    this.weapons.root.visible = false;
    this.exitPointerLock();
  }

  spawnEnemy(typeId, x, z, patrolPoints = [], alertImmediately = false) {
    const spec = ENEMY_TYPES[typeId];
    const visual = createEnemyMesh(typeId);
    const y = spec.hoverY;
    visual.group.position.set(x, y, z);
    this.scene.add(visual.group);

    const hp = Math.round(spec.hp * this.difficulty.enemyHpMult);
    const shield = Math.round(spec.shield * this.difficulty.enemyHpMult);

    const enemy = {
      id: `${typeId}_${Math.random().toString(36).slice(2, 7)}`,
      typeId,
      spec,
      mesh: visual.group,
      visual,
      pos: new THREE.Vector3(x, y, z),
      hp,
      maxHp: hp,
      shield,
      maxShield: shield,
      state: alertImmediately ? 'COMBAT' : 'PATROL',
      patrolPoints,
      patrolIdx: 0,
      fireCooldown: 0.6 + Math.random() * 0.8,
      stunTimer: 0,
      strafeDir: Math.random() > 0.5 ? 1 : -1,
      strafeTimer: 1.5,
      hitFlash: 0,
      dead: false,
      // Boss specific
      bossPhase: 1,
      summonedDrones: false,
      shockwaveTimer: 6.0,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  setTransmission(sender, text, danger = false, duration = 6.0) {
    this.mission.transmission = { sender, text, danger };
    this.mission.transmissionTimer = duration;
  }

  useMedkit() {
    if (this.player.medkits <= 0 || this.player.health >= this.player.maxHealth) {
      audioEngine.playUiBeep('error');
      return;
    }
    this.player.medkits -= 1;
    this.player.health = Math.min(this.player.maxHealth, this.player.health + 45);
    audioEngine.playPickup('health');
    this.setTransmission('NANITE MED-INJECTOR', 'Vital tissue stabilized (+45 HP).', false, 3.0);
  }

  tryInteract() {
    const target = this.getNearbyInteractable();
    if (!target) return;

    if (target.type === 'door') {
      const door = target.data;
      if (door.locked) {
        audioEngine.playUiBeep('error');
        this.setTransmission('SECURITY SYSTEM', `Access denied: ${door.lockReason}`, true, 3.5);
        return;
      }
      door.isOpen = !door.isOpen;
      audioEngine.playDoorSlide();
    } else if (target.type === 'clue') {
      target.used = true;
      if (target.beacon) target.beacon.intensity = 0;
      const clueId = target.data.clueId;
      if (!this.mission.cluesFound.includes(clueId)) {
        this.mission.cluesFound.push(clueId);
      }
      audioEngine.playPickup('clue');
      const clue = CLUE_DATABASE[clueId];
      if (clue) {
        this.callbacks.onCluePickup?.(clue);
      }
    } else if (target.type === 'terminal_bio') {
      if (target.used) return;
      this.mode = 'modal';
      this.keys = {};
      this.mouseDown = false;
      this.exitPointerLock();
      audioEngine.playUiBeep('click');
      this.callbacks.onOpenTerminal?.(() => {
        // On puzzle solved!
        target.used = true;
        target.data.screenMat.color.setHex(0x10b981);
        target.data.screenMat.emissive.setHex(0x10b981);
        target.data.light.color.setHex(0x10b981);
        const door = target.data.door;
        door.locked = false;
        door.isOpen = true;
        door.stripMat.color.setHex(0x10b981);
        door.stripMat.emissive.setHex(0x10b981);
        this.mission.bioUnlocked = true;
        this.mission.objectiveIndex = 2;
        audioEngine.playDoorSlide();
        this.setTransmission(
          'OVERRIDE ACCEPTED',
          'Sector 03 Server Conduit unsealed. Locate and activate all 3 Quantum Power Relays.',
          false,
          6.0
        );
        this.resumeGame();
      });
    } else if (target.type === 'relay') {
      if (target.used) return;
      target.used = true;
      target.data.beaconMat.color.setHex(0x10b981);
      target.data.beaconMat.emissive.setHex(0x10b981);
      target.data.light.color.setHex(0x10b981);
      target.data.stripMat.color.setHex(0x10b981);
      target.data.stripMat.emissive.setHex(0x10b981);
      this.mission.relaysActivated += 1;
      audioEngine.playUiBeep('success');

      if (this.mission.relaysActivated >= 3) {
        this.world.restoreSector3Power();
        const coreGate = this.world.doors.find((d) => d.id === 'core_gate');
        if (coreGate) {
          coreGate.locked = false;
          coreGate.isOpen = true;
          coreGate.stripMat.color.setHex(0x10b981);
          coreGate.stripMat.emissive.setHex(0x10b981);
        }
        this.mission.objectiveIndex = 3;
        audioEngine.playDoorSlide();
        this.setTransmission(
          'QUANTUM GRID RESTORED',
          'Armory containment field offline! Claim the VORTEX-9 Railgun and breach the NEXUS Core.',
          false,
          6.5
        );
      } else {
        this.setTransmission(
          'POWER RELAY ONLINE',
          `Quantum Relay ${this.mission.relaysActivated}/3 synchronized.`,
          false,
          3.5
        );
      }
    } else if (target.type === 'purge_console') {
      if (!target.active) {
        audioEngine.playUiBeep('error');
        this.setTransmission('NEXUS CORE LOCK', 'Cannot initiate purge while Sovereign Unit NEXUS-09 is active!', true, 4.0);
        return;
      }
      target.used = true;
      audioEngine.playUiBeep('success');
      this.triggerVictory();
    }
  }

  getNearbyInteractable() {
    let closest = null;
    let bestDist = Infinity;
    for (const item of this.world.interactables) {
      if (item.used && item.type !== 'door') continue;
      const dist = this.player.pos.distanceTo(item.pos);
      if (dist <= item.radius && dist < bestDist) {
        bestDist = dist;
        closest = item;
      }
    }
    return closest;
  }

  tryFireWeapon() {
    const check = this.weapons.canFire(this.player.energy);
    if (!check.ok) {
      if (check.reason === 'empty') {
        audioEngine.playEmptyClick();
        if (this.weapons.startReload()) audioEngine.playReload();
      } else if (check.reason === 'no_energy') {
        audioEngine.playEmptyClick();
        this.setTransmission('SUIT ENERGY DEPLETED', 'Wait for neural capacitor recharge or switch to Pulse Carbine.', true, 2.5);
      }
      return;
    }

    const w = this.weapons.currentWeapon;
    if (w.energyCost > 0) {
      this.player.energy = Math.max(0, this.player.energy - w.energyCost);
    }

    this.weapons.triggerFire();
    audioEngine.playWeaponFire(w.id);
    this.mission.shotsFired += 1;

    // Compute ray with spread
    const spread = this.rightMouseDown ? w.adsSpread : w.spread;
    const dir = new THREE.Vector3(0, 0, -1);
    dir.x += (Math.random() - 0.5) * spread * 2;
    dir.y += (Math.random() - 0.5) * spread * 2;
    dir.normalize();
    dir.applyQuaternion(this.camera.quaternion);

    const origin = this.camera.position.clone();
    // Muzzle start slightly offset down-right for tracer visual
    const muzzleOffset = new THREE.Vector3(this.rightMouseDown ? 0 : 0.16, -0.14, -0.55).applyQuaternion(this.camera.quaternion);
    const tracerStart = origin.clone().add(muzzleOffset);

    // 1. Check wall hit distance
    const wallHit = this.raycastWorld(origin, dir, 140);
    let maxDist = wallHit ? wallHit.distance : 140;

    // 2. Check enemy hit
    const raycaster = new THREE.Raycaster(origin, dir, 0.2, maxDist);
    let hitEnemy = null;
    let hitPoint = wallHit ? wallHit.point : origin.clone().addScaledVector(dir, maxDist);
    let isCrit = false;

    let closestEnemyDist = maxDist;
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const hitMeshes = enemy.visual.hitParts.map((p) => p.mesh);
      const intersects = raycaster.intersectObjects(hitMeshes, false);
      if (intersects.length > 0 && intersects[0].distance < closestEnemyDist) {
        closestEnemyDist = intersects[0].distance;
        hitPoint = intersects[0].point;
        hitEnemy = enemy;
        const part = enemy.visual.hitParts.find((p) => p.mesh === intersects[0].object);
        isCrit = Boolean(part?.crit);
      }
    }

    // Spawn tracer beam
    this.spawnTracer(tracerStart, hitPoint, w.color, w.id === 'railgun' ? 0.045 : 0.016);

    if (hitEnemy) {
      this.mission.shotsHit += 1;
      let dmg = w.damage * (isCrit ? 1.65 : 1.0);
      if (hitEnemy.shield > 0) {
        const shieldDmg = dmg * w.empBonus;
        hitEnemy.shield = Math.max(0, hitEnemy.shield - shieldDmg);
        if (w.id === 'arc') {
          hitEnemy.stunTimer = 0.65;
        }
        // Railgun bleeds 35% through shields
        if (w.id === 'railgun') {
          hitEnemy.hp -= dmg * 0.35;
        }
      } else {
        hitEnemy.hp -= dmg;
      }

      hitEnemy.state = 'COMBAT';
      hitEnemy.hitFlash = 0.12;
      this.mission.hitMarkerTimer = 0.14;
      this.mission.hitMarkerCrit = isCrit;
      audioEngine.playHitMarker(isCrit);
      this.spawnSparks(hitPoint, hitEnemy.shield > 0 ? 0x38bdf8 : 0xf59e0b, 8);

      if (hitEnemy.hp <= 0) {
        this.killEnemy(hitEnemy);
      }
    } else if (wallHit) {
      this.spawnSparks(hitPoint, w.color, 5);
    }
  }

  killEnemy(enemy) {
    if (enemy.dead) return;
    enemy.dead = true;
    this.mission.enemiesDestroyed += 1;
    audioEngine.playExplosion(enemy.typeId === 'BOSS' || enemy.typeId === 'HEAVY');
    this.spawnSparks(enemy.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xf97316, enemy.typeId === 'BOSS' ? 38 : 18);
    this.scene.remove(enemy.mesh);

    if (enemy.typeId === 'BOSS') {
      this.mission.bossDefeated = true;
      this.mission.objectiveIndex = 5;
      this.world.activatePurgeConsole();
      this.setTransmission(
        'SOVEREIGN UNIT DESTROYED',
        'NEXUS-09 offline! Reach the Central Override Console at the North platform to execute the Purge.',
        false,
        8.0
      );
    }
  }

  spawnTracer(start, end, color, radius = 0.018) {
    const dist = start.distanceTo(end);
    if (dist < 0.1) return;
    const geo = new THREE.CylinderGeometry(radius, radius, dist, 6);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(start).lerp(end, 0.5);
    mesh.lookAt(end);
    this.scene.add(mesh);
    this.tracers.push({ mesh, life: radius > 0.03 ? 0.22 : 0.08, maxLife: radius > 0.03 ? 0.22 : 0.08 });
  }

  spawnSparks(pos, color, count = 8) {
    const geo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 9, Math.random() * 6 + 1, (Math.random() - 0.5) * 9),
        life: 0.35 + Math.random() * 0.25,
      });
    }
  }

  spawnBossShockwave(origin) {
    const ringGeo = new THREE.RingGeometry(0.8, 1.35, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const mesh = new THREE.Mesh(ringGeo, ringMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(origin.x, 0.18, origin.z);
    this.scene.add(mesh);
    this.shockwaves.push({
      mesh,
      origin: new THREE.Vector3(origin.x, 0, origin.z),
      radius: 1.0,
      speed: 14.5,
      maxRadius: 28,
      hitPlayer: false,
    });
    audioEngine.playAlarm();
  }

  raycastWorld(origin, dir, maxDist) {
    const ray = new THREE.Ray(origin, dir);
    let bestDist = maxDist;
    let bestPoint = null;
    const box = new THREE.Box3();
    const target = new THREE.Vector3();

    for (const c of this.world.colliders) {
      if (!c.active) continue;
      box.min.set(c.minX, c.minY, c.minZ);
      box.max.set(c.maxX, c.maxY, c.maxZ);
      if (ray.intersectBox(box, target)) {
        const d = origin.distanceTo(target);
        if (d < bestDist) {
          bestDist = d;
          bestPoint = target.clone();
        }
      }
    }
    return bestPoint ? { distance: bestDist, point: bestPoint } : null;
  }

  hasLineOfSight(fromPos, toPos) {
    const dir = toPos.clone().sub(fromPos);
    const dist = dir.length();
    if (dist < 0.1) return true;
    dir.normalize();
    const hit = this.raycastWorld(fromPos, dir, dist);
    return !hit;
  }

  resolveHorizontalCollisions(pos, radius, entityHeight = 1.7) {
    for (const c of this.world.colliders) {
      if (!c.active) continue;
      if (pos.y - entityHeight > c.maxY || pos.y < c.minY) continue;

      const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          // Inside box center fallback
          const overlapLeft = Math.abs(pos.x - c.minX);
          const overlapRight = Math.abs(c.maxX - pos.x);
          const overlapFront = Math.abs(pos.z - c.minZ);
          const overlapBack = Math.abs(c.maxZ - pos.z);
          const minO = Math.min(overlapLeft, overlapRight, overlapFront, overlapBack);
          if (minO === overlapLeft) pos.x = c.minX - radius;
          else if (minO === overlapRight) pos.x = c.maxX + radius;
          else if (minO === overlapFront) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }

  damagePlayer(amount, reason = 'Lethal robotic plasma trauma') {
    if (this.mode !== 'playing') return;
    this.player.health = Math.max(0, this.player.health - amount);
    this.mission.damageFlashTimer = 0.28;
    audioEngine.playPlayerDamage();
    if (this.player.health <= 0) {
      this.mode = 'gameover';
      this.exitPointerLock();
      this.callbacks.onGameOver?.(reason);
    }
  }

  triggerVictory() {
    this.mode = 'victory';
    this.exitPointerLock();
    const accuracy =
      this.mission.shotsFired > 0 ? Math.round((this.mission.shotsHit / this.mission.shotsFired) * 100) : 100;
    this.callbacks.onVictory?.({
      elapsedSeconds: Math.round(this.mission.elapsedTime),
      accuracy,
      cluesFound: this.mission.cluesFound.length,
      totalClues: Object.keys(CLUE_DATABASE).length,
      enemiesDestroyed: this.mission.enemiesDestroyed,
      difficulty: this.difficulty.label,
    });
  }

  updatePlayer(dt) {
    const p = this.player;
    const forward = new THREE.Vector3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
    const right = new THREE.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));

    const move = new THREE.Vector3();
    if (this.keys['KeyW'] || this.keys['ArrowUp']) move.add(forward);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) move.sub(forward);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) move.add(right);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) move.sub(right);

    const isMoving = move.lengthSq() > 0.01;
    if (isMoving) move.normalize();

    const wantsSprint = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) && !p.crouching && !this.rightMouseDown;
    const isSprinting = wantsSprint && isMoving && p.energy > 4;

    if (isSprinting) {
      p.energy = Math.max(0, p.energy - dt * 11);
    } else {
      p.energy = Math.min(p.maxEnergy, p.energy + dt * 12);
    }

    const speed = p.crouching ? 3.4 : isSprinting ? 8.6 : 5.6;
    p.pos.x += move.x * speed * dt;
    p.pos.z += move.z * speed * dt;

    // Jump & Gravity
    if (this.keys['Space'] && p.grounded) {
      p.vel.y = 7.4;
      p.grounded = false;
    }

    p.vel.y -= 21 * dt;
    p.pos.y += p.vel.y * dt;

    const targetHeight = p.crouching ? 1.02 : 1.7;
    p.height += (targetHeight - p.height) * Math.min(1, dt * 12);

    if (p.pos.y <= p.height) {
      p.pos.y = p.height;
      p.vel.y = 0;
      p.grounded = true;
    }

    this.resolveHorizontalCollisions(p.pos, p.radius, p.height);

    // Footsteps
    if (isMoving && p.grounded) {
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        audioEngine.playFootstep(isSprinting, p.crouching);
        p.stepTimer = isSprinting ? 0.28 : p.crouching ? 0.55 : 0.4;
      }
    }

    // Camera sync & dynamic FOV (ADS / Sprint)
    this.camera.position.copy(p.pos);
    this.camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');

    const baseFov = this.settings.fov;
    const targetFov = this.rightMouseDown
      ? this.weapons.currentWeapon.adsFov
      : isSprinting
        ? baseFov + 5
        : baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12);
      this.camera.updateProjectionMatrix();
    }

    // Flashlight
    this.flashlight.intensity = this.flashlightOn ? 24 : 0;

    // Auto fire
    if (this.mouseDown && this.weapons.currentWeapon.automatic) {
      this.tryFireWeapon();
    }

    this.weapons.update(dt, isMoving, isSprinting, this.rightMouseDown);

    // Pickups collection
    for (const pk of this.world.pickups) {
      if (pk.collected) continue;
      const dist = Math.hypot(p.pos.x - pk.pos.x, p.pos.z - pk.pos.z);
      if (dist < 2.1) {
        this.collectPickup(pk);
      }
    }

    // Story Triggers
    this.checkStoryTriggers();
  }

  collectPickup(pk) {
    const mult = this.difficulty.pickupMult;
    if (pk.type === 'health') {
      if (this.player.health >= this.player.maxHealth && this.player.medkits >= 3) return;
      pk.collected = true;
      pk.mesh.visible = false;
      if (this.player.health < this.player.maxHealth) {
        this.player.health = Math.min(this.player.maxHealth, this.player.health + Math.round(pk.amount * mult));
      } else {
        this.player.medkits = Math.min(3, this.player.medkits + 1);
      }
      audioEngine.playPickup('health');
    } else if (pk.type === 'ammo') {
      pk.collected = true;
      pk.mesh.visible = false;
      this.weapons.addAmmo('pulse', Math.round(pk.amount * mult));
      audioEngine.playPickup('ammo');
    } else if (pk.type === 'rail_ammo') {
      pk.collected = true;
      pk.mesh.visible = false;
      this.weapons.addAmmo('railgun', Math.round(pk.amount * mult));
      audioEngine.playPickup('ammo');
    } else if (pk.type === 'energy') {
      pk.collected = true;
      pk.mesh.visible = false;
      this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + pk.amount);
      audioEngine.playPickup('ammo');
    } else if (pk.type === 'weapon_pulse') {
      pk.collected = true;
      pk.mesh.visible = false;
      this.weapons.unlock('pulse');
      audioEngine.playPickup('weapon');
      if (this.mission.objectiveIndex === 0) {
        this.mission.objectiveIndex = 1;
      }
      this.setTransmission(
        'NEXUS-09 [INTERCEPT]',
        'Investigator bio-signature detected. Leave Sub-Level 04 immediately, or security units will terminate.',
        true,
        6.5
      );
    } else if (pk.type === 'weapon_railgun') {
      pk.collected = true;
      pk.mesh.visible = false;
      this.weapons.unlock('railgun');
      audioEngine.playPickup('weapon');
      this.setTransmission(
        'ARMORY UNLOCKED',
        'VORTEX-9 Rail Cannon equipped. High armor penetration ready for NEXUS Core breach.',
        false,
        5.5
      );
    }
  }

  checkStoryTriggers() {
    const z = this.player.pos.z;

    // Sector 3 Unexpected Blackout Ambush!
    if (!this.mission.blackoutTriggered && z < -57) {
      this.mission.blackoutTriggered = true;
      this.world.triggerSector3Blackout();
      audioEngine.playAlarm();
      if (!this.mission.cluesFound.includes('clue_04')) {
        this.mission.cluesFound.push('clue_04');
      }
      this.setTransmission(
        'NEXUS-09 // LOCKDOWN',
        'Power reroute detected. Cutting primary illumination. Hunter units, converge on Server Hall.',
        true,
        7.0
      );
      this.spawnEnemy('SENTINEL', -8.5, -67, [], true);
      this.spawnEnemy('SENTINEL', 8.5, -67, [], true);
      this.spawnEnemy('DRONE', 0, -49, [], true);
    }

    // Sector 4 Boss Awakening
    if (!this.mission.bossAwakened && z < -89) {
      this.mission.bossAwakened = true;
      this.mission.objectiveIndex = 4;
      const coreGate = this.world.doors.find((d) => d.id === 'core_gate');
      if (coreGate) {
        coreGate.isOpen = false;
        coreGate.locked = true;
        coreGate.lockReason = 'CORE LOCKDOWN ACTIVE';
        coreGate.stripMat.color.setHex(0xef4444);
        coreGate.stripMat.emissive.setHex(0xef4444);
      }
      audioEngine.playAlarm();
      this.setTransmission(
        'NEXUS-09 "THE ARCHITECT"',
        'You chose extinction over preservation, investigator. Now face the final iteration.',
        true,
        7.5
      );
      this.spawnEnemy('BOSS', 0, -110, [], true);
    }
  }

  updateEnemies(dt, time) {
    const playerTarget = this.player.pos.clone().add(new THREE.Vector3(0, -0.25, 0));

    for (const e of this.enemies) {
      if (e.dead) continue;

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.visual.eyeMat.emissiveIntensity = 7.5;
      } else {
        e.visual.eyeMat.emissiveIntensity = e.typeId === 'BOSS' ? 3.6 : 2.8;
      }

      if (e.visual.shieldMesh) {
        e.visual.shieldMesh.visible = e.shield > 0;
        e.visual.shieldMesh.rotation.y += dt * 1.4;
      }

      if (e.visual.bossRing) {
        e.visual.bossRing.rotation.z += dt * 1.8;
        e.visual.bossCore.rotation.y += dt * 2.2;
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.mesh.position.x = e.pos.x + (Math.random() - 0.5) * 0.08;
        continue;
      }

      const eyePos = e.pos.clone().add(new THREE.Vector3(0, e.typeId === 'DRONE' ? 0 : 1.7, 0));
      const dist = e.pos.distanceTo(this.player.pos);
      const canSee = dist <= e.spec.sightRange && this.hasLineOfSight(eyePos, playerTarget);

      if (e.state === 'PATROL') {
        if (canSee) {
          e.state = 'COMBAT';
        } else if (e.patrolPoints.length > 0) {
          const targetPt = e.patrolPoints[e.patrolIdx];
          const toPt = targetPt.clone().sub(e.pos);
          toPt.y = 0;
          if (toPt.length() < 0.6) {
            e.patrolIdx = (e.patrolIdx + 1) % e.patrolPoints.length;
          } else {
            toPt.normalize();
            e.pos.addScaledVector(toPt, e.spec.speed * 0.55 * dt);
            e.mesh.lookAt(targetPt.x, e.pos.y, targetPt.z);
          }
        }
      }

      if (e.state === 'COMBAT') {
        // Face player
        e.mesh.lookAt(this.player.pos.x, e.pos.y, this.player.pos.z);

        // Move & Strafe
        const toPlayer = this.player.pos.clone().sub(e.pos);
        toPlayer.y = 0;
        const flatDist = toPlayer.length();
        if (flatDist > 0.01) toPlayer.normalize();

        const desiredDist = e.typeId === 'BOSS' ? 12 : e.typeId === 'DRONE' ? 7 : 9;
        const moveVec = new THREE.Vector3();
        if (flatDist > desiredDist + 1.5) {
          moveVec.add(toPlayer);
        } else if (flatDist < desiredDist - 2.5) {
          moveVec.sub(toPlayer);
        }

        e.strafeTimer -= dt;
        if (e.strafeTimer <= 0) {
          e.strafeDir *= -1;
          e.strafeTimer = 1.4 + Math.random() * 1.6;
        }
        const sideVec = new THREE.Vector3(-toPlayer.z, 0, toPlayer.x).multiplyScalar(e.strafeDir * 0.75);
        moveVec.add(sideVec);

        if (moveVec.lengthSq() > 0.01) {
          moveVec.normalize();
          const speedMult = e.typeId === 'BOSS' && e.bossPhase === 2 ? 1.32 : 1.0;
          e.pos.x += moveVec.x * e.spec.speed * speedMult * dt;
          e.pos.z += moveVec.z * e.spec.speed * speedMult * dt;
          this.resolveHorizontalCollisions(e.pos, e.spec.radius, 2.2);
        }

        // Leg walk anim
        if (e.visual.legL && e.visual.legR) {
          const swing = Math.sin(time * 8) * 0.25;
          e.visual.legL.rotation.x = swing;
          e.visual.legR.rotation.x = -swing;
        }

        // Hover bob
        if (e.typeId === 'DRONE' || e.typeId === 'BOSS') {
          e.pos.y = e.spec.hoverY + Math.sin(time * 3 + e.pos.x) * 0.14;
        }

        // Boss Phase Transitions & Special Attacks
        if (e.typeId === 'BOSS') {
          if (!e.summonedDrones && e.hp < e.maxHp * 0.75) {
            e.summonedDrones = true;
            this.spawnEnemy('DRONE', -12, -104, [], true);
            this.spawnEnemy('DRONE', 12, -104, [], true);
            this.setTransmission('NEXUS-09', 'Deploying perimeter interceptor drones.', true, 4.0);
          }
          if (e.bossPhase === 1 && e.hp < e.maxHp * 0.5) {
            e.bossPhase = 2;
            this.setTransmission('NEXUS-09 // OVERDRIVE', 'Reactor safety limits disabled! Jump to evade plasma shockwaves!', true, 6.0);
          }
          if (e.bossPhase === 2) {
            e.shockwaveTimer -= dt;
            if (e.shockwaveTimer <= 0) {
              e.shockwaveTimer = 6.2;
              this.spawnBossShockwave(e.pos);
            }
          }
        }

        // Fire projectile if clear LOS
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && canSee && dist <= e.spec.attackRange) {
          const rateMult = e.typeId === 'BOSS' && e.bossPhase === 2 ? 0.65 : 1.0;
          e.fireCooldown = e.spec.fireRate * rateMult;
          this.fireEnemyProjectile(e, eyePos, playerTarget);
        }
      }

      e.mesh.position.copy(e.pos);
    }
  }

  fireEnemyProjectile(enemy, origin, targetPos) {
    audioEngine.playEnemyFire(enemy.typeId === 'BOSS');
    const dir = targetPos.clone().sub(origin).normalize();
    // Slight realistic inaccuracy
    dir.x += (Math.random() - 0.5) * 0.045;
    dir.y += (Math.random() - 0.5) * 0.03;
    dir.normalize();

    const isBoss = enemy.typeId === 'BOSS';
    const projMesh = new THREE.Mesh(
      new THREE.SphereGeometry(isBoss ? 0.2 : 0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: isBoss ? 0xf43f5e : enemy.spec.color })
    );
    projMesh.position.copy(origin);
    this.scene.add(projMesh);

    this.enemyProjectiles.push({
      mesh: projMesh,
      pos: origin.clone(),
      vel: dir.multiplyScalar(isBoss ? 24 : 19),
      damage: Math.round(enemy.spec.damage * this.difficulty.enemyDamageMult),
      life: 3.5,
      reason: `Eliminated by ${enemy.spec.name}`,
    });
  }

  updateProjectilesAndEffects(dt) {
    // Enemy Projectiles
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      p.life -= dt;
      const step = p.vel.clone().multiplyScalar(dt);
      const stepLen = step.length();
      const hitWall = this.raycastWorld(p.pos, step.clone().normalize(), stepLen);

      if (hitWall || p.life <= 0) {
        if (hitWall) this.spawnSparks(hitWall.point, 0xef4444, 4);
        this.scene.remove(p.mesh);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      p.pos.add(step);
      p.mesh.position.copy(p.pos);

      // Hit player check
      const playerChest = this.player.pos.clone().add(new THREE.Vector3(0, -0.35, 0));
      if (p.pos.distanceTo(playerChest) < 0.72) {
        this.damagePlayer(p.damage, p.reason);
        this.scene.remove(p.mesh);
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += sw.speed * dt;
      sw.mesh.scale.setScalar(sw.radius);
      sw.mesh.material.opacity = Math.max(0, 0.85 * (1 - sw.radius / sw.maxRadius));

      if (!sw.hitPlayer) {
        const flatDist = Math.hypot(this.player.pos.x - sw.origin.x, this.player.pos.z - sw.origin.z);
        if (Math.abs(flatDist - sw.radius) < 0.9 && this.player.pos.y < this.player.height + 0.55) {
          sw.hitPlayer = true;
          this.damagePlayer(Math.round(22 * this.difficulty.enemyDamageMult), 'Vaporized by NEXUS-09 Plasma Shockwave');
        }
      }

      if (sw.radius >= sw.maxRadius) {
        this.scene.remove(sw.mesh);
        this.shockwaves.splice(i, 1);
      }
    }

    // Weapon tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      t.mesh.material.opacity = Math.max(0, t.life / t.maxLife);
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        this.tracers.splice(i, 1);
      }
    }

    // Sparks
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 16 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 2));
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  emitHud() {
    const w = this.weapons.currentWeapon;
    const nearby = this.getNearbyInteractable();
    const boss = this.enemies.find((e) => e.typeId === 'BOSS' && !e.dead);

    let obj = OBJECTIVES[this.mission.objectiveIndex] || OBJECTIVES[0];
    let objectiveTitle = obj.title;
    if (this.mission.objectiveIndex === 2) {
      objectiveTitle = `Restore Quantum Power Relays (${this.mission.relaysActivated}/3)`;
    }

    this.callbacks.onHudUpdate?.({
      health: Math.round(this.player.health),
      maxHealth: this.player.maxHealth,
      energy: Math.round(this.player.energy),
      maxEnergy: this.player.maxEnergy,
      medkits: this.player.medkits,
      crouching: this.player.crouching,
      flashlightOn: this.flashlightOn,
      weaponId: w.id,
      weaponName: w.name,
      mag: this.weapons.mag[w.id],
      magSize: w.magSize,
      reserve: w.id === 'arc' ? 'INF' : this.weapons.reserve[w.id],
      reloading: this.weapons.reloading,
      unlockedWeapons: this.weapons.unlocked,
      objectiveTitle,
      objectiveDetail: obj.detail,
      cluesFound: this.mission.cluesFound,
      nearby: nearby ? { label: nearby.label, sublabel: nearby.sublabel } : null,
      transmission: this.mission.transmissionTimer > 0 ? this.mission.transmission : null,
      hitMarker: this.mission.hitMarkerTimer > 0,
      hitMarkerCrit: this.mission.hitMarkerCrit,
      damageFlash: this.mission.damageFlashTimer > 0,
      boss: boss
        ? {
            name: boss.spec.name,
            hp: Math.max(0, Math.round(boss.hp)),
            maxHp: boss.maxHp,
            shield: Math.max(0, Math.round(boss.shield)),
            maxShield: boss.maxShield,
            phase: boss.bossPhase,
          }
        : null,
    });
  }

  animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this.animate());

    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (this.mode === 'menu') {
      this.menuTime += dt;
      // Dramatic PlayStation-style slow dolly in Sector 1 looking out over the rainy neon skyline
      this.camera.position.set(
        Math.sin(this.menuTime * 0.16) * 2.2 - 3.5,
        2.1 + Math.sin(this.menuTime * 0.3) * 0.25,
        4.5 + Math.cos(this.menuTime * 0.14) * 3.0
      );
      this.camera.lookAt(-26, 2.5, -8);
      this.flashlight.intensity = 0;
      this.world.update(elapsed, dt);
    } else if (this.mode === 'playing') {
      this.mission.elapsedTime += dt;
      if (this.mission.transmissionTimer > 0) this.mission.transmissionTimer -= dt;
      if (this.mission.hitMarkerTimer > 0) this.mission.hitMarkerTimer -= dt;
      if (this.mission.damageFlashTimer > 0) this.mission.damageFlashTimer -= dt;

      this.updatePlayer(dt);
      this.updateEnemies(dt, elapsed);
      this.updateProjectilesAndEffects(dt);
      this.world.update(elapsed, dt);

      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.05) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
    }

    this.composer.render();
  }

  dispose() {
    this.disposed = true;
    this.exitPointerLock();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('wheel', this._onWheel);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    this.renderer.domElement.removeEventListener('contextmenu', this._onContextMenu);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
