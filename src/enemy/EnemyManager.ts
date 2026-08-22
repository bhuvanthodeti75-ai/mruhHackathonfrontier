import {
  Scene,
  Vector3,
  Color3,
  MeshBuilder,
  StandardMaterial,
  TransformNode,
  Mesh
} from '@babylonjs/core';
import { EnemyModelLoader, HumanoidEnemyRig } from './EnemyModelLoader';
import { SoundFX } from '../audio/SoundFX';
import { LevelConfig } from '../level/LevelManager';

export interface EnemyInstance {
  id: number;
  rig: HumanoidEnemyRig;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  targetZ: number;
  state: 'APPROACHING' | 'ATTACKING' | 'STAGGERED' | 'DEAD';
  animTime: number;
  lastAttackTime: number;
  attackIntervalMs: number;
  staggerTimer: number;
  isBoss?: boolean;
}

export class EnemyManager {
  private scene: Scene;
  private soundFX: SoundFX;
  private loader: EnemyModelLoader;
  private enemies: EnemyInstance[] = [];
  private nextEnemyId: number = 1;

  // Wave state
  private currentLevelConfig: LevelConfig | null = null;
  private currentWaveNumber: number = 1;
  private enemiesToSpawnInWave: number = 0;
  private enemiesKilledInWave: number = 0;
  private totalEnemiesInWave: number = 0;
  private spawnTimer: number = 0;
  private spawnInterval: number = 3.0;
  private waveActive: boolean = false;

  public onPlayerDamaged?: (amount: number) => void;
  public onEnemyKilled?: (isHeadshot: boolean) => void;
  public onWaveCleared?: (waveNumber: number) => void;
  public isShieldActive: boolean = false;

  // Pre-created laser materials for optimization
  private enemyLaserMat!: StandardMaterial;
  private bossLaserMat!: StandardMaterial;

  constructor(scene: Scene, soundFX: SoundFX) {
    this.scene = scene;
    this.soundFX = soundFX;
    this.loader = new EnemyModelLoader(scene);

    // Pre-create laser materials to eliminate garbage collection / shader compilation spikes
    this.enemyLaserMat = new StandardMaterial('EnemyLaserMat', this.scene);
    this.enemyLaserMat.emissiveColor = new Color3(1.0, 0.2, 0.2);
    this.enemyLaserMat.disableLighting = true;

    this.bossLaserMat = new StandardMaterial('BossLaserMat', this.scene);
    this.bossLaserMat.emissiveColor = new Color3(1.0, 0.5, 0.0);
    this.bossLaserMat.disableLighting = true;
  }

  /**
   * Starts a specific wave for the given level configuration.
   */
  public startWave(config: LevelConfig, waveNumber: number) {
    this.currentLevelConfig = config;
    this.currentWaveNumber = waveNumber;
    this.totalEnemiesInWave = config.enemiesPerWave;
    this.enemiesToSpawnInWave = config.enemiesPerWave;
    this.enemiesKilledInWave = 0;
    this.spawnInterval = config.enemySpawnInterval;
    this.spawnTimer = this.spawnInterval * 0.5; // Quick first spawn
    this.waveActive = true;

    // Spawn first enemy immediately
    this.spawnNextWaveEnemy();
  }

  private async spawnNextWaveEnemy() {
    if (!this.currentLevelConfig || this.enemiesToSpawnInWave <= 0) return;

    this.enemiesToSpawnInWave--;
    const id = this.nextEnemyId++;
    const rig = await this.loader.loadEnemyModel(id);

    const isBoss = Boolean(
      this.currentLevelConfig.isBossLevel &&
      this.currentWaveNumber === this.currentLevelConfig.totalWaves &&
      this.enemiesToSpawnInWave === 0
    );

    const stopZ = 9.0;
    const laneX = (Math.random() - 0.5) * (isBoss ? 2 : 6);
    const startZ = isBoss ? 65 : (50 + Math.random() * 15);

    rig.root.position = new Vector3(laneX, -1.8, startZ);
    rig.root.rotation.y = Math.PI;

    // Scale and tint if Boss or Elite
    if (isBoss) {
      rig.root.scaling = new Vector3(1.6, 1.6, 1.6);
      rig.headMesh.scaling = new Vector3(1.5, 1.5, 1.5);
      rig.bodyMesh.scaling = new Vector3(1.5, 1.5, 1.5);
    } else if (this.currentLevelConfig.levelNumber >= 3 && Math.random() > 0.5) {
      // Elite variant
      rig.root.scaling = new Vector3(1.2, 1.2, 1.2);
    }

    const baseHealth = isBoss ? 500 : (100 * this.currentLevelConfig.enemyHealthMultiplier);
    const baseSpeed = isBoss ? 2.8 : (3.8 * this.currentLevelConfig.enemySpeedMultiplier);
    const baseDamage = Math.round((isBoss ? 10 : 4) * this.currentLevelConfig.enemyDamageMultiplier);

    const enemy: EnemyInstance = {
      id,
      rig,
      health: baseHealth,
      maxHealth: baseHealth,
      speed: baseSpeed,
      damage: baseDamage,
      targetZ: stopZ,
      state: 'APPROACHING',
      animTime: Math.random() * Math.PI * 2,
      lastAttackTime: performance.now() + 1500,
      attackIntervalMs: isBoss ? 1600 : Math.max(1400, 2200 / this.currentLevelConfig.enemyDamageMultiplier),
      staggerTimer: 0,
      isBoss
    };

    this.enemies.push(enemy);
  }

