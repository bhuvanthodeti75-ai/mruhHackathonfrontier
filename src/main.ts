import { Engine, Scene, Vector3 } from '@babylonjs/core';
import { EnvironmentManager } from './scene/EnvironmentManager';
import { FPSCamera } from './camera/FPSCamera';
import { WeaponSystem, HitResult } from './weapon/WeaponSystem';
import { EnemyManager } from './enemy/EnemyManager';
import { AbilitySystem } from './combat/AbilitySystem';
import { SoundFX } from './audio/SoundFX';
import { HUDManager } from './hud/HUDManager';
import { HandTracker } from './gestures/HandTracker';
import { GestureClassifier } from './gestures/GestureClassifier';
import { LevelManager, LevelConfig } from './level/LevelManager';
import { CampaignMap } from './map/CampaignMap';
import { CinematicManager } from './cinematic/CinematicManager';
import { SettingsManager, GameSettings } from './config/SettingsManager';

class NeonGuardianGame {
  private canvas: HTMLCanvasElement;
  private engine: Engine;
  private scene: Scene;

  private soundFX: SoundFX;
  private environment: EnvironmentManager;
  private fpsCamera: FPSCamera;
  private weaponSystem: WeaponSystem;
  private enemyManager: EnemyManager;
  private abilitySystem: AbilitySystem;
  private hud: HUDManager;
  private levelManager: LevelManager;
  private campaignMap: CampaignMap;
  private cinematicManager: CinematicManager;
  private settingsManager: SettingsManager;

  // Real Hand Tracking & Gestures
  private handTracker: HandTracker;
  private gestureClassifier: GestureClassifier;
  private statusTextEl: HTMLElement | null;

  // Game State
  private isPlaying: boolean = false;
  private isPaused: boolean = false;
  private playerHP: number = 300;
  private maxPlayerHP: number = 300;
  private score: number = 0;
  private playerName: string = '';

  constructor() {
    this.canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;
    this.engine = new Engine(this.canvas, true, { preserveDrawingBuffer: true, stencil: true });
    this.scene = new Scene(this.engine);

    // 1. Initialize Subsystems
    this.soundFX = new SoundFX();
    this.environment = new EnvironmentManager(this.scene);
    this.fpsCamera = new FPSCamera(this.scene, this.canvas);
    this.weaponSystem = new WeaponSystem(this.scene, this.fpsCamera.camera, this.soundFX);
    this.enemyManager = new EnemyManager(this.scene, this.soundFX);
    this.abilitySystem = new AbilitySystem(this.scene, this.fpsCamera.camera, this.soundFX, this.enemyManager);
    this.hud = new HUDManager();
    this.levelManager = new LevelManager();
    this.cinematicManager = new CinematicManager(this.scene, this.fpsCamera.camera);
    this.settingsManager = new SettingsManager();

    // Wire settings manager
    this.applySettings(this.settingsManager.getSettings());
    this.settingsManager.onSettingsChanged = (settings) => this.applySettings(settings);
    this.settingsManager.onOpenSettings = () => this.openSettings();
    this.settingsManager.onCloseSettings = () => this.closeSettings();

    this.campaignMap = new CampaignMap(
      this.levelManager,
      (levelNum: number) => {
        this.launchSpecificLevel(levelNum);
      },
      () => {
        if (!this.isPlaying) {
          this.hud.showMenu();
        }
      },
      () => {
        this.openSettings();
      }
    );

    // 2. Real MediaPipe Hand Tracker
    const videoEl = document.getElementById('webcam-video') as HTMLVideoElement;
    const canvasEl = document.getElementById('landmark-canvas') as HTMLCanvasElement;
    this.handTracker = new HandTracker(videoEl, canvasEl);
    this.gestureClassifier = new GestureClassifier();
    this.statusTextEl = document.getElementById('tracking-status-text');

    // 3. Connect Gameplay Events & Direct Input
    this.setupEventHandlers();
    this.setupDirectInput();
    this.setupGestureCallbacks();

    // 4. Setup Render Loop
    this.setupRenderLoop();

    // 5. Initial HUD state
    this.hud.updateHealth(this.playerHP, this.maxPlayerHP);
    this.hud.updateShield(this.abilitySystem.shieldEnergy, this.abilitySystem.maxShieldEnergy);
    this.hud.updateAmmo(this.weaponSystem.currentAmmo, this.weaponSystem.reserveAmmo);
    this.hud.updateScore(this.score);
    this.hud.updateSectorInfo(
      this.levelManager.currentLevel,
      this.levelManager.currentWave,
      this.levelManager.totalWaves,
      this.levelManager.getCurrentConfig().levelName
    );

    // 6. Bind Menu Buttons
    const startBtn = document.getElementById('btn-start-game');
    if (startBtn) {
      startBtn.onclick = () => this.startMissionFlow();
    }

    const openMapBtn = document.getElementById('btn-open-map');
    if (openMapBtn) {
      openMapBtn.onclick = () => {
        this.hud.hideMenu();
        this.campaignMap.show();
      };
    }

    // 7. Bind Pause HUD Button
    this.hud.bindPauseButton(() => {
      if (this.isPlaying) {
        if (this.isPaused) {
          this.resumeGame();
        } else {
          this.pauseGame();
        }
      }
    });

    // 8. Bind Settings HUD Button
    this.hud.bindSettingsButton(() => {
      this.openSettings();
    });

    window.addEventListener('resize', () => {
      this.engine.resize();
    });

    // 9. Start with the Player Name Screen instead of starting mission flow directly
    this.setupNameScreen();
  }

