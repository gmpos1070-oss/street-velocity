// V7 Menu Controller — Clean Zero-Emoji SVG Garage Cards, Instant EN/BN Conversion, All 15 Missions
import { VEHICLES, VEHICLE_ORDER, VEHICLE_COLORS } from '../data/vehicles.js';
import { MISSIONS } from '../data/missions.js';
import { VEHICLE_SVGS, I18N } from './icons.js';

const STAR_SVG = '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" style="vertical-align:-1px"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

export class MenuController {
  constructor(handlers) {
    this.h = handlers;
    this.selectedGarageVeh = 'car';
    this.lang = 'en';

    this.overlays = {
      main: document.getElementById('main-menu'),
      garage: document.getElementById('garage-menu'),
      modes: document.getElementById('modes-menu'),
      howto: document.getElementById('howto-menu'),
      settings: document.getElementById('settings-menu'),
      pause: document.getElementById('pause-menu'),
      bigmap: document.getElementById('bigmap-overlay'),
      result: document.getElementById('result-modal'),
    };

    this._bindButtons();
  }

  applyLanguage(lang) {
    this.lang = lang === 'bn' ? 'bn' : 'en';
    const dict = I18N[this.lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-lang-pick]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.langPick === this.lang);
    });
    const langSel = document.getElementById('setting-lang');
    if (langSel) langSel.value = this.lang;
  }

  hideAll() {
    Object.values(this.overlays).forEach((el) => el && el.classList.remove('active'));
  }

  show(name) {
    this.hideAll();
    if (this.overlays[name]) this.overlays[name].classList.add('active');
  }

  updateMainStats(save) {
    document.getElementById('menu-money').textContent = `৳ ${save.money.toLocaleString()}`;
    document.getElementById('menu-missions').textContent = `${save.completedMissions.length}/${MISSIONS.length}`;
  }

  renderGarage(save) {
    this.selectedGarageVeh = save.selectedVehicle;
    this._refreshGarageUI(save);
  }

  _refreshGarageUI(save) {
    const dict = I18N[this.lang] || I18N.en;
    document.getElementById('garage-money').textContent = `৳ ${save.money.toLocaleString()}`;
    const list = document.getElementById('vehicle-list');
    list.innerHTML = '';

    VEHICLE_ORDER.forEach((id) => {
      const v = VEHICLES[id];
      const owned = save.ownedVehicles.includes(id);
      const card = document.createElement('div');
      card.className = `veh-card ${id === this.selectedGarageVeh ? 'selected' : ''}`;
      const label = this.lang === 'bn' ? v.nameBn : v.name;
      const subText = !owned
        ? `৳ ${v.price.toLocaleString()}`
        : (save.selectedVehicle === id ? (this.lang === 'bn' ? 'নির্বাচিত' : 'ACTIVE') : '');
      card.innerHTML = `
        <div class="veh-card-icon">${VEHICLE_SVGS[id] || VEHICLE_SVGS.car}</div>
        <div class="veh-card-meta">
          <strong>${label}</strong>
          ${subText ? `<small>${subText}</small>` : ''}
        </div>
      `;
      card.addEventListener('click', () => {
        this.selectedGarageVeh = id;
        this.h.onPreviewVehicle(id, save.vehicleColors[id] || v.defaultColor);
        this._refreshGarageUI(save);
      });
      list.appendChild(card);
    });

    const v = VEHICLES[this.selectedGarageVeh];
    const owned = save.ownedVehicles.includes(this.selectedGarageVeh);
    document.getElementById('garage-veh-name').textContent = this.lang === 'bn' ? v.nameBn : v.name;
    document.getElementById('garage-veh-bn').textContent = this.lang === 'bn' ? v.name : v.nameBn;
    document.getElementById('garage-veh-desc').textContent = v.desc;
    const tag = document.getElementById('garage-veh-status');
    tag.textContent = owned ? (this.lang === 'bn' ? 'আনলকড' : 'OWNED') : `৳ ${v.price.toLocaleString()}`;
    tag.classList.toggle('locked', !owned);

    document.getElementById('stat-speed').style.width = `${v.stats.speed}%`;
    document.getElementById('stat-handling').style.width = `${v.stats.handling}%`;
    document.getElementById('stat-durability').style.width = `${v.stats.durability}%`;
    document.getElementById('stat-fuel').style.width = `${v.stats.fuel}%`;

    const swatches = document.getElementById('color-swatches');
    swatches.innerHTML = '';
    const activeColor = save.vehicleColors[this.selectedGarageVeh] || v.defaultColor;
    VEHICLE_COLORS.forEach((c) => {
      const sw = document.createElement('button');
      sw.className = `swatch ${activeColor.toLowerCase() === c.hex.toLowerCase() ? 'active' : ''}`;
      sw.style.background = c.hex;
      sw.title = c.name;
      sw.addEventListener('click', () => {
        this.h.onChangeVehicleColor(this.selectedGarageVeh, c.hex);
        this._refreshGarageUI(save);
      });
      swatches.appendChild(sw);
    });

    const actionBtn = document.getElementById('btn-garage-action');
    actionBtn.textContent = owned ? dict.selectDrive : `BUY FOR ৳ ${v.price.toLocaleString()}`;
    actionBtn.onclick = () => {
      if (owned) {
        this.h.onSelectVehicle(this.selectedGarageVeh);
      } else {
        this.h.onBuyVehicle(this.selectedGarageVeh);
        this._refreshGarageUI(save);
      }
    };
  }

  renderMissions(save) {
    const grid = document.getElementById('mission-grid');
    grid.innerHTML = '';
    MISSIONS.forEach((m, idx) => {
      const done = save.completedMissions.includes(m.id);
      const item = document.createElement('div');
      item.className = `mission-item ${done ? 'done' : ''}`;
      const starsHtml = STAR_SVG.repeat(m.stars || 1);
      const titleLine = this.lang === 'bn' ? m.titleBn : m.title;
      const statusLine = done
        ? (this.lang === 'bn' ? 'সম্পন্ন • আবার খেলুন' : 'COMPLETED • REPLAY')
        : `৳ ${m.reward.toLocaleString()}`;
      item.innerHTML = `
        <div class="mission-item-top">
          <span>#${idx + 1} • ${m.type} • ${starsHtml}</span>
          <span>${statusLine}</span>
        </div>
        <strong>${titleLine}</strong>
        <p>${m.story || m.desc}</p>
      `;
      item.addEventListener('click', () => this.h.onStartMission(m));
      grid.appendChild(item);
    });
  }

  showResult({ badge, isFail, title, desc, stats, primaryLabel, onPrimary, secondaryLabel, onSecondary }) {
    const b = document.getElementById('result-badge');
    b.textContent = badge;
    b.classList.toggle('fail', !!isFail);
    document.getElementById('result-title').textContent = title;
    document.getElementById('result-desc').textContent = desc;

    const statsEl = document.getElementById('result-stats');
    statsEl.innerHTML = stats.map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('');

    const pBtn = document.getElementById('btn-result-primary');
    pBtn.textContent = primaryLabel || 'Continue';
    pBtn.onclick = onPrimary;

    const sBtn = document.getElementById('btn-result-secondary');
    sBtn.textContent = secondaryLabel || 'Free Roam';
    sBtn.onclick = onSecondary;

    this.show('result');
  }

  _bindButtons() {
    document.getElementById('btn-play').addEventListener('click', () => this.h.onStartFreeRoam());
    document.getElementById('btn-modes').addEventListener('click', () => this.h.onOpenModes());
    document.getElementById('btn-garage').addEventListener('click', () => this.h.onOpenGarage());
    document.getElementById('btn-howto').addEventListener('click', () => this.show('howto'));
    document.getElementById('btn-settings').addEventListener('click', () => this.show('settings'));

    document.querySelectorAll('[data-lang-pick]').forEach((btn) => {
      btn.addEventListener('click', () => this.h.onLanguageChange(btn.dataset.langPick));
    });

    document.getElementById('btn-garage-back').addEventListener('click', () => this.h.onBackFromGarage());
    document.getElementById('btn-modes-back').addEventListener('click', () => this.h.onCloseSubmenu());
    document.getElementById('btn-howto-back').addEventListener('click', () => this.h.onCloseSubmenu());
    document.getElementById('btn-settings-back').addEventListener('click', () => this.h.onCloseSubmenu());
    document.getElementById('btn-map-close').addEventListener('click', () => this.h.onToggleMap());

    document.getElementById('card-freeroam').addEventListener('click', () => this.h.onStartFreeRoam());
    document.getElementById('card-race').addEventListener('click', () => this.h.onStartRace());
    document.getElementById('card-mission-quick').addEventListener('click', () => this.h.onStartNextMission());

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.modeTab}`).classList.add('active');
      });
    });

    // Pause
    document.getElementById('btn-resume').addEventListener('click', () => this.h.onResume());
    document.getElementById('btn-pause-missions').addEventListener('click', () => this.h.onOpenModes());
    document.getElementById('btn-pause-garage').addEventListener('click', () => this.h.onOpenGarage());
    document.getElementById('btn-pause-respawn').addEventListener('click', () => this.h.onRespawn());
    document.getElementById('btn-pause-home').addEventListener('click', () => this.h.onGoHome());
    document.getElementById('btn-result-menu').addEventListener('click', () => this.h.onGoHome());

    // HUD Minimal Quick Buttons (null-safe for clean minimal HUD)
    const bindClick = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };
    bindClick('hud-btn-cam', () => this.h.onCycleCamera());
    bindClick('hud-btn-map', () => this.h.onToggleMap());
    bindClick('minimap-wrap', () => this.h.onToggleMap());
    bindClick('hud-btn-garage', () => this.h.onOpenGarage());
    bindClick('hud-btn-pause', () => this.h.onTogglePause());
    bindClick('hud-interact-btn', () => this.h.onInteractOrEnter());

    // Settings
    const langSel = document.getElementById('setting-lang');
    if (langSel) langSel.addEventListener('change', (e) => this.h.onLanguageChange(e.target.value));
    document.getElementById('setting-quality').addEventListener('change', (e) => this.h.onQualityChange(e.target.value));
    document.getElementById('setting-sound').addEventListener('change', (e) => this.h.onSoundChange(e.target.checked));
    document.getElementById('setting-touch').addEventListener('change', (e) => this.h.onTouchChange(e.target.value));
    document.getElementById('btn-reset-save').addEventListener('click', () => {
      if (confirm('Reset all Street Velocity money, vehicles and mission progress?')) {
        this.h.onResetSave();
      }
    });
  }
}
