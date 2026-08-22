import { LevelManager, LevelConfig } from '../level/LevelManager';

export class CampaignMap {
  private container!: HTMLElement;
  private levelManager: LevelManager;
  private onSelectLevel: (levelNum: number) => void;
  private onCloseMap: () => void;
  private onOpenSettings?: () => void;
  private toastTimer: any = null;

  constructor(
    levelManager: LevelManager,
    onSelectLevel: (levelNum: number) => void,
    onCloseMap: () => void,
    onOpenSettings?: () => void
  ) {
    this.levelManager = levelManager;
    this.onSelectLevel = onSelectLevel;
    this.onCloseMap = onCloseMap;
    this.onOpenSettings = onOpenSettings;
    this.createMapDOM();
  }

  private createMapDOM() {
    let el = document.getElementById('campaign-map-overlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'campaign-map-overlay';
      el.className = 'campaign-map-overlay hidden';
      document.body.appendChild(el);
    }
    this.container = el;
  }

  public show() {
    this.render();
    this.container.classList.remove('hidden');

    // Smooth scroll to the highest unlocked level node
    const highest = this.levelManager.getProgress().highestUnlockedLevel || 1;
    setTimeout(() => {
      const activeNode = document.getElementById(`map-node-${highest}`);
      if (activeNode) {
        activeNode.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'center' });
      }
    }, 150);
  }

  public hide() {
    this.container.classList.add('hidden');
  }

  public render() {
    const progress = this.levelManager.getProgress();
    const highest = progress.highestUnlockedLevel || 1;
    const totalLevels = 69;

    // Generate futuristic winding S-curve coordinates for all 69 levels
    const nodes: { level: number; x: number; y: number; state: 'COMPLETED' | 'UNLOCKED' | 'LOCKED' }[] = [];
    const stepX = 140;
    const baseY = 240;
    const amplitude = 110;

    for (let i = 1; i <= totalLevels; i++) {
      const x = 100 + (i - 1) * stepX;
      // Smooth sinusoidal sine-wave path across the cosmic galaxy
      const y = baseY + Math.sin((i - 1) * 0.7) * amplitude;

      let state: 'COMPLETED' | 'UNLOCKED' | 'LOCKED' = 'LOCKED';
      if (i < highest) {
        state = 'COMPLETED';
      } else if (i === highest) {
        state = 'UNLOCKED';
      } else {
        state = 'LOCKED';
      }

      nodes.push({ level: i, x, y, state });
    }

    const svgWidth = 100 + (totalLevels - 1) * stepX + 220;
    const svgHeight = 500;

    // Build SVG Path string
    let pathD = `M ${nodes[0].x} ${nodes[0].y}`;
    for (let i = 1; i < nodes.length; i++) {
      const prev = nodes[i - 1];
      const curr = nodes[i];
      const cp1X = prev.x + stepX * 0.5;
      const cp1Y = prev.y;
      const cp2X = curr.x - stepX * 0.5;
      const cp2Y = curr.y;
      pathD += ` C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${curr.x} ${curr.y}`;
    }

    // Node elements
    let nodesHTML = '';
    for (const node of nodes) {
      const isPlayable = node.level <= 4;
      const stateClass = `node-${node.state.toLowerCase()}`;
      const config = this.levelManager.getLevelConfig(node.level);

      let badgeHTML = '';
      if (node.state === 'COMPLETED') {
        badgeHTML = `
          <div class="node-stars">
            <span class="star filled">★</span>
            <span class="star filled">★</span>
            <span class="star filled">★</span>
          </div>
          <div class="node-badge-inner">
            <span class="node-num">${node.level}</span>
            <span class="node-status-icon">✔</span>
          </div>
        `;
      } else if (node.state === 'UNLOCKED') {
        badgeHTML = `
          <div class="node-stars">
            <span class="star active">★</span>
            <span class="star active">★</span>
            <span class="star">★</span>
          </div>
          <div class="node-badge-inner pulse-unlocked">
            <span class="node-num">${node.level}</span>
            <span class="node-status-text">PLAY</span>
          </div>
        `;
      } else {
        badgeHTML = `
          <div class="node-stars">
            <span class="star">★</span>
            <span class="star">★</span>
            <span class="star">★</span>
          </div>
          <div class="node-badge-inner node-locked-inner">
            <span class="node-num">${node.level}</span>
            <span class="node-lock-icon">🔒</span>
          </div>
        `;
      }

      nodesHTML += `
        <div id="map-node-${node.level}"
             class="map-level-node ${stateClass} ${isPlayable ? 'playable' : 'future-tier'}"
             style="left: ${node.x}px; top: ${node.y}px;"
             data-level="${node.level}"
             data-state="${node.state}"
             title="${config.levelName}">
          <!-- Holographic Pedestal Base -->
          <div class="pedestal-platform">
            <div class="pedestal-ring"></div>
            <div class="pedestal-glow"></div>
          </div>
          <!-- Level Badge Floating Above -->
          <div class="node-badge-container">
            ${badgeHTML}
          </div>
          <div class="node-sector-tag">${config.levelName}</div>
        </div>
      `;
    }

    this.container.innerHTML = `
      <div class="campaign-header">
        <div class="header-left">
          <h1 class="campaign-title">NEON GUARDIAN // SECTOR CAMPAIGN</h1>
          <p class="campaign-subtitle">TERRITORY PROGRESSION MAP — 69 TOTAL SECTORS</p>
        </div>
        <div class="header-right">
          <div class="progress-pill">
            <span class="pill-label">SECTOR CLEARANCE:</span>
            <span class="pill-value">${Math.min(69, highest - 1)} / 69</span>
          </div>
          <button id="btn-map-armory" class="map-btn armory-btn">🔫 GUNS</button>
          <button id="btn-map-settings" class="map-btn settings-btn" style="border-color: rgba(0, 229, 255, 0.5); color: #00e5ff;">⚙ SETTINGS</button>
          <button id="btn-close-map" class="map-btn">RETURN TO COMBAT</button>
        </div>
      </div>

      <!-- Scrollable Galaxy Map Canvas -->
      <div class="campaign-scroll-viewport" id="campaign-scroll-viewport">
        <div class="galaxy-space-track" style="width: ${svgWidth}px; height: ${svgHeight}px;">
          <!-- SVG Glowing Curved Energy Path -->
          <svg class="campaign-svg-canvas" width="${svgWidth}" height="${svgHeight}">
            <defs>
              <linearGradient id="neonPathGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#00ff66" />
                <stop offset="6%" stop-color="#00e5ff" />
                <stop offset="12%" stop-color="#ff00cc" />
                <stop offset="100%" stop-color="#334466" />
              </linearGradient>
              <filter id="neonGlowFilter" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
            <path d="${pathD}" class="path-glow-back" filter="url(#neonGlowFilter)" />
            <path d="${pathD}" class="path-line-front" stroke="url(#neonPathGrad)" />
          </svg>

          <!-- Floating Cosmic Planets in the Background -->
          <div class="cosmic-planet planet-1" style="left: 200px; top: 40px;"></div>
          <div class="cosmic-planet planet-2" style="left: 680px; top: 20px;"></div>
          <div class="cosmic-planet planet-3" style="left: 1250px; top: 50px;"></div>
          <div class="cosmic-planet planet-4" style="left: 2100px; top: 30px;"></div>
          <div class="cosmic-planet planet-5" style="left: 3600px; top: 40px;"></div>

          <!-- Interactive Level Nodes -->
          ${nodesHTML}
        </div>
      </div>

      <!-- Armory Modal Overlay -->
      <div id="armory-modal" class="armory-modal hidden">
        <div class="armory-card">
          <div class="armory-header">
            <div>
              <h2 class="armory-title">🔫 TACTICAL ARMORY // ARSENAL</h2>
              <p class="armory-subtitle">VIEW, SELECT & EQUIP WEAPONS ACROSS ALL CAMPAIGN SECTORS</p>
            </div>
            <button id="btn-close-armory" class="map-btn">✕ BACK TO MAP</button>
          </div>
          <div class="armory-grid" id="armory-weapons-grid"></div>
        </div>
      </div>

      <!-- Floating Toast / Notification -->
      <div id="map-toast" class="map-toast hidden"></div>
    `;

    this.bindEvents();
  }

  private bindEvents() {
    const closeBtn = document.getElementById('btn-close-map');
    if (closeBtn) {
      closeBtn.onclick = () => {
        this.hide();
        this.onCloseMap();
      };
    }

    const armoryBtn = document.getElementById('btn-map-armory');
    if (armoryBtn) {
      armoryBtn.onclick = () => {
        this.showArmory();
      };
    }

    const settingsBtn = document.getElementById('btn-map-settings');
    if (settingsBtn) {
      settingsBtn.onclick = () => {
        if (this.onOpenSettings) {
          this.onOpenSettings();
        }
      };
    }

    const closeArmoryBtn = document.getElementById('btn-close-armory');
    if (closeArmoryBtn) {
      closeArmoryBtn.onclick = () => {
        this.hideArmory();
      };
    }

    const nodeEls = this.container.querySelectorAll('.map-level-node');
    nodeEls.forEach((el) => {
      el.addEventListener('click', () => {
        const level = parseInt(el.getAttribute('data-level') || '1', 10);
        const state = el.getAttribute('data-state');

        if (level > 4) {
          this.showToast(`🔒 SECTOR ${level} LOCKED // FUTURE EXPANSION TIER`);
          return;
        }

        if (state === 'LOCKED') {
          this.showToast(`🔒 SECTOR ${level} LOCKED // CLEAR PREVIOUS SECTORS FIRST`);
          return;
        }

        // Selected playable level (1 to 4)
        this.hide();
        this.onSelectLevel(level);
      });
    });
  }

  private showArmory() {
    const modal = document.getElementById('armory-modal');
    const grid = document.getElementById('armory-weapons-grid');
    if (!modal || !grid) return;

    const highest = this.levelManager.getProgress().highestUnlockedLevel || 1;
    const selectedWeapon = this.levelManager.getSelectedWeapon();

    const weapons = [
      {
        id: 'PISTOL',
        name: 'KITSUNE TACTICAL .45',
        type: 'CYBER SIDEARM',
        modelFile: 'Gun.glb',
        image: '/assets/weapons/pistol_card.jpg',
        unlockLevel: 1,
        fireRate: '200ms (Semi-Auto)',
        damage: '25 DMG (Headshot 250)',
        ammo: 'Unlimited (∞)',
        desc: 'Precision laser-guided tactical energy sidearm with titanium slide, cyan charge telemetry, and illuminated reflex optic.'
      },
      {
        id: 'LMG',
        name: 'FIREFIGHT LMG // HEAVY',
        type: 'HEAVY SQUAD MACHINE GUN',
        modelFile: 'weaponshumansfirefightlmg.glb',
        image: '/assets/weapons/lmg_card.jpg',
        unlockLevel: 2,
        fireRate: '130ms (High RPM)',
        damage: '35 DMG (Headshot 350)',
        ammo: 'Unlimited (∞)',
        desc: 'High-caliber heavy machine gun engineered with high-capacity drum magazine and red hazard stock for sustained suppressive fire.'
      }
    ];

    grid.innerHTML = weapons.map((w) => {
      const isUnlocked = highest >= w.unlockLevel;
      const isEquipped = selectedWeapon === w.id;

      return `
        <div class="armory-weapon-card ${isEquipped ? 'equipped' : ''} ${!isUnlocked ? 'locked' : ''}">
          <div class="armory-card-header">
            <div class="weapon-badge-type">${w.type}</div>
            <div class="weapon-badge-status">${isEquipped ? '✔ EQUIPPED' : (isUnlocked ? '⚡ UNLOCKED' : `🔒 SECTOR ${w.unlockLevel}`)}</div>
          </div>
          
          <div class="weapon-photo-container">
            <img src="${w.image}" alt="${w.name}" class="weapon-photo-img" />
            <div class="weapon-photo-glow"></div>
          </div>

          <h3 class="weapon-card-title">${w.name}</h3>
          <p class="weapon-card-desc">${w.desc}</p>
          
          <div class="weapon-stats-box">
            <div class="wstat-item"><span class="wstat-label">FIRE RATE:</span> <span class="wstat-val">${w.fireRate}</span></div>
            <div class="wstat-item"><span class="wstat-label">DAMAGE:</span> <span class="wstat-val">${w.damage}</span></div>
            <div class="wstat-item"><span class="wstat-label">AMMO:</span> <span class="wstat-val">${w.ammo}</span></div>
            <div class="wstat-item"><span class="wstat-label">ASSET:</span> <span class="wstat-val" style="color: #7a9bb5;">${w.modelFile}</span></div>
          </div>

          <div class="armory-card-footer">
            ${
              isEquipped
                ? `<button class="equip-btn equipped-btn" disabled>✔ ACTIVE IN COMBAT</button>`
                : (isUnlocked
                    ? `<button class="equip-btn" data-wid="${w.id}">⚡ EQUIP WEAPON</button>`
                    : `<button class="equip-btn locked-btn" disabled>🔒 LOCKED // CLEAR SECTOR 0${w.unlockLevel}</button>`
                  )
            }
          </div>
        </div>
      `;
    }).join('');

    // Bind equip buttons
    const equipBtns = grid.querySelectorAll('.equip-btn[data-wid]');
    equipBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const wid = btn.getAttribute('data-wid');
        if (wid) {
          this.levelManager.setSelectedWeapon(wid);
          this.showToast(`⚡ WEAPON EQUIPPED: ${wid}`);
          this.showArmory(); // Refresh UI
        }
      });
    });

    modal.classList.remove('hidden');
  }

  private hideArmory() {
    const modal = document.getElementById('armory-modal');
    if (modal) {
      modal.classList.add('hidden');
    }
  }

  private showToast(message: string) {
    const toast = document.getElementById('map-toast');
    if (!toast) return;

    toast.textContent = message;
    toast.classList.remove('hidden');
    toast.classList.add('toast-visible');

    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.classList.remove('toast-visible');
      toast.classList.add('hidden');
    }, 2200);
  }
}
