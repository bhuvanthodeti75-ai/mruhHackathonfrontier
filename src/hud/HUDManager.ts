import { LevelConfig } from '../level/LevelManager';

export class HUDManager {
  // Elements
  private hpText!: HTMLElement;
  private hpBarFill!: HTMLElement;
  private shieldText!: HTMLElement;
  private shieldBarFill!: HTMLElement;
  private ammoCurrent!: HTMLElement;
  private ammoReserve!: HTMLElement;
  private hitmarker!: HTMLElement;

  // Gesture indicators
  private iconFist!: HTMLElement;
  private iconPalm!: HTMLElement;
  private iconFireball!: HTMLElement;
  private iconShield!: HTMLElement;

  // Damage container
  private damageContainer!: HTMLElement;

  // Score & Sector
  private scoreText!: HTMLElement;
  private waveText!: HTMLElement;

  // Modals & Pause
  private menuOverlay!: HTMLElement;
  private gameOverOverlay!: HTMLElement;
  private levelCompleteOverlay!: HTMLElement;
  private levelCompleteTitle!: HTMLElement;
  private levelCompleteSubtitle!: HTMLElement;
  private rewardTerritoryText!: HTMLElement;
  private rewardWeaponText!: HTMLElement;
  private btnNextLevel!: HTMLElement;

  private pauseOverlay!: HTMLElement;
  private pauseSectorInfo!: HTMLElement;
  private btnPauseHud!: HTMLElement;
  private btnSettingsHud!: HTMLElement;
  private btnResumeGame!: HTMLElement;
  private btnPauseSettings!: HTMLElement;
  private btnPauseMap!: HTMLElement;
  private btnPauseRestart!: HTMLElement;
  private btnPauseMainMenu!: HTMLElement;

  // Player Name Screen Elements
  private nameOverlay!: HTMLElement;
  private inputPlayerName!: HTMLInputElement;
  private nameErrorMsg!: HTMLElement;
  private btnNameContinue!: HTMLElement;

  constructor() {
    this.bindElements();
  }

  private bindElements() {
    this.hpText = document.getElementById('hud-hp-text')!;
    this.hpBarFill = document.getElementById('hud-hp-fill')!;
    this.shieldText = document.getElementById('hud-shield-text')!;
    this.shieldBarFill = document.getElementById('hud-shield-fill')!;
    this.ammoCurrent = document.getElementById('hud-ammo-cur')!;
    this.ammoReserve = document.getElementById('hud-ammo-res')!;
    this.hitmarker = document.getElementById('hud-hitmarker')!;

    this.iconFist = document.getElementById('gesture-fist')!;
    this.iconPalm = document.getElementById('gesture-palm')!;
    this.iconFireball = document.getElementById('gesture-fireball')!;
    this.iconShield = document.getElementById('gesture-shield')!;

    this.damageContainer = document.getElementById('damage-numbers-container')!;
    this.scoreText = document.getElementById('hud-score-val')!;
    this.waveText = document.getElementById('hud-wave-val')!;

    this.menuOverlay = document.getElementById('menu-overlay')!;
    this.gameOverOverlay = document.getElementById('gameover-overlay')!;
    this.levelCompleteOverlay = document.getElementById('levelcomplete-overlay')!;
    this.levelCompleteTitle = document.getElementById('level-complete-title')!;
    this.levelCompleteSubtitle = document.getElementById('level-complete-subtitle')!;
    this.rewardTerritoryText = document.getElementById('reward-territory-text')!;
    this.rewardWeaponText = document.getElementById('reward-weapon-text')!;
    this.btnNextLevel = document.getElementById('btn-next-level')!;

    this.pauseOverlay = document.getElementById('pause-overlay')!;
    this.pauseSectorInfo = document.getElementById('pause-sector-info')!;
    this.btnPauseHud = document.getElementById('btn-pause-hud')!;
    this.btnSettingsHud = document.getElementById('btn-settings-hud')!;
    this.btnResumeGame = document.getElementById('btn-resume-game')!;
    this.btnPauseSettings = document.getElementById('btn-pause-settings')!;
    this.btnPauseMap = document.getElementById('btn-pause-map')!;
    this.btnPauseRestart = document.getElementById('btn-pause-restart')!;
    this.btnPauseMainMenu = document.getElementById('btn-pause-mainmenu')!;

    this.nameOverlay = document.getElementById('name-overlay')!;
    this.inputPlayerName = document.getElementById('input-player-name') as HTMLInputElement;
    this.nameErrorMsg = document.getElementById('name-error-msg')!;
    this.btnNameContinue = document.getElementById('btn-name-continue')!;
  }

