import {
  Scene,
  Camera,
  TransformNode,
  Vector3,
  Color3,
  MeshBuilder,
  StandardMaterial,
  PointLight,
  Mesh
} from '@babylonjs/core';
import { WeaponModelLoader, WeaponRig, WEAPON_CONFIG } from './WeaponModelLoader';
import { SoundFX } from '../audio/SoundFX';

export interface HitResult {
  hit: boolean;
  point?: Vector3;
  mesh?: Mesh;
  damage: number;
  isHeadshot: boolean;
}

export class WeaponSystem {
  private scene: Scene;
  private camera: Camera;
  private soundFX: SoundFX;

  // Exact View-Model Hierarchy:
  // Camera -> WeaponHolder -> GLGun -> Muzzle
  public weaponHolder: TransformNode;
  public gun: TransformNode | null = null;
  public muzzle: TransformNode | null = null;

  // View-model base offset relative to camera
  private defaultHolderPosition: Vector3 = new Vector3(
    WEAPON_CONFIG.WEAPON_POSITION_X,
    WEAPON_CONFIG.WEAPON_POSITION_Y,
    WEAPON_CONFIG.WEAPON_POSITION_Z
  );
  private defaultHolderRotation: Vector3 = Vector3.Zero();

  // Recoil & Sway
  private recoilOffset: Vector3 = Vector3.Zero();
  private recoilRotOffset: Vector3 = Vector3.Zero();
  private swayTime: number = 0;

  // Pre-created materials for performance / smoothness
  private tracerMat: StandardMaterial;
  private sparkMat: StandardMaterial;

  // Weapon Stats & Fire Rate
  public isUnlimitedAmmo: boolean = true;
  public maxMagAmmo: number = 999;
  public currentAmmo: number = Infinity;
  public reserveAmmo: number = Infinity;
  public fireCooldownMs: number = 200; // Configurable fire cooldown (0.2s)
  private lastFireTime: number = 0;
  private isReloading: boolean = false;
  private reloadDurationMs: number = 1500;

  // Muzzle Effects
  private muzzleLight: PointLight;
  private muzzleFlashMesh: Mesh;
  private muzzleFlashMat: StandardMaterial;

  // Hit Callback
  public onEnemyHit?: (hit: HitResult) => void;

  constructor(scene: Scene, camera: Camera, soundFX: SoundFX) {
    this.scene = scene;
    this.camera = camera;
    this.soundFX = soundFX;

    // 1. Create WeaponHolder parented directly to Camera
    this.weaponHolder = new TransformNode('WeaponHolder', this.scene);
    this.weaponHolder.parent = this.camera;
    this.weaponHolder.position = this.defaultHolderPosition.clone();
    this.weaponHolder.rotation = this.defaultHolderRotation.clone();

    // 2. Muzzle Flash Light (Neon Cyan/Gold energy flash)
    this.muzzleLight = new PointLight('MuzzleLight', Vector3.Zero(), this.scene);
    this.muzzleLight.diffuse = new Color3(0.0, 1.0, 0.85); // Sci-Fi Cyan
    this.muzzleLight.intensity = 0;
    this.muzzleLight.range = 8;

    // 3. Muzzle Flash Flare Mesh (Futuristic energy starburst)
    this.muzzleFlashMat = new StandardMaterial('MuzzleFlashMat', this.scene);
    this.muzzleFlashMat.emissiveColor = new Color3(0.2, 1.0, 0.9); // Bright Cyan/White
    this.muzzleFlashMat.disableLighting = true;
    this.muzzleFlashMesh = MeshBuilder.CreatePlane('MuzzleFlash', { size: 0.18 }, this.scene);
    this.muzzleFlashMesh.material = this.muzzleFlashMat;
    this.muzzleFlashMesh.isPickable = false;
    this.muzzleFlashMesh.isVisible = false;

    // Pre-create tracer and spark materials for performance / smoothness
    this.tracerMat = new StandardMaterial('TracerMat', this.scene);
    this.tracerMat.emissiveColor = new Color3(0.0, 1.0, 0.7); // Neon Sci-Fi Cyan/Green
    this.tracerMat.disableLighting = true;

    this.sparkMat = new StandardMaterial('HitSparkMat', this.scene);
    this.sparkMat.emissiveColor = new Color3(0.0, 1.0, 0.85); // Bright Neon Cyan sparks
    this.sparkMat.disableLighting = true;

    this.initWeapon(1);
  }