  public update(deltaTime: number, playerPos: Vector3) {
    if (!this.waveActive) return;

    const now = performance.now();

    // Wave Spawning Loop
    if (this.enemiesToSpawnInWave > 0) {
      this.spawnTimer += deltaTime;
      const aliveCount = this.enemies.filter(e => e.state !== 'DEAD').length;
      if (this.spawnTimer >= this.spawnInterval && aliveCount < 4) {
        this.spawnTimer = 0;
        this.spawnNextWaveEnemy();
      }
    }

    // Update active enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (enemy.state === 'DEAD') continue;

      if (enemy.state === 'STAGGERED') {
        enemy.staggerTimer -= deltaTime;
        if (enemy.staggerTimer <= 0) {
          enemy.state = enemy.rig.root.position.z <= enemy.targetZ ? 'ATTACKING' : 'APPROACHING';
        }
        continue;
      }

      if (enemy.state === 'APPROACHING') {
        enemy.animTime += deltaTime * 8.0;

        // Move directly forward towards player
        enemy.rig.root.position.z -= enemy.speed * deltaTime;

        // Walk animation (procedural limb swing for articulated rigs, or natural bobbing for GLB aliens)
        if (enemy.rig.leftLeg && enemy.rig.leftLeg !== enemy.rig.root && enemy.rig.leftLeg.name.includes('LeftLeg')) {
          const legSwing = Math.sin(enemy.animTime) * 0.5;
          enemy.rig.leftLeg.rotation.x = legSwing;
          enemy.rig.rightLeg.rotation.x = -legSwing;
          enemy.rig.leftArm.rotation.x = -legSwing * 0.6;
          enemy.rig.rightArm.rotation.x = legSwing * 0.6;
        } else {
          const bobY = Math.sin(enemy.animTime * 2) * 0.04;
          enemy.rig.root.position.y = -1.8 + bobY;
        }

        // Look at player position and shoot from far
        enemy.rig.root.lookAt(new Vector3(playerPos.x, -1.8, playerPos.z));
        enemy.rig.root.rotation.x = 0;
        enemy.rig.root.rotation.z = 0;

        if (now - enemy.lastAttackTime >= enemy.attackIntervalMs) {
          enemy.lastAttackTime = now;
          this.executeEnemyAttack(enemy, playerPos);
        }

        if (enemy.rig.root.position.z <= enemy.targetZ) {
          enemy.state = 'ATTACKING';
          if (enemy.rig.leftLeg && enemy.rig.leftLeg.name.includes('LeftLeg')) {
            enemy.rig.leftLeg.rotation.x = 0;
            enemy.rig.rightLeg.rotation.x = 0;
          }
          enemy.rig.root.position.y = -1.8;
        }
      } else if (enemy.state === 'ATTACKING') {
        // Face player position
        enemy.rig.root.lookAt(new Vector3(playerPos.x, -1.8, playerPos.z));
        enemy.rig.root.rotation.x = 0;
        enemy.rig.root.rotation.z = 0;

        if (now - enemy.lastAttackTime >= enemy.attackIntervalMs) {
          enemy.lastAttackTime = now;
          this.executeEnemyAttack(enemy, playerPos);
        }
      }
    }
  }

  private executeEnemyAttack(enemy: EnemyInstance, playerPos: Vector3) {
    this.soundFX.playEnemyLaser();

    const startPos = enemy.rig.root.position.add(new Vector3(0, 2.2, 0.4));
    const targetPos = playerPos.clone();

    const laser = MeshBuilder.CreateCylinder('EnemyBolt', {
      diameter: enemy.isBoss ? 0.1 : 0.05,
      height: enemy.isBoss ? 1.4 : 1.0
    }, this.scene);

    laser.material = enemy.isBoss ? this.bossLaserMat : this.enemyLaserMat;
    laser.position = startPos.clone();
    laser.lookAt(targetPos);
    laser.rotation.x += Math.PI / 2;

    const startTime = performance.now();
    const distance = Vector3.Distance(startPos, targetPos);
    const speed = enemy.isBoss ? 50.0 : 40.0;
    const duration = (distance / speed) * 1000;

    const interval = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1.0);
      laser.position = Vector3.Lerp(startPos, targetPos, progress);

      if (progress >= 1.0) {
        clearInterval(interval);
        laser.dispose();

        if (this.isShieldActive) {
          this.soundFX.playShieldDeflect();
        } else {
          if (this.onPlayerDamaged) {
            this.onPlayerDamaged(enemy.damage);
          }
        }
      }
    }, 16);
  }

  public applyDamage(meshName: string, damage: number, hitPoint?: Vector3): boolean {
    const enemy = this.enemies.find(e =>
      e.state !== 'DEAD' &&
      (meshName.includes(`_${e.id}`) || e.rig.headMesh.name === meshName || e.rig.bodyMesh.name === meshName)
    );

    if (!enemy) return false;

    enemy.health -= damage;
    const isHeadshot = meshName.includes('Head');

    enemy.state = 'STAGGERED';
    enemy.staggerTimer = 0.22;
    enemy.rig.root.position.z += 0.3; // Knockback

    if (enemy.health <= 0) {
      this.killEnemy(enemy, isHeadshot);
    }

    return true;
  }

  public applyAreaDamage(center: Vector3, radius: number, damage: number) {
    for (const enemy of this.enemies) {
      if (enemy.state === 'DEAD') continue;
      const dist = Vector3.Distance(enemy.rig.root.position, center);
      if (dist <= radius) {
        const falloff = 1 - (dist / radius);
        const actualDmg = Math.round(damage * (0.5 + falloff * 0.5));
        enemy.health -= actualDmg;
        enemy.state = 'STAGGERED';
        enemy.staggerTimer = 0.35;
        if (enemy.health <= 0) {
          this.killEnemy(enemy, false);
        }
      }
    }
  }

  private killEnemy(enemy: EnemyInstance, isHeadshot: boolean) {
    enemy.state = 'DEAD';
    enemy.rig.headMesh.isPickable = false;
    enemy.rig.bodyMesh.isPickable = false;

    this.enemiesKilledInWave++;

    const startRotX = enemy.rig.root.rotation.x;
    const startTime = performance.now();
    const duration = 350;

    const anim = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const p = Math.min(elapsed / duration, 1.0);
      enemy.rig.root.rotation.x = startRotX + p * (Math.PI / 2);
      enemy.rig.root.position.y = -1.8 - p * 0.4;

      if (p >= 1.0) {
        clearInterval(anim);
      }
    }, 16);

    if (this.onEnemyKilled) {
      this.onEnemyKilled(isHeadshot);
    }

    // Check if entire wave is completed
    const activeRemaining = this.enemies.filter(e => e.state !== 'DEAD').length;
    if (this.enemiesToSpawnInWave <= 0 && activeRemaining === 0) {
      this.waveActive = false;
      setTimeout(() => {
        if (this.onWaveCleared) {
          this.onWaveCleared(this.currentWaveNumber);
        }
      }, 1000);
    }

    setTimeout(() => {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) {
        this.enemies.splice(idx, 1);
        enemy.rig.root.dispose();
      }
    }, 2000);
  }

  public clearAllEnemies() {
    this.waveActive = false;
    for (const enemy of this.enemies) {
      enemy.rig.root.dispose();
    }
    this.enemies = [];
  }

  public getAliveEnemyMeshes(): Mesh[] {
    const meshes: Mesh[] = [];
    for (const e of this.enemies) {
      if (e.state !== 'DEAD') {
        meshes.push(e.rig.headMesh, e.rig.bodyMesh);
      }
    }
    return meshes;
  }
}