  private setupDirectInput() {
    // Mouse Left-Click & Keyboard inputs as simultaneous backup
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0 && this.isPlaying && !this.isPaused) {
        if (this.weaponSystem.canShoot()) {
          this.weaponSystem.shoot();
          this.fpsCamera.addCameraShake(0.015);
          this.hud.setGestureActive('FIST');
          setTimeout(() => this.hud.setGestureActive('NONE'), 120);
        }
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.settingsManager.isVisible()) {
          this.closeSettings();
          return;
        }
        if (this.isPlaying) {
          if (this.isPaused) {
            this.resumeGame();
          } else {
            this.pauseGame();
          }
        }
        return;
      }

      if (e.code === 'Space' && this.isPlaying && !this.isPaused && !this.cinematicManager.isPlaying) {
        if (this.weaponSystem.canShoot()) {
          this.weaponSystem.shoot();
          this.fpsCamera.addCameraShake(0.015);
          this.hud.setGestureActive('FIST');
          setTimeout(() => this.hud.setGestureActive('NONE'), 120);
        }
      } else if (e.code === 'KeyR' && this.isPlaying && !this.isPaused && !this.cinematicManager.isPlaying) {
        this.weaponSystem.reload();
      } else if (e.code === 'KeyE' && this.isPlaying && !this.isPaused && !this.cinematicManager.isPlaying) {
        if (this.abilitySystem.canLaunchFireball()) {
          this.abilitySystem.launchFireball();
          this.hud.setGestureActive('FIREBALL');
          setTimeout(() => this.hud.setGestureActive('NONE'), 200);
        }
      }
    });
  }

  private setupGestureCallbacks() {
    // Real Hand Tracking Frame Callback
    this.handTracker.onTrackingResult = (result) => {
      if (!this.isPlaying) return;

      // When game is paused or settings is open, do not move camera or trigger abilities
      if (this.isPaused || this.settingsManager.isVisible()) {
        if (this.statusTextEl) {
          this.statusTextEl.textContent = result.hasHand ? 'HAND DETECTED (PAUSED)' : 'PAUSED';
          this.statusTextEl.style.color = '#7a9bb5';
        }
        return;
      }

      const dt = this.engine.getDeltaTime() / 1000;

      // 1. Hand Position Aiming (Camera Yaw & Pitch control)
      if (result.hasHand && result.landmarks && result.landmarks.length >= 21) {
        // Calculate palm center from wrist (0) and middle MCP (9)
        const centerRawX = (result.landmarks[0].x + result.landmarks[9].x) / 2;
        const centerRawY = (result.landmarks[0].y + result.landmarks[9].y) / 2;
        const handX = 1 - centerRawX; // Mirrored video: moving hand right increases handX
        const handY = 1 - centerRawY; // Moving hand up increases handY

        this.fpsCamera.updateHandAim(handX, handY, true);
      } else {
        this.fpsCamera.updateHandAim(0, 0, false);
      }

      // If cinematic is currently playing, do not trigger combat abilities
      if (this.cinematicManager.isPlaying) return;

      // 2. Hand Gesture Classification (Abilities: Fist, Open Palm, Fireball)
      const classification = this.gestureClassifier.classify(result.landmarks);

      if (this.statusTextEl) {
        if (classification.gesture !== 'NONE') {
          this.statusTextEl.textContent = `${classification.gesture} (${classification.confidence}%)`;
          this.statusTextEl.style.color = classification.isStable ? '#00ff66' : '#ffaa00';
        } else {
          this.statusTextEl.textContent = result.hasHand ? 'HAND DETECTED' : 'AWAITING HAND...';
          this.statusTextEl.style.color = '#7a9bb5';
        }
      }

      // Handle gestures
      if (classification.isStable) {
        if (classification.gesture === 'FIST') {
          this.hud.setGestureActive('FIST');
          if (this.weaponSystem.canShoot()) {
            this.weaponSystem.shoot();
            this.fpsCamera.addCameraShake(0.015);
          }
        } else if (classification.gesture === 'OPEN_PALM') {
          this.hud.setGestureActive('OPEN_PALM');
          this.abilitySystem.activateShield();
        } else if (classification.gesture === 'FIREBALL') {
          this.hud.setGestureActive('FIREBALL');
          if (this.abilitySystem.canLaunchFireball()) {
            this.abilitySystem.launchFireball();
            this.fpsCamera.addCameraShake(0.035);
          }
        }
      }

      if (classification.gesture !== 'OPEN_PALM' && this.abilitySystem.isShieldActive) {
        this.abilitySystem.deactivateShield();
      }

      if (classification.gesture === 'NONE') {
        this.hud.setGestureActive('NONE');
      }
    };

    this.handTracker.onStatusChange = (status, isError) => {
      if (this.statusTextEl) {
        this.statusTextEl.textContent = status;
        this.statusTextEl.style.color = isError ? '#ff3344' : '#00ff66';
      }
    };
  }

  private setupEventHandlers() {
    // Level Manager Wave Callback
    this.levelManager.onWaveChanged = (wave: number, totalWaves: number, levelName: string) => {
      this.hud.updateSectorInfo(this.levelManager.currentLevel, wave, totalWaves, levelName);
    };

    // Level Manager Completed Callback
    this.levelManager.onLevelCompleted = (config: LevelConfig, nextLevelNum: number) => {
      this.enemyManager.clearAllEnemies();
      document.exitPointerLock();
      this.hud.showLevelComplete(config, nextLevelNum, () => {
        this.hud.hideLevelComplete();
        this.campaignMap.show();
      });
    };

    // Enemy Wave Cleared Callback
    this.enemyManager.onWaveCleared = () => {
      if (this.levelManager.currentWave < this.levelManager.totalWaves) {
        this.levelManager.nextWave();
        this.enemyManager.startWave(this.levelManager.getCurrentConfig(), this.levelManager.currentWave);
      } else {
        this.levelManager.completeLevel();
      }
    };

    // Weapon Hit Callback
    this.weaponSystem.onEnemyHit = (hit: HitResult) => {
      if (hit.mesh) {
        this.enemyManager.applyDamage(hit.mesh.name, hit.damage, hit.point);
        this.hud.showHitmarker(hit.isHeadshot);
        this.hud.spawnDamageNumber(hit.damage, hit.isHeadshot);
        this.fpsCamera.addCameraShake(0.012);
      }
    };

    // Enemy Killed Callback
    this.enemyManager.onEnemyKilled = (isHeadshot: boolean) => {
      const pts = isHeadshot ? 250 : 100;
      this.score += pts;
      this.hud.updateScore(this.score);
    };

    // Player Damaged Callback
    this.enemyManager.onPlayerDamaged = (amount: number) => {
      if (!this.isPlaying) return;

      this.playerHP = Math.max(0, this.playerHP - amount);
      this.hud.updateHealth(this.playerHP, this.maxPlayerHP);
      this.fpsCamera.addCameraShake(0.035);

      if (this.playerHP <= 0) {
        this.handleGameOver();
      }
    };
  }

  private async startMissionFlow() {
    this.hud.hideMenu();

    if (this.statusTextEl) {
      this.statusTextEl.textContent = 'REQUESTING WEBCAM ACCESS...';
    }

    // Initialize real MediaPipe webcam hand tracking
    this.handTracker.initialize().then((ready) => {
      if (!ready && this.statusTextEl) {
        this.statusTextEl.textContent = 'CAMERA UNAVAILABLE (MOUSE ACTIVE)';
      }
    });

    // START MISSION -> CINEMATIC INTRO -> LEVEL 1 GAMEPLAY
    this.cinematicManager.startIntroCinematic(() => {
      this.startMission();
    });
  }

  private startMission() {
    this.launchSpecificLevel(1);
  }

  public launchSpecificLevel(levelNum: number) {
    this.isPlaying = true;
    this.playerHP = 300;
    this.score = 0;

    this.fpsCamera.resetCalibration();

    // Load distinct environment for this level (Level 1 = Original, Level 2 = Sci-Fi Complex, Level 3 = Cyberpunk Alley, Level 4 = Core)
    this.environment.loadLevelEnvironment(levelNum);
    
    // Switch weapon based on player Armory selection or level progression default
    const selectedWid = this.levelManager.getSelectedWeapon();
    const weaponLevel = selectedWid === 'LMG' ? 2 : (selectedWid === 'PISTOL' ? 1 : levelNum);
    this.weaponSystem.switchWeaponForLevel(weaponLevel);
    this.hud.updateWeaponTitle(weaponLevel === 2 ? 'FIREFIGHT LMG // HEAVY' : 'KITSUNE TACTICAL .45');

    const config = this.levelManager.startLevel(levelNum);
    this.enemyManager.clearAllEnemies();
    this.enemyManager.startWave(config, 1);

    this.hud.updateHealth(this.playerHP, this.maxPlayerHP);
    this.hud.updateShield(this.abilitySystem.shieldEnergy, this.abilitySystem.maxShieldEnergy);
    this.hud.updateAmmo(this.weaponSystem.currentAmmo, this.weaponSystem.reserveAmmo);
    this.hud.updateScore(this.score);
    this.hud.updateSectorInfo(
      config.levelNumber,
      this.levelManager.currentWave,
      config.totalWaves,
      config.levelName
    );

    this.canvas.requestPointerLock();
  }

  public pauseGame() {
    if (!this.isPlaying || this.isPaused) return;

    this.isPaused = true;
    document.exitPointerLock();

    const config = this.levelManager.getCurrentConfig();
    const sectorInfo = `LEVEL ${config.levelNumber}: ${config.levelName} — WAVE ${this.levelManager.currentWave}/${config.totalWaves}`;

    this.hud.showPause(
      sectorInfo,
      () => {
        this.resumeGame();
      },
      () => {
        this.isPaused = false;
        this.isPlaying = false;
        this.campaignMap.show();
      },
      () => {
        this.isPaused = false;
        this.launchSpecificLevel(this.levelManager.currentLevel);
      },
      () => {
        this.isPaused = false;
        this.isPlaying = false;
        this.enemyManager.clearAllEnemies();
        this.hud.showMenu();
      },
      () => {
        this.openSettings();
      }
    );
  }

  public resumeGame() {
    if (!this.isPlaying || !this.isPaused) return;

    this.isPaused = false;
    this.hud.hidePause();
    this.canvas.requestPointerLock();
  }

  public openSettings() {
    if (this.isPlaying && !this.isPaused) {
      this.isPaused = true;
      document.exitPointerLock();
    }
    this.settingsManager.show();
  }

  public closeSettings() {
    this.settingsManager.hide();
    if (this.isPlaying) {
      this.isPaused = false;
      this.canvas.requestPointerLock();
      this.fpsCamera.resetCalibration();
    }
  }

  private applySettings(settings: GameSettings) {
    // 1. Audio Channels (Music & SFX)
    this.soundFX.setMusicEnabled(settings.musicEnabled);
    this.soundFX.setMusicVolume(settings.musicVolume);
    this.soundFX.setSFXEnabled(settings.sfxEnabled);
    this.soundFX.setSFXVolume(settings.sfxVolume);

    // 2. Camera Hand Sensitivity
    const sensMultiplier = settings.cameraSensitivity / 100;
    this.fpsCamera.setSensitivityMultiplier(sensMultiplier);

    // 3. Graphics Quality Scale
    if (settings.graphicsQuality === 'LOW') {
      this.engine.setHardwareScalingLevel(1.5);
    } else if (settings.graphicsQuality === 'MEDIUM') {
      this.engine.setHardwareScalingLevel(1.2);
    } else {
      this.engine.setHardwareScalingLevel(1.0);
    }
  }

  private handleGameOver() {
    this.isPlaying = false;
    this.isPaused = false;
    this.enemyManager.clearAllEnemies();
    document.exitPointerLock();
    this.hud.showGameOver(this.score, () => {
      this.startMission();
    });
  }

  private setupRenderLoop() {
    this.engine.runRenderLoop(() => {
      const deltaTime = this.engine.getDeltaTime() / 1000;

      if (this.isPlaying && !this.isPaused) {
        this.fpsCamera.update(deltaTime);
        this.weaponSystem.update(deltaTime);
        this.enemyManager.update(deltaTime, this.fpsCamera.camera.position);
        this.abilitySystem.update(deltaTime);

        this.hud.updateShield(this.abilitySystem.shieldEnergy, this.abilitySystem.maxShieldEnergy);
        this.hud.updateAmmo(
          this.weaponSystem.currentAmmo,
          this.weaponSystem.reserveAmmo,
          this.weaponSystem.getIsReloading()
        );
      }

      this.scene.render();
    });
  }

  private setupNameScreen() {
    // Load existing player name if any
    const savedName = localStorage.getItem('neon_guardian_player_name') || '';
    this.playerName = savedName;
    this.hud.setPlayerNameInput(savedName);

    // Bind events
    this.hud.bindNameContinueClick(() => this.handleNameSubmit());
    this.hud.bindNameInputKeyPress(() => this.handleNameSubmit());

    // Show name screen on start
    this.hud.showNameScreen();
  }

  private handleNameSubmit() {
    const name = this.hud.getPlayerNameInput().trim();

    if (!name) {
      this.hud.showNameError();
      return;
    }

    if (name.length > 20) {
      return;
    }

    this.hud.hideNameError();
    this.playerName = name;

    // 1. Always persist locally (works even if server is offline)
    localStorage.setItem('neon_guardian_player_name', name);

    // 2. Fire-and-forget POST to backend — saves name into players.db
    fetch('http://localhost:3001/api/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    })
      .then(r => r.json())
      .then(data => console.log(`[NEON GUARDIAN] Player saved to DB → id=${data.id}, name="${data.name}"`))
      .catch(() => console.warn('[NEON GUARDIAN] Backend offline — name saved to localStorage only.'));

    // 3. Fire-and-forget POST to AWS Lambda → DynamoDB NeonGuardianPlayers
    fetch('https://27fy4timr4fmo3c2cgwxivka6a0hglxt.lambda-url.eu-north-1.on.aws/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName: name })
    })
      .then(r => r.json())
      .then(data => console.log(`[AWS] Player saved to DynamoDB →`, data))
      .catch(() => console.warn('[AWS] Lambda unreachable — game continues normally.'));

    // 3. Transition to the main menu start screen
    this.hud.hideNameScreen();
    this.hud.showMenu();
  }
}

// Start game on DOM content loaded
window.addEventListener('DOMContentLoaded', () => {
  new NeonGuardianGame();
});
