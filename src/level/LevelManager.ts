export type WeaponId = 'BASIC_BULLET' | 'EXPLOSIVE' | 'PLASMA' | 'ULTIMATE';
export type TerritoryId = 'TERRITORY_1' | 'TERRITORY_2' | 'TERRITORY_3' | 'CITY_CORE';

export interface LevelConfig {
  levelNumber: number;
  levelName: string;
  totalWaves: number;
  enemiesPerWave: number;
  enemyHealthMultiplier: number;
  enemySpeedMultiplier: number;
  enemyDamageMultiplier: number;
  enemySpawnInterval: number;
  weaponUnlock: WeaponId | null;
  weaponUnlockName?: string;
  territoryUnlock: TerritoryId;
  territoryUnlockName: string;
  isBossLevel?: boolean;
}

export interface PlayerProgress {
  highestUnlockedLevel: number;
  unlockedWeapons: WeaponId[];
  unlockedTerritories: TerritoryId[];
  selectedWeaponId?: string;
}

const STORAGE_KEY = 'neon_guardian_save_v1';

export class LevelManager {
  public currentLevel: number = 1;
  public currentWave: number = 1;
  public totalWaves: number = 3;
  public isLevelCompleted: boolean = false;

  private currentConfig!: LevelConfig;
  private progress: PlayerProgress;

  // Events
  public onWaveChanged?: (wave: number, totalWaves: number, levelName: string) => void;
  public onLevelCompleted?: (config: LevelConfig, nextLevel: number) => void;
  public onGameWon?: (score: number) => void;

  constructor() {
    this.progress = this.loadProgress();
    if (!this.progress.selectedWeaponId) {
      this.progress.selectedWeaponId = 'PISTOL';
    }
    this.currentConfig = this.getLevelConfig(this.currentLevel);
  }

  public getSelectedWeapon(): string {
    return this.progress.selectedWeaponId || 'PISTOL';
  }

  public setSelectedWeapon(weaponId: string) {
    this.progress.selectedWeaponId = weaponId;
    this.saveProgress();
  }

  /**
   * Data-driven level configurations for Levels 1–4, plus scalable algorithm for future 100 levels.
   */
  public getLevelConfig(level: number): LevelConfig {
    if (level === 1) {
      return {
        levelNumber: 1,
        levelName: 'CITY ENTRANCE',
        totalWaves: 3,
        enemiesPerWave: 3,
        enemyHealthMultiplier: 1.0,
        enemySpeedMultiplier: 1.0,
        enemyDamageMultiplier: 1.0,
        enemySpawnInterval: 3.5,
        weaponUnlock: 'BASIC_BULLET',
        weaponUnlockName: 'KITSUNE TACTICAL .45',
        territoryUnlock: 'TERRITORY_1',
        territoryUnlockName: 'SECTOR 01: PERIMETER GATE',
        isBossLevel: false
      };
    } else if (level === 2) {
      return {
        levelNumber: 2,
        levelName: 'INDUSTRIAL DISTRICT',
        totalWaves: 3,
        enemiesPerWave: 4,
        enemyHealthMultiplier: 1.3,
        enemySpeedMultiplier: 1.15,
        enemyDamageMultiplier: 1.2,
        enemySpawnInterval: 3.0,
        weaponUnlock: 'EXPLOSIVE',
        weaponUnlockName: 'EXPLOSIVE / BOMB AMMO',
        territoryUnlock: 'TERRITORY_2',
        territoryUnlockName: 'SECTOR 02: REFINERY HUB',
        isBossLevel: false
      };
    } else if (level === 3) {
      return {
        levelNumber: 3,
        levelName: 'ENERGY DISTRICT',
        totalWaves: 4,
        enemiesPerWave: 5,
        enemyHealthMultiplier: 1.65,
        enemySpeedMultiplier: 1.3,
        enemyDamageMultiplier: 1.4,
        enemySpawnInterval: 2.6,
        weaponUnlock: 'PLASMA',
        weaponUnlockName: 'PLASMA ENERGY CHARGE',
        territoryUnlock: 'TERRITORY_3',
        territoryUnlockName: 'SECTOR 03: POWER GRID',
        isBossLevel: false
      };
    } else if (level === 4) {
      return {
        levelNumber: 4,
        levelName: 'CITY CORE',
        totalWaves: 4,
        enemiesPerWave: 6,
        enemyHealthMultiplier: 2.2,
        enemySpeedMultiplier: 1.45,
        enemyDamageMultiplier: 1.8,
        enemySpawnInterval: 2.2,
        weaponUnlock: 'ULTIMATE',
        weaponUnlockName: 'ULTIMATE NEXUS ANNIHILATOR',
        territoryUnlock: 'CITY_CORE',
        territoryUnlockName: 'SECTOR 04: NEXUS SANCTUM',
        isBossLevel: true
      };
    }

    // Scalable formula for future levels 5 to 100
    const extra = level - 4;
    return {
      levelNumber: level,
      levelName: `DEEP ZONE SECTOR ${level}`,
      totalWaves: Math.min(6, 4 + Math.floor(extra / 10)),
      enemiesPerWave: Math.min(12, 6 + Math.floor(extra / 4)),
      enemyHealthMultiplier: 2.2 + extra * 0.15,
      enemySpeedMultiplier: Math.min(2.0, 1.45 + extra * 0.03),
      enemyDamageMultiplier: 1.8 + extra * 0.1,
      enemySpawnInterval: Math.max(1.2, 2.2 - extra * 0.02),
      weaponUnlock: null,
      territoryUnlock: 'CITY_CORE',
      territoryUnlockName: `ZONE ${level} FORTIFIED SECTOR`,
      isBossLevel: level % 5 === 0
    };
  }

