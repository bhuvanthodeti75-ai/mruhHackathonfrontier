export interface GameSettings {
  musicEnabled: boolean;
  musicVolume: number;      // 0 to 100
  sfxEnabled: boolean;
  sfxVolume: number;        // 0 to 100
  graphicsQuality: 'LOW' | 'MEDIUM' | 'HIGH';
  cameraSensitivity: number;// 50 to 250 (100 = 1.0x)
}

export const DEFAULT_SETTINGS: GameSettings = {
  musicEnabled: true,
  musicVolume: 70,
  sfxEnabled: true,
  sfxVolume: 80,
  graphicsQuality: 'HIGH',
  cameraSensitivity: 100
};

const STORAGE_KEY = 'neon_guardian_game_settings';

export class SettingsManager {
  private settings: GameSettings;

  // UI Element references
  private overlayEl: HTMLElement | null = null;
  private musicToggleEl: HTMLInputElement | null = null;
  private musicStateTextEl: HTMLElement | null = null;
  private musicVolSliderEl: HTMLInputElement | null = null;
  private musicVolTextEl: HTMLElement | null = null;

  private sfxToggleEl: HTMLInputElement | null = null;
  private sfxStateTextEl: HTMLElement | null = null;
  private sfxVolSliderEl: HTMLInputElement | null = null;
  private sfxVolTextEl: HTMLElement | null = null;

  private graphicsButtons: HTMLButtonElement[] = [];
  private camSensSliderEl: HTMLInputElement | null = null;
  private camSensTextEl: HTMLElement | null = null;

  private btnCloseX: HTMLElement | null = null;
  private btnResume: HTMLElement | null = null;
  private btnReset: HTMLElement | null = null;

  // Callbacks
  public onSettingsChanged?: (settings: GameSettings) => void;
  public onOpenSettings?: () => void;
  public onCloseSettings?: () => void;

  constructor() {
    this.settings = this.loadSettings();
    this.bindDOM();
    this.updateUI();
  }