  public updateWeaponTitle(title: string) {
    const el = document.querySelector('.weapon-title');
    if (el) {
      el.textContent = title;
    }
  }

  public updateHealth(current: number, max: number = 100) {
    const pct = Math.max(0, Math.min(100, (current / max) * 100));
    if (this.hpText) this.hpText.textContent = `${Math.ceil(current)} / ${max}`;
    if (this.hpBarFill) this.hpBarFill.style.width = `${pct}%`;
  }

  public updateShield(current: number, max: number = 100) {
    const pct = Math.max(0, Math.min(100, (current / max) * 100));
    if (this.shieldText) this.shieldText.textContent = `${Math.ceil(pct)}%`;
    if (this.shieldBarFill) this.shieldBarFill.style.width = `${pct}%`;
  }

  public updateAmmo(current: number, reserve: number, isReloading: boolean = false) {
    if (this.ammoCurrent) {
      if (current === Infinity) {
        this.ammoCurrent.textContent = '∞';
        this.ammoCurrent.classList.remove('ammo-low');
      } else {
        this.ammoCurrent.textContent = isReloading ? 'RELOAD' : (current < 10 ? `0${current}` : `${current}`);
        if (current <= 5) {
          this.ammoCurrent.classList.add('ammo-low');
        } else {
          this.ammoCurrent.classList.remove('ammo-low');
        }
      }
    }
    if (this.ammoReserve) {
      this.ammoReserve.textContent = reserve === Infinity ? '∞' : `${reserve}`;
    }
  }

  public updateScore(score: number) {
    if (this.scoreText) this.scoreText.textContent = `${score}`;
  }

  public updateSectorInfo(level: number, wave: number, totalWaves: number, levelName: string) {
    if (this.waveText) {
      this.waveText.textContent = `LVL ${level} [${wave}/${totalWaves}]`;
      this.waveText.title = levelName;
    }
  }

  public setGestureActive(gesture: 'FIST' | 'OPEN_PALM' | 'FIREBALL' | 'SHIELD' | 'NONE') {
    this.iconFist?.classList.toggle('gesture-active', gesture === 'FIST');
    this.iconPalm?.classList.toggle('gesture-active', gesture === 'OPEN_PALM');
    this.iconFireball?.classList.toggle('gesture-active', gesture === 'FIREBALL');
    this.iconShield?.classList.toggle('gesture-active', gesture === 'SHIELD');
  }

  public showHitmarker(isHeadshot: boolean = false) {
    if (!this.hitmarker) return;
    this.hitmarker.classList.remove('hitmarker-active', 'hitmarker-headshot');
    void this.hitmarker.offsetWidth; // Reflow
    this.hitmarker.classList.add('hitmarker-active');
    if (isHeadshot) {
      this.hitmarker.classList.add('hitmarker-headshot');
    }
    setTimeout(() => {
      this.hitmarker.classList.remove('hitmarker-active');
    }, 110);
  }