  public async switchWeaponForLevel(levelNum: number = 1) {
    if (this.gun) {
      // Unparent muzzle effects before disposing old weapon
      this.muzzleFlashMesh.parent = null;
      this.muzzleLight.parent = null;
      this.gun.dispose();
      this.gun = null;
      this.muzzle = null;
    }

    // Configure fire rate based on weapon type
    if (levelNum === 2) {
      this.fireCooldownMs = 130; // Fast-firing Heavy LMG
    } else {
      this.fireCooldownMs = 200; // Tactical Semi-Auto .45
    }

    const loader = new WeaponModelLoader(this.scene);
    const rig: WeaponRig = await loader.loadWeaponForLevel(levelNum);

    this.gun = rig.gunMesh;
    this.muzzle = rig.muzzleNode;

    // Attach Gun to WeaponHolder
    this.gun.parent = this.weaponHolder;
    this.gun.position = Vector3.Zero();

    // Attach Muzzle effects directly to Muzzle node
    this.muzzleFlashMesh.parent = this.muzzle;
    this.muzzleFlashMesh.position = Vector3.Zero();
    this.muzzleLight.parent = this.muzzle;
    this.muzzleLight.position = Vector3.Zero();
  }

  private async initWeapon(levelNum: number = 1) {
    await this.switchWeaponForLevel(levelNum);
  }

  public update(deltaTime: number) {
    if (!this.gun) return;

    // 1. Subtle Breathing Sway (FPS view-model idle movement)
    this.swayTime += deltaTime * 2.0;
    const swayX = Math.sin(this.swayTime) * 0.0015;
    const swayY = Math.cos(this.swayTime * 2) * 0.0012;

    // 2. Smooth Recoil Spring Recovery
    this.recoilOffset = Vector3.Lerp(this.recoilOffset, Vector3.Zero(), deltaTime * 16);
    this.recoilRotOffset = Vector3.Lerp(this.recoilRotOffset, Vector3.Zero(), deltaTime * 18);

    // Apply sway + recoil to Gun within WeaponHolder relative to base rotation
    this.gun.position = new Vector3(swayX, swayY, 0).add(this.recoilOffset);
    this.gun.rotation = new Vector3(
      WEAPON_CONFIG.WEAPON_ROTATION_X + swayY * 0.3,
      WEAPON_CONFIG.WEAPON_ROTATION_Y + swayX * 0.3,
      WEAPON_CONFIG.WEAPON_ROTATION_Z
    ).add(this.recoilRotOffset);
  }

  /**
   * Sound preparation hook for weapon firing.
   */
  public playWeaponFireSound() {
    this.soundFX.playGunshot();
  }

  public canShoot(): boolean {
    const now = performance.now();
    return (
      !this.isReloading &&
      (this.isUnlimitedAmmo || this.currentAmmo > 0) &&
      now - this.lastFireTime >= this.fireCooldownMs
    );
  }

  /**
   * Triggers the complete weapon firing pipeline:
   * 1. Unlimited Ammo firing
   * 2. Audio trigger (playWeaponFireSound)
   * 3. Subtle recoil impulse
   * 4. Short futuristic muzzle flash at Muzzle
   * 5. Authoritative Camera Raycast hit detection
   * 6. Fast visual energy tracer from Muzzle to hit/target point
   * 7. Enemy damage & futuristic spark hit effect
   */
  public shoot(): boolean {
    const now = performance.now();
    if (this.isReloading) return false;

    if (!this.isUnlimitedAmmo && this.currentAmmo <= 0) {
      if (now - this.lastFireTime >= 300) {
        this.soundFX.playDryFire();
        this.lastFireTime = now;
      }
      return false;
    }

    if (now - this.lastFireTime < this.fireCooldownMs) {
      return false;
    }

    this.lastFireTime = now;
    if (!this.isUnlimitedAmmo) {
      this.currentAmmo--;
    }

    // 1. Audio
    this.playWeaponFireSound();

    // 2. Subtle First-Person Gun Recoil Impulse
    this.recoilOffset.z -= 0.04;
    this.recoilOffset.y += 0.008;
    this.recoilRotOffset.x -= 0.05;
    this.recoilRotOffset.y += (Math.random() - 0.5) * 0.01;

    // 3. Short Futuristic Muzzle Flash
    this.triggerMuzzleFlash();

    // 4. Authoritative Camera Center Raycast
    const ray = this.camera.getForwardRay(180);
    let targetPoint = ray.origin.add(ray.direction.scale(90));

    const pickResult = this.scene.pickWithRay(ray, (mesh) => {
      return mesh.isPickable && mesh.name.startsWith('Enemy_');
    });

    if (pickResult && pickResult.hit && pickResult.pickedMesh && pickResult.pickedPoint) {
      targetPoint = pickResult.pickedPoint;
      const hitMesh = pickResult.pickedMesh as Mesh;
      const isHeadshot = pickResult.pickedMesh.name.includes('Head');
      const damage = isHeadshot ? 150 : 65;

      this.soundFX.playHitmarker(isHeadshot);

      // Spawn futuristic energy sparks at hit point
      this.spawnHitEffect(targetPoint);

      if (this.onEnemyHit) {
        this.onEnemyHit({
          hit: true,
          point: targetPoint,
          mesh: hitMesh,
          damage,
          isHeadshot
        });
      }
    }

    // 5. Visual Energy Tracer from Muzzle to Target Point
    this.spawnTracer(targetPoint);

    // Auto reload if empty
    if (this.currentAmmo === 0 && this.reserveAmmo > 0) {
      this.reload();
    }

    return true;
  }