  private loadSettings(): GameSettings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
          musicVolume: typeof parsed.musicVolume === 'number' ? Math.max(0, Math.min(100, parsed.musicVolume)) : DEFAULT_SETTINGS.musicVolume,
          sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
          sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(100, parsed.sfxVolume)) : DEFAULT_SETTINGS.sfxVolume,
          graphicsQuality: ['LOW', 'MEDIUM', 'HIGH'].includes(parsed.graphicsQuality) ? parsed.graphicsQuality : DEFAULT_SETTINGS.graphicsQuality,
          cameraSensitivity: typeof parsed.cameraSensitivity === 'number' ? Math.max(50, Math.min(250, parsed.cameraSensitivity)) : DEFAULT_SETTINGS.cameraSensitivity
        };
      }
    } catch (e) {
      console.warn('Failed to load settings from localStorage, using defaults:', e);
    }
    return { ...DEFAULT_SETTINGS };
  }

  public saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Failed to save settings to localStorage:', e);
    }
  }

  public getSettings(): GameSettings {
    return { ...this.settings };
  }

  private bindDOM() {
    this.overlayEl = document.getElementById('settings-overlay');
    this.musicToggleEl = document.getElementById('setting-music-toggle') as HTMLInputElement;
    this.musicStateTextEl = document.getElementById('setting-music-state');
    this.musicVolSliderEl = document.getElementById('setting-music-vol') as HTMLInputElement;
    this.musicVolTextEl = document.getElementById('setting-music-vol-val');

    this.sfxToggleEl = document.getElementById('setting-sfx-toggle') as HTMLInputElement;
    this.sfxStateTextEl = document.getElementById('setting-sfx-state');
    this.sfxVolSliderEl = document.getElementById('setting-sfx-vol') as HTMLInputElement;
    this.sfxVolTextEl = document.getElementById('setting-sfx-val');

    const qualityGroup = document.getElementById('setting-graphics-group');
    if (qualityGroup) {
      this.graphicsButtons = Array.from(qualityGroup.querySelectorAll('.seg-btn'));
    }

    this.camSensSliderEl = document.getElementById('setting-cam-sens') as HTMLInputElement;
    this.camSensTextEl = document.getElementById('setting-cam-sens-val');

    this.btnCloseX = document.getElementById('btn-settings-close-x');
    this.btnResume = document.getElementById('btn-settings-resume');
    this.btnReset = document.getElementById('btn-settings-reset');

    this.setupListeners();
  }

  private setupListeners() {
    // Music Toggle
    this.musicToggleEl?.addEventListener('change', () => {
      this.settings.musicEnabled = this.musicToggleEl?.checked ?? true;
      if (this.musicStateTextEl) {
        this.musicStateTextEl.textContent = this.settings.musicEnabled ? 'ON' : 'OFF';
        this.musicStateTextEl.className = `toggle-text ${this.settings.musicEnabled ? 'state-on' : 'state-off'}`;
      }
      this.saveSettings();
      this.notifyChanges();
    });

    // Music Volume
    this.musicVolSliderEl?.addEventListener('input', () => {
      const val = parseInt(this.musicVolSliderEl?.value || '70', 10);
      this.settings.musicVolume = val;
      if (this.musicVolTextEl) {
        this.musicVolTextEl.textContent = `${val}%`;
      }
      this.saveSettings();
      this.notifyChanges();
    });

    // SFX Toggle
    this.sfxToggleEl?.addEventListener('change', () => {
      this.settings.sfxEnabled = this.sfxToggleEl?.checked ?? true;
      if (this.sfxStateTextEl) {
        this.sfxStateTextEl.textContent = this.settings.sfxEnabled ? 'ON' : 'OFF';
        this.sfxStateTextEl.className = `toggle-text ${this.settings.sfxEnabled ? 'state-on' : 'state-off'}`;
      }
      this.saveSettings();
      this.notifyChanges();
    });

    // SFX Volume
    this.sfxVolSliderEl?.addEventListener('input', () => {
      const val = parseInt(this.sfxVolSliderEl?.value || '80', 10);
      this.settings.sfxVolume = val;
      if (this.sfxVolTextEl) {
        this.sfxVolTextEl.textContent = `${val}%`;
      }
      this.saveSettings();
      this.notifyChanges();
    });

    // Graphics Quality
    this.graphicsButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const quality = (btn.getAttribute('data-quality') || 'HIGH') as 'LOW' | 'MEDIUM' | 'HIGH';
        this.settings.graphicsQuality = quality;
        this.updateGraphicsButtons();
        this.saveSettings();
        this.notifyChanges();
      });
    });

    // Camera Hand Sensitivity
    this.camSensSliderEl?.addEventListener('input', () => {
      const val = parseInt(this.camSensSliderEl?.value || '100', 10);
      this.settings.cameraSensitivity = val;
      if (this.camSensTextEl) {
        const multiplier = (val / 100).toFixed(1);
        this.camSensTextEl.textContent = `${multiplier}x`;
      }
      this.saveSettings();
      this.notifyChanges();
    });

    // Close buttons & Resume
    this.btnCloseX?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hide();
    });

    this.btnResume?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hide();
    });

    // Reset Defaults
    this.btnReset?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.resetToDefaults();
    });
  }

  private updateGraphicsButtons() {
    this.graphicsButtons.forEach((btn) => {
      const q = btn.getAttribute('data-quality');
      btn.classList.toggle('active', q === this.settings.graphicsQuality);
    });
  }

  public updateUI() {
    if (this.musicToggleEl) {
      this.musicToggleEl.checked = this.settings.musicEnabled;
    }
    if (this.musicStateTextEl) {
      this.musicStateTextEl.textContent = this.settings.musicEnabled ? 'ON' : 'OFF';
      this.musicStateTextEl.className = `toggle-text ${this.settings.musicEnabled ? 'state-on' : 'state-off'}`;
    }
    if (this.musicVolSliderEl) {
      this.musicVolSliderEl.value = this.settings.musicVolume.toString();
    }
    if (this.musicVolTextEl) {
      this.musicVolTextEl.textContent = `${this.settings.musicVolume}%`;
    }

    if (this.sfxToggleEl) {
      this.sfxToggleEl.checked = this.settings.sfxEnabled;
    }
    if (this.sfxStateTextEl) {
      this.sfxStateTextEl.textContent = this.settings.sfxEnabled ? 'ON' : 'OFF';
      this.sfxStateTextEl.className = `toggle-text ${this.settings.sfxEnabled ? 'state-on' : 'state-off'}`;
    }
    if (this.sfxVolSliderEl) {
      this.sfxVolSliderEl.value = this.settings.sfxVolume.toString();
    }
    if (this.sfxVolTextEl) {
      this.sfxVolTextEl.textContent = `${this.settings.sfxVolume}%`;
    }

    this.updateGraphicsButtons();

    if (this.camSensSliderEl) {
      this.camSensSliderEl.value = this.settings.cameraSensitivity.toString();
    }
    if (this.camSensTextEl) {
      const multiplier = (this.settings.cameraSensitivity / 100).toFixed(1);
      this.camSensTextEl.textContent = `${multiplier}x`;
    }
  }

  public resetToDefaults() {
    this.settings = { ...DEFAULT_SETTINGS };
    this.updateUI();
    this.saveSettings();
    this.notifyChanges();
  }

  public notifyChanges() {
    if (this.onSettingsChanged) {
      this.onSettingsChanged(this.getSettings());
    }
  }

  public show() {
    if (this.overlayEl) {
      this.updateUI();
      this.overlayEl.classList.remove('hidden');
      if (this.onOpenSettings) {
        this.onOpenSettings();
      }
    }
  }

  public hide() {
    if (this.overlayEl) {
      this.overlayEl.classList.add('hidden');
      if (this.onCloseSettings) {
        this.onCloseSettings();
      }
    }
  }

  public isVisible(): boolean {
    return this.overlayEl ? !this.overlayEl.classList.contains('hidden') : false;
  }
}
