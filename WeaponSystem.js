import * as THREE from 'three';
import { WEAPONS } from './constants';

export class WeaponSystem {
  constructor(camera) {
    this.camera = camera;
    this.root = new THREE.Group();
    this.camera.add(this.root);

    this.meshes = {};
    this.currentIndex = 1; // Start with ARC-7 EMP Sidearm until Pulse Carbine is picked up (or allow switch)
    this.unlocked = { pulse: false, arc: true, railgun: false };

    this.mag = { pulse: 32, arc: 12, railgun: 4 };
    this.reserve = { pulse: 96, arc: 999, railgun: 8 };

    this.fireTimer = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.recoilZ = 0;
    this.recoilRot = 0;
    this.swayTime = 0;
    this.adsAmount = 0;

    this.muzzleLight = new THREE.PointLight(0x38bdf8, 0, 8);
    this.muzzleLight.position.set(0.18, -0.1, -0.8);
    this.camera.add(this.muzzleLight);

    this.muzzleFlash = null;
    this.muzzleFlashTimer = 0;

    this.buildViewModels();
    this.equip(1); // Start with ARC-7 EMP sidearm ready!
  }

  buildViewModels() {
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.88, roughness: 0.28 });
    const darkGrip = new THREE.MeshStandardMaterial({ color: 0x090d14, metalness: 0.4, roughness: 0.75 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.94, roughness: 0.18 });

    // 1. MK-IV PULSE CARBINE
    const pulse = new THREE.Group();
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.56), gunMetal);
    const pShroud = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.08, 0.36), darkGrip);
    pShroud.position.set(0, 0.03, -0.14);
    const pBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.28, 12), chrome);
    pBarrel.rotation.x = Math.PI / 2;
    pBarrel.position.set(0, 0.02, -0.38);
    const pCoil = new THREE.Mesh(
      new THREE.BoxGeometry(0.132, 0.028, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 2.5 })
    );
    pCoil.position.set(0, 0.04, -0.12);
    const pSight = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.04, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.2 })
    );
    pSight.position.set(0, 0.09, -0.02);
    const pHolo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.03, 0.024),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    pHolo.position.set(0, 0.098, -0.02);
    pulse.add(pBody, pShroud, pBarrel, pCoil, pSight, pHolo);
    this.meshes.pulse = pulse;
    this.root.add(pulse);

    // 2. ARC-7 EMP SIDEARM
    const arc = new THREE.Group();
    const aSlide = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.34), gunMetal);
    const aGrip = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.14, 0.09), darkGrip);
    aGrip.position.set(0, -0.09, 0.09);
    aGrip.rotation.x = 0.22;
    const aEmitter = new THREE.Mesh(
      new THREE.BoxGeometry(0.082, 0.024, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 2.6 })
    );
    aEmitter.position.set(0, 0.015, -0.08);
    arc.add(aSlide, aGrip, aEmitter);
    this.meshes.arc = arc;
    this.root.add(arc);

    // 3. VORTEX-9 RAIL CANNON
    const rail = new THREE.Group();
    const rCore = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.68), gunMetal);
    const rUpperRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.038, 0.56), chrome);
    rUpperRail.position.set(0, 0.085, -0.25);
    const rLowerRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.038, 0.56), chrome);
    rLowerRail.position.set(0, -0.01, -0.25);
    const rGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.055, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 3.0 })
    );
    rGlow.position.set(0, 0.038, -0.25);
    const rScope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.18, 12), darkGrip);
    rScope.rotation.x = Math.PI / 2;
    rScope.position.set(0, 0.135, 0.02);
    rail.add(rCore, rUpperRail, rLowerRail, rGlow, rScope);
    this.meshes.railgun = rail;
    this.root.add(rail);

    // Muzzle flash star mesh
    const flashGeo = new THREE.OctahedronGeometry(0.075, 0);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.9,
    });
    this.muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
    this.muzzleFlash.visible = false;
    this.muzzleFlash.position.set(0, 0.02, -0.56);
    this.root.add(this.muzzleFlash);
  }

  get currentWeapon() {
    return WEAPONS[this.currentIndex];
  }

  unlock(weaponId) {
    this.unlocked[weaponId] = true;
    const idx = WEAPONS.findIndex((w) => w.id === weaponId);
    if (idx !== -1) this.equip(idx);
  }

  equip(idx) {
    const w = WEAPONS[idx];
    if (!w || !this.unlocked[w.id]) return false;
    this.currentIndex = idx;
    this.reloading = false;
    this.reloadTimer = 0;

    WEAPONS.forEach((wp) => {
      if (this.meshes[wp.id]) {
        this.meshes[wp.id].visible = wp.id === w.id;
      }
    });
    this.muzzleLight.color.setHex(w.color);
    this.muzzleFlash.material.color.setHex(w.color);
    return true;
  }

  canFire(suitEnergy) {
    if (this.reloading || this.fireTimer > 0) return { ok: false, reason: 'busy' };
    const w = this.currentWeapon;
    if (this.mag[w.id] <= 0) return { ok: false, reason: 'empty' };
    if (w.energyCost > 0 && suitEnergy < w.energyCost) return { ok: false, reason: 'no_energy' };
    return { ok: true };
  }

  triggerFire() {
    const w = this.currentWeapon;
    this.mag[w.id] -= 1;
    this.fireTimer = w.fireRate;
    this.recoilZ = w.id === 'railgun' ? 0.14 : w.id === 'arc' ? 0.065 : 0.05;
    this.recoilRot = w.id === 'railgun' ? 0.16 : 0.055;
    this.muzzleLight.intensity = w.id === 'railgun' ? 14 : 7;
    this.muzzleFlash.visible = true;
    this.muzzleFlash.rotation.z = Math.random() * Math.PI;
    this.muzzleFlash.scale.setScalar(w.id === 'railgun' ? 1.8 : 1.0);
    this.muzzleFlashTimer = 0.045;
  }

  startReload() {
    const w = this.currentWeapon;
    if (this.reloading) return false;
    if (this.mag[w.id] >= w.magSize) return false;
    if (w.id !== 'arc' && this.reserve[w.id] <= 0) return false;
    this.reloading = true;
    this.reloadTimer = w.reloadTime;
    return true;
  }

  addAmmo(weaponId, amount) {
    const w = WEAPONS.find((wp) => wp.id === weaponId);
    if (!w) return;
    this.reserve[weaponId] = Math.min(w.maxReserve, this.reserve[weaponId] + amount);
  }

  update(dt, isMoving, isSprinting, isAds) {
    if (this.fireTimer > 0) this.fireTimer = Math.max(0, this.fireTimer - dt);

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleFlash.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const w = this.currentWeapon;
        if (w.id === 'arc') {
          this.mag.arc = w.magSize;
        } else {
          const needed = w.magSize - this.mag[w.id];
          const take = Math.min(needed, this.reserve[w.id]);
          this.mag[w.id] += take;
          this.reserve[w.id] -= take;
        }
        this.reloading = false;
      }
    }

    // ADS interpolation
    const adsTarget = isAds && !this.reloading ? 1 : 0;
    this.adsAmount += (adsTarget - this.adsAmount) * Math.min(1, dt * 12);

    // Recoil spring back
    this.recoilZ += (0 - this.recoilZ) * Math.min(1, dt * 16);
    this.recoilRot += (0 - this.recoilRot) * Math.min(1, dt * 16);

    // Walk / Sprint bobbing
    const bobSpeed = isSprinting ? 12.5 : isMoving ? 8.2 : 1.6;
    const bobAmp = isSprinting ? 0.018 : isMoving ? 0.01 : 0.0025;
    this.swayTime += dt * bobSpeed;

    const hipX = 0.24;
    const hipY = -0.22;
    const hipZ = -0.44;

    const adsX = 0.0;
    const adsY = -0.155;
    const adsZ = -0.36;

    const reloadDrop = this.reloading ? Math.sin((1 - this.reloadTimer / this.currentWeapon.reloadTime) * Math.PI) * 0.16 : 0;
    const sprintTilt = isSprinting && !isAds ? -0.24 : 0;

    const bobX = Math.cos(this.swayTime * 0.5) * bobAmp * (1 - this.adsAmount * 0.75);
    const bobY = Math.abs(Math.sin(this.swayTime)) * bobAmp * (1 - this.adsAmount * 0.75);

    this.root.position.set(
      THREE.MathUtils.lerp(hipX, adsX, this.adsAmount) + bobX,
      THREE.MathUtils.lerp(hipY, adsY, this.adsAmount) - bobY - reloadDrop,
      THREE.MathUtils.lerp(hipZ, adsZ, this.adsAmount) + this.recoilZ
    );

    this.root.rotation.set(
      this.recoilRot - (this.reloading ? 0.35 : 0),
      sprintTilt,
      isSprinting && !isAds ? 0.14 : 0
    );
  }
}
