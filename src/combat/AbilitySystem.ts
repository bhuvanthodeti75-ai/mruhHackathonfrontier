import {
  Scene,
  Camera,
  Vector3,
  Color3,
  MeshBuilder,
  StandardMaterial,
  PointLight,
  Mesh,
  TransformNode
} from '@babylonjs/core';
import { SoundFX } from '../audio/SoundFX';
import { EnemyManager } from '../enemy/EnemyManager';

export class AbilitySystem {
  private scene: Scene;
  private camera: Camera;
  private soundFX: SoundFX;
  private enemyManager: EnemyManager;

  // Shield state
  public shieldEnergy: number = 200;
  public maxShieldEnergy: number = 200;
  public isShieldActive: boolean = false;
  private shieldMesh: Mesh;
  private shieldMat: StandardMaterial;

  // Pre-created materials for performance / smoothness
  private plasmaMat: StandardMaterial;
  private detonatedMat: StandardMaterial;

  // Fireball / Plasma Projectile state
  private lastFireballTime: number = 0;
  public fireballCooldownMs: number = 2000;

  constructor(scene: Scene, camera: Camera, soundFX: SoundFX, enemyManager: EnemyManager) {
    this.scene = scene;
    this.camera = camera;
    this.soundFX = soundFX;
    this.enemyManager = enemyManager;

    // Build Shield Mesh
    this.shieldMat = new StandardMaterial('HexShieldMat', this.scene);
    this.shieldMat.diffuseColor = new Color3(0.0, 0.8, 1.0);
    this.shieldMat.emissiveColor = new Color3(0.0, 0.6, 0.9);
    this.shieldMat.alpha = 0.45;
    this.shieldMat.wireframe = true;

    this.shieldMesh = MeshBuilder.CreateDisc('PlayerShield', { radius: 1.4, tessellation: 6 }, this.scene);
    this.shieldMesh.material = this.shieldMat;
    this.shieldMesh.parent = this.camera;
    this.shieldMesh.position = new Vector3(0, 0, 1.3);
    this.shieldMesh.isVisible = false;

    // Pre-create materials for fireball/plasma/explosion to improve frame rate smoothness
    this.plasmaMat = new StandardMaterial('PlasmaOrbMat', this.scene);
    this.plasmaMat.emissiveColor = new Color3(1.0, 0.4, 0.0);
    this.plasmaMat.disableLighting = true;

    this.detonatedMat = new StandardMaterial('ExplosionBlastMat', this.scene);
    this.detonatedMat.emissiveColor = new Color3(1.0, 0.6, 0.1);
    this.detonatedMat.alpha = 0.8;
    this.detonatedMat.disableLighting = true;
  }

  public update(deltaTime: number) {
    // Shield energy management
    if (this.isShieldActive) {
      this.shieldEnergy = Math.max(0, this.shieldEnergy - deltaTime * 20); // Slower drain
      if (this.shieldEnergy <= 0) {
        this.deactivateShield();
      }
    } else {
      this.shieldEnergy = Math.min(this.maxShieldEnergy, this.shieldEnergy + deltaTime * 25); // Faster recharge
    }
  }

  public activateShield(): boolean {
    if (this.shieldEnergy <= 10) return false;
    if (!this.isShieldActive) {
      this.isShieldActive = true;
      this.enemyManager.isShieldActive = true;
      this.shieldMesh.isVisible = true;
      this.soundFX.playShieldActivate();
    }
    return true;
  }

  public deactivateShield() {
    if (this.isShieldActive) {
      this.isShieldActive = false;
      this.enemyManager.isShieldActive = false;
      this.shieldMesh.isVisible = false;
    }
  }

  public canLaunchFireball(): boolean {
    return performance.now() - this.lastFireballTime >= this.fireballCooldownMs;
  }

  public launchFireball(): boolean {
    if (!this.canLaunchFireball()) return false;

    this.lastFireballTime = performance.now();
    this.soundFX.playFireballLaunch();

    const forwardRay = this.camera.getForwardRay(80);
    const startPos = this.camera.position.add(forwardRay.direction.scale(0.8));
    const direction = forwardRay.direction.normalize();

    // Fireball Sphere Mesh
    const orb = MeshBuilder.CreateSphere('PlasmaOrb', { diameter: 0.5, segments: 16 }, this.scene);
    orb.material = this.plasmaMat;
    orb.position = startPos.clone();

    const orbLight = new PointLight('OrbLight', Vector3.Zero(), this.scene);
    orbLight.diffuse = new Color3(1.0, 0.5, 0.0);
    orbLight.intensity = 2.0;
    orbLight.range = 10;
    orbLight.parent = orb;

    const speed = 40; // units / sec
    const startTime = performance.now();

    const updateInterval = setInterval(() => {
      orb.position.addInPlace(direction.scale(speed * 0.016));

      // Check collision with enemies or ground
      const currentPos = orb.position;
      let impacted = false;

      // Ground or distance limit
      if (currentPos.y <= -1.8 || Vector3.Distance(startPos, currentPos) > 75) {
        impacted = true;
      }

      // Check proximity to enemies
      const aliveMeshes = this.enemyManager.getAliveEnemyMeshes();
      for (const m of aliveMeshes) {
        if (Vector3.Distance(m.absolutePosition, currentPos) < 1.2) {
          impacted = true;
          break;
        }
      }

      if (impacted) {
        clearInterval(updateInterval);
        this.detonateFireball(currentPos);
        orb.dispose();
      }
    }, 16);

    return true;
  }

  private detonateFireball(impactPos: Vector3) {
    this.soundFX.playExplosion();

    const blastSphere = MeshBuilder.CreateSphere('BlastSphere', { diameter: 0.6, segments: 16 }, this.scene);
    blastSphere.position = impactPos.clone();
    blastSphere.material = this.detonatedMat;

    // Apply 250 Area of Effect damage within 6.0 meters
    this.enemyManager.applyAreaDamage(impactPos, 6.0, 250);

    const startTime = performance.now();
    const anim = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const progress = elapsed / 300;
      if (progress >= 1.0) {
        clearInterval(anim);
        blastSphere.dispose();
      } else {
        const scale = 1 + progress * 8.0;
        blastSphere.scaling = new Vector3(scale, scale, scale);
        blastSphere.visibility = 1 - progress;
      }
    }, 16);
  }
}