  private triggerMuzzleFlash() {
    if (!this.muzzle) return;
    this.muzzle.computeWorldMatrix(true);
    this.muzzleFlashMesh.isVisible = true;
    this.muzzleFlashMesh.rotation.z = Math.random() * Math.PI * 2;
    this.muzzleLight.intensity = 4.0;

    setTimeout(() => {
      this.muzzleFlashMesh.isVisible = false;
      this.muzzleLight.intensity = 0;
    }, 45);
  }

  private spawnTracer(targetPoint: Vector3) {
    if (!this.muzzle) return;

    this.muzzle.computeWorldMatrix(true);
    const muzzleWorldPos = this.muzzle.getAbsolutePosition();
    const distance = Vector3.Distance(muzzleWorldPos, targetPoint);
    if (distance <= 0.1) return;

    const tracer = MeshBuilder.CreateCylinder('Tracer', {
      diameter: 0.03,
      height: distance
    }, this.scene);

    tracer.material = this.tracerMat;
    tracer.isPickable = false;
    tracer.position = Vector3.Center(muzzleWorldPos, targetPoint);
    tracer.lookAt(targetPoint);
    tracer.rotation.x += Math.PI / 2;

    setTimeout(() => {
      tracer.dispose();
    }, 50);
  }

  private spawnHitEffect(hitPoint: Vector3) {
    const sparkCount = 6;
    const sparks: Mesh[] = [];
    const velocities: Vector3[] = [];

    for (let i = 0; i < sparkCount; i++) {
      const spark = MeshBuilder.CreatePlane(`HitSpark_${i}`, { size: 0.05 }, this.scene);
      spark.material = this.sparkMat;
      spark.position = hitPoint.clone();
      spark.isPickable = false;

      const vx = (Math.random() - 0.5) * 3.5;
      const vy = (Math.random() - 0.5) * 3.5 + 0.8;
      const vz = (Math.random() - 0.5) * 3.5;
      velocities.push(new Vector3(vx, vy, vz));
      sparks.push(spark);
    }

    const startTime = performance.now();
    const anim = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const progress = elapsed / 110;

      if (progress >= 1.0) {
        clearInterval(anim);
        for (const s of sparks) {
          s.dispose();
        }
      } else {
        const dt = 0.016;
        for (let i = 0; i < sparks.length; i++) {
          sparks[i].position.addInPlace(velocities[i].scale(dt));
          sparks[i].scaling.scaleInPlace(0.90);
        }
      }
    }, 16);
  }

  public reload(): boolean {
    if (this.isReloading || this.currentAmmo >= this.maxMagAmmo || this.reserveAmmo <= 0) {
      return false;
    }

    this.isReloading = true;
    this.soundFX.playReload();

    // Reload animation dip
    this.recoilOffset.y -= 0.08;
    this.recoilRotOffset.x += 0.15;

    setTimeout(() => {
      const needed = this.maxMagAmmo - this.currentAmmo;
      const amount = Math.min(needed, this.reserveAmmo);
      this.currentAmmo += amount;
      this.reserveAmmo -= amount;
      this.isReloading = false;
    }, this.reloadDurationMs);

    return true;
  }

  public getIsReloading(): boolean {
    return this.isReloading;
  }
}