  public spawnDamageNumber(damage: number, isHeadshot: boolean = false) {
    if (!this.damageContainer) return;

    const el = document.createElement('div');
    el.className = `damage-popup ${isHeadshot ? 'dmg-headshot' : 'dmg-normal'}`;
    el.textContent = isHeadshot ? `${damage * 10} CRITICAL HEADSHOT` : `${damage}`;

    const offsetX = (Math.random() - 0.5) * 80;
    const offsetY = (Math.random() - 0.5) * 50;
    el.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`;

    this.damageContainer.appendChild(el);

    setTimeout(() => {
      el.remove();
    }, 750);
  }

  public showLevelComplete(config: LevelConfig, nextLevelNum: number, onNextLevel: () => void) {
    if (this.levelCompleteOverlay) {
      if (this.levelCompleteTitle) {
        this.levelCompleteTitle.textContent = `LEVEL ${config.levelNumber} COMPLETE`;
      }
      if (this.levelCompleteSubtitle) {
        this.levelCompleteSubtitle.textContent = `SECTOR SECURED: ${config.levelName}`;
      }
      if (this.rewardTerritoryText) {
        this.rewardTerritoryText.textContent = `✔ TERRITORY SECURED: ${config.territoryUnlockName}`;
      }
      if (this.rewardWeaponText) {
        this.rewardWeaponText.textContent = config.weaponUnlockName
          ? `⚡ WEAPON UNLOCKED: ${config.weaponUnlockName}`
          : `⚡ ALL SECTOR ASSETS VERIFIED`;
      }

      if (this.btnNextLevel) {
        this.btnNextLevel.textContent = nextLevelNum <= 4 ? `ENTER LEVEL ${nextLevelNum}` : 'SECTOR CAMPAIGN CLEARED';
        this.btnNextLevel.onclick = () => {
          this.hideLevelComplete();
          onNextLevel();
        };
      }

      this.levelCompleteOverlay.classList.remove('hidden');
    }
  }

  public hideLevelComplete() {
    this.levelCompleteOverlay?.classList.add('hidden');
  }

  public bindPauseButton(onPauseClick: () => void) {
    if (this.btnPauseHud) {
      this.btnPauseHud.onclick = (e) => {
        e.stopPropagation();
        onPauseClick();
      };
    }
  }

  public bindSettingsButton(onSettingsClick: () => void) {
    if (this.btnSettingsHud) {
      this.btnSettingsHud.onclick = (e) => {
        e.stopPropagation();
        onSettingsClick();
      };
    }
  }

  public showPause(
    sectorInfo: string,
    onResume: () => void,
    onOpenMap: () => void,
    onRestart: () => void,
    onMainMenu: () => void,
    onSettings?: () => void
  ) {
    if (this.pauseOverlay) {
      if (this.pauseSectorInfo) {
        this.pauseSectorInfo.textContent = sectorInfo;
      }

      if (this.btnResumeGame) {
        this.btnResumeGame.onclick = () => {
          this.hidePause();
          onResume();
        };
      }

      if (this.btnPauseSettings && onSettings) {
        this.btnPauseSettings.onclick = () => {
          this.hidePause();
          onSettings();
        };
      }

      if (this.btnPauseMap) {
        this.btnPauseMap.onclick = () => {
          this.hidePause();
          onOpenMap();
        };
      }

      if (this.btnPauseRestart) {
        this.btnPauseRestart.onclick = () => {
          this.hidePause();
          onRestart();
        };
      }

      if (this.btnPauseMainMenu) {
        this.btnPauseMainMenu.onclick = () => {
          this.hidePause();
          onMainMenu();
        };
      }

      this.pauseOverlay.classList.remove('hidden');
    }
  }

  public hidePause() {
    this.pauseOverlay?.classList.add('hidden');
  }

  public showMenu() {
    this.menuOverlay?.classList.remove('hidden');
    this.gameOverOverlay?.classList.add('hidden');
    this.levelCompleteOverlay?.classList.add('hidden');
    this.pauseOverlay?.classList.add('hidden');
  }

  public hideMenu() {
    this.menuOverlay?.classList.add('hidden');
  }

  public showGameOver(score: number, onRetry: () => void) {
    if (this.gameOverOverlay) {
      this.gameOverOverlay.classList.remove('hidden');
      this.levelCompleteOverlay?.classList.add('hidden');
      this.pauseOverlay?.classList.add('hidden');
      const finalScoreEl = document.getElementById('final-score-val');
      if (finalScoreEl) finalScoreEl.textContent = `${score}`;

      const retryBtn = document.getElementById('btn-retry');
      if (retryBtn) {
        retryBtn.onclick = () => {
          this.gameOverOverlay.classList.add('hidden');
          onRetry();
        };
      }
    }
  }

  public showNameScreen() {
    this.nameOverlay?.classList.remove('hidden');
    if (this.inputPlayerName) {
      this.inputPlayerName.focus();
    }
  }

  public hideNameScreen() {
    this.nameOverlay?.classList.add('hidden');
  }

  public getPlayerNameInput(): string {
    return this.inputPlayerName?.value || '';
  }

  public setPlayerNameInput(name: string) {
    if (this.inputPlayerName) {
      this.inputPlayerName.value = name;
    }
  }

  public showNameError() {
    this.nameErrorMsg?.classList.remove('hidden');
  }

  public hideNameError() {
    this.nameErrorMsg?.classList.add('hidden');
  }

  public bindNameContinueClick(onContinue: () => void) {
    if (this.btnNameContinue) {
      this.btnNameContinue.onclick = () => {
        onContinue();
      };
    }
  }

  public bindNameInputKeyPress(onEnter: () => void) {
    if (this.inputPlayerName) {
      this.inputPlayerName.onkeydown = (e) => {
        if (e.key === 'Enter') {
          onEnter();
        }
      };
    }
  }
}