  public startLevel(levelNum: number = 1): LevelConfig {
    this.currentLevel = levelNum;
    this.currentWave = 1;
    this.isLevelCompleted = false;
    this.currentConfig = this.getLevelConfig(levelNum);
    this.totalWaves = this.currentConfig.totalWaves;

    if (this.onWaveChanged) {
      this.onWaveChanged(this.currentWave, this.totalWaves, this.currentConfig.levelName);
    }

    return this.currentConfig;
  }

  public getCurrentConfig(): LevelConfig {
    return this.currentConfig;
  }

  public nextWave(): boolean {
    if (this.currentWave < this.totalWaves) {
      this.currentWave++;
      if (this.onWaveChanged) {
        this.onWaveChanged(this.currentWave, this.totalWaves, this.currentConfig.levelName);
      }
      return true;
    } else {
      this.completeLevel();
      return false;
    }
  }

  public completeLevel() {
    this.isLevelCompleted = true;

    // Record unlocks & progression
    if (this.currentConfig.weaponUnlock && !this.progress.unlockedWeapons.includes(this.currentConfig.weaponUnlock)) {
      this.progress.unlockedWeapons.push(this.currentConfig.weaponUnlock);
    }

    if (!this.progress.unlockedTerritories.includes(this.currentConfig.territoryUnlock)) {
      this.progress.unlockedTerritories.push(this.currentConfig.territoryUnlock);
    }

    if (this.currentLevel >= this.progress.highestUnlockedLevel) {
      this.progress.highestUnlockedLevel = this.currentLevel + 1;
    }

    this.saveProgress();

    const nextLevelNum = this.currentLevel + 1;
    if (this.onLevelCompleted) {
      this.onLevelCompleted(this.currentConfig, nextLevelNum);
    }
  }

  public nextLevel(): LevelConfig {
    return this.startLevel(this.currentLevel + 1);
  }

  public getProgress(): PlayerProgress {
    return this.progress;
  }

  public isWeaponUnlocked(weaponId: WeaponId): boolean {
    return this.progress.unlockedWeapons.includes(weaponId);
  }

  private loadProgress(): PlayerProgress {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch {
      // Fallback
    }

    return {
      highestUnlockedLevel: 1,
      unlockedWeapons: ['BASIC_BULLET'],
      unlockedTerritories: ['TERRITORY_1']
    };
  }

  private saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // Storage unavailable fallback
    }
  }
}
