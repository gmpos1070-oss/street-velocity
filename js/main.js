// Street Velocity — Dhaka Edition | Main Entry Point, Third-Person Character, Enter/Exit Any Vehicle, Cutscenes
import * as THREE from 'three';
import { getCity } from './data/cities/index.js';
import { VEHICLES } from './data/vehicles.js';
import { MISSIONS } from './data/missions.js';
import { loadSave, saveGame, resetSave } from './core/storage.js';
import { AudioManager } from './core/audio.js';
import { InputManager } from './core/input.js';
import { buildCity } from './world/cityBuilder.js';
import { InteriorManager, INTERIOR_PORTALS, STAGE_Y } from './world/interiors.js';
import { WeatherSystem } from './world/weather.js';
import { ParticleSystem } from './world/particles.js';
import { PlayerVehicle } from './entities/player.js';
import { createVehicleMesh } from './entities/vehicleMesh.js';
import { PlayerCharacter } from './entities/character.js';
import { TrafficManager } from './entities/traffic.js';
import { PoliceSystem } from './entities/police.js';
import { PedestrianManager } from './entities/pedestrians.js';
import { WeaponSystem, WEAPONS } from './entities/weapons.js';
import { getVehicleHalfExtents, resolveCircleVsOBB } from './core/obbCollision.js';
import { MissionManager } from './game/missions.js';
import { MinimapRenderer } from './ui/minimap.js';
import { HUDManager } from './ui/hud.js';
import { MenuController } from './ui/menus.js';
import { I18N } from './ui/icons.js';

class BanglaDriveGame {
  constructor() {
    this.save = loadSave();
    this.city = getCity('dhaka');
    this.state = 'menu'; // menu | garage | playing | paused | map | result
    this.inVehicle = true;
    this.cameraMode = 0; // 0 = chase, 1 = cockpit, 2 = far, 3 = pro drone, 4 = top satellite
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.droneAnchor = new THREE.Vector3();
    this.garageOrbit = 0;
    this.garageReturnPos = null;
    this.garageReturnRotY = 0;
    this.garagePrevState = 'menu';
    this.nearbyPoi = null;
    this.nearEnterable = null;

    this._bootAsync();
  }

  _nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }

  async _yieldProgress(pct, text) {
    this._setLoading(pct, text);
    await this._nextFrame();
  }

  async _bootAsync() {
    await this._yieldProgress(8, 'Initializing WebGL engine...');
    this._initRenderer();

    await this._yieldProgress(28, 'Building Greater Dhaka roads & skyline...');
    this.cityVisuals = buildCity(this.scene, this.city);

    await this._yieldProgress(56, 'Preparing interiors, weather & vehicles...');
    this.interiors = new InteriorManager(this.scene);
    this.weather = new WeatherSystem(this.scene, this.renderer, this.cityVisuals);
    this.particles = new ParticleSystem(this.scene);
    const startVeh = VEHICLES[this.save.selectedVehicle] ? this.save.selectedVehicle : 'valkyrie';
    this.save.selectedVehicle = startVeh;
    const startColor = this.save.vehicleColors[startVeh] || VEHICLES[startVeh].defaultColor;
    this.player = new PlayerVehicle(this.scene, this.city, startVeh, startColor);
    this.character = new PlayerCharacter(this.scene, this.city);

    await this._yieldProgress(78, 'Launching traffic, police & missions...');
    this._initSystems();

    await this._yieldProgress(92, 'Applying graphics & controls...');
    this._applySettings();

    await this._yieldProgress(100, 'Ready — Launching Street Velocity');
    await new Promise((r) => setTimeout(r, 180));
    this._finishLoading();

    this.lastTime = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _initRenderer() {
    const container = document.getElementById('game-container');
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 1.0, 13000);
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        logarithmicDepthBuffer: true,
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({ antialias: false });
    }
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    const isCoarseMobile = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarseMobile ? 1.5 : 2));
    this.renderer.shadowMap.enabled = !isCoarseMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    // Sleek Garage Showroom Turntable Stage at Open Hatirjheel Waterfront Plaza (zero pillars blocking view!)
    this.showroomPad = new THREE.Group();
    const padBase = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9.2, 0.28, 48),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.55 })
    );
    padBase.position.y = 0.14;
    const padRing = new THREE.Mesh(
      new THREE.RingGeometry(8.1, 8.45, 48),
      new THREE.MeshBasicMaterial({ color: 0x19d48b, side: THREE.DoubleSide })
    );
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.y = 0.29;
    this.showroomPad.add(padBase, padRing);
    this.showroomPad.position.set(0, 0, 38);
    this.showroomPad.visible = false;
    this.scene.add(this.showroomPad);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _initWorld() {
    this._setLoading(35, 'বৃহৎ ঢাকা শহর ও রাস্তা তৈরি হচ্ছে... Building Realistic Dhaka...');
    this.cityVisuals = buildCity(this.scene, this.city);
    this.interiors = new InteriorManager(this.scene);
    this.weather = new WeatherSystem(this.scene, this.renderer, this.cityVisuals);
    this.particles = new ParticleSystem(this.scene);

    const startVeh = VEHICLES[this.save.selectedVehicle] ? this.save.selectedVehicle : 'valkyrie';
    this.save.selectedVehicle = startVeh;
    const startColor = this.save.vehicleColors[startVeh] || VEHICLES[startVeh].defaultColor;
    this.player = new PlayerVehicle(this.scene, this.city, startVeh, startColor);
    this.character = new PlayerCharacter(this.scene, this.city);
  }

  _initSystems() {
    this._setLoading(75, 'ট্রাফিক, পুলিশ ও মিশন লোড হচ্ছে... Loading Traffic, Police & Missions...');
    this.audio = new AudioManager();
    this.audio.setVehicleProfile(VEHICLES[this.save.selectedVehicle].audio);

    this.input = new InputManager();
    this.input.on('camera', () => this.cycleCamera());
    this.input.on('drone', () => this.toggleDroneCamera());
    this.input.on('map', () => this.toggleMap());
    this.input.on('pause', () => this.togglePause());
    this.input.on('horn', () => this.honk());
    this.input.on('interact', () => this.interactPoi());
    this.input.on('enterExit', () => this.toggleEnterExit());
    this.input.on('time', () => this.cycleTime());
    this.input.on('weather', () => this.cycleWeather());
    this.input.on('lights', () => this.toggleLights());
    this.input.on('radio', () => this.toggleRadio());
    this.input.on('resetVeh', () => this.resetVehicleQuick());
    this.input.on('weapon1', () => this.equipWeapon('pistol'));
    this.input.on('weapon2', () => this.equipWeapon('rifle'));
    this.input.on('weapon3', () => this.equipWeapon('smg'));
    this.input.on('weapon4', () => this.equipWeapon('shotgun'));
    this.input.on('weapon5', () => this.equipWeapon('sniper'));
    this.input.on('holster', () => { this.aimMode = false; this.equipWeapon(null); });
    this.input.on('weaponCycle', () => this.equipWeapon('cycle'));

    // Fullscreen toggle button (ideal for mobile & desktop immersion)
    const fsBtn = document.getElementById('hud-btn-fullscreen');
    if (fsBtn) {
      fsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });
    }
    // Auto-fullscreen cleanly on mobile when tapping DRIVE NOW
    const playBtn = document.getElementById('btn-play');
    if (playBtn && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      playBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        }
      });
    }

    // V18 Clickable On-Foot Weapon Hotbar wiring (Desktop Click & Mobile Tap!)
    document.querySelectorAll('#weapon-hotbar .wslot[data-wep]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const w = btn.getAttribute('data-wep');
        this.equipWeapon(w === 'none' ? null : w);
      });
    });
    const relBtn = document.getElementById('btn-wep-reload');
    if (relBtn) relBtn.addEventListener('click', (e) => { e.stopPropagation(); if (this.weapons) this.weapons.startReload(); });
    this.input.on('aimToggle', () => {
      if (this.state === 'playing' && !this.inVehicle && this.weapons && this.weapons.equipped) {
        this.aimMode = !this.aimMode;
        this.hud.showToast(this.aimMode ? 'Tactical Shoot Mode ON (Right-Click / Tab)' : 'Tactical Shoot Mode OFF', 1.2);
      }
    });
    this.input.on('quickGarage', () => {
      if (this.state === 'playing') {
        this._enterGarageStage('playing');
      }
    });

    const trafficCount = this.save.settings.quality === 'low' ? 28 : this.save.settings.quality === 'high' ? 84 : 66;
    this.traffic = new TrafficManager(this.scene, this.city, trafficCount);
    this.police = new PoliceSystem(this.scene);
    this.peds = new PedestrianManager(
      this.scene,
      this.city,
      this.cityVisuals.queryColliders,
      this.save.settings.quality === 'low' ? 24 : this.save.settings.quality === 'high' ? 60 : 44
    );
    this.weapons = new WeaponSystem(this.scene, this.character);
    this.missions = new MissionManager(this.scene, this.city);
    this.minimap = new MinimapRenderer(this.city, {
      onOpenBigMap: () => {
        if (this.state === 'playing') this.toggleMap();
      },
      onSetWaypoint: (pt) => {
        if (this.state === 'map') {
          this.minimap.renderBig(this.getActiveEntity(), this.police.units, this.missions.getCurrentTarget(), this.save.settings.lang);
        }
        if (pt) this.hud.showToast(this.save.settings.lang === 'bn' ? 'GPS রুট সেট করা হয়েছে!' : 'GPS Waypoint set!', 1.5);
      },
      onFastTravel: (pt) => {
        if (!pt) return;
        const surfY = this.cityVisuals.getSurfaceHeight(pt.x, pt.z, 0);
        if (this.inVehicle) {
          this.player.position.set(pt.x, surfY + 0.3, pt.z);
          this.player.velocity.set(0, 0, 0);
          this.player.speed = 0;
          this.player.mesh.position.copy(this.player.position);
        } else {
          this.character.spawnAt(pt.x, surfY, pt.z, this.character.rotY);
        }
        this.state = 'playing';
        this.menus.hideAll();
        this.hud.show(true);
        this.hud.showToast(this.save.settings.lang === 'bn' ? 'নতুন লোকেশনে পৌঁছে গেছেন!' : 'Fast Traveled to destination!', 1.8);
      },
    });
    this.hud = new HUDManager();

    this.menus = new MenuController({
      onStartFreeRoam: () => this.startFreeRoam(),
      onOpenModes: () => {
        this.menus.renderMissions(this.save);
        this.menus.show('modes');
      },
      onOpenGarage: () => {
        this._enterGarageStage(this.state === 'paused' ? 'playing' : this.state);
      },
      onBackFromGarage: () => {
        const cur = this.save.selectedVehicle;
        this._exitGarageStage(true);
        this.player.setVehicle(cur, this.save.vehicleColors[cur]);
        if (this.garagePrevState === 'playing') {
          this.state = 'playing';
          this.menus.hideAll();
          this.hud.show(true);
        } else {
          this.state = 'menu';
          this.menus.updateMainStats(this.save);
          this.menus.show('main');
        }
      },
      onPreviewVehicle: (id, color) => {
        this.player.setVehicle(id, color);
        if (this.state === 'garage') {
          this.player.position.set(0, 0.28, 38);
          this.player.mesh.position.copy(this.player.position);
        }
      },
      onChangeVehicleColor: (id, hex) => {
        this.save.vehicleColors[id] = hex;
        saveGame(this.save);
        this.player.setColor(hex);
      },
      onSelectVehicle: (id) => {
        this.save.selectedVehicle = id;
        saveGame(this.save);
        this._exitGarageStage(this.garagePrevState === 'playing');
        this.player.setVehicle(id, this.save.vehicleColors[id]);
        this.audio.setVehicleProfile(VEHICLES[id].audio);
        this.startFreeRoam();
      },
      onBuyVehicle: (id) => {
        const v = VEHICLES[id];
        if (this.save.money < v.price) {
          this.hud.showToast(`Not enough money! Need ৳ ${v.price.toLocaleString()}`);
          return;
        }
        this.save.money -= v.price;
        this.save.ownedVehicles.push(id);
        this.save.selectedVehicle = id;
        saveGame(this.save);
        this.audio.unlock();
        this.audio.playChime('success');
        this.player.setVehicle(id, this.save.vehicleColors[id] || v.defaultColor);
      },
      onStartMission: (m) => this.startMission(m),
      onStartNextMission: () => {
        const next = MISSIONS.find((m) => !this.save.completedMissions.includes(m.id)) || MISSIONS[0];
        this.startMission(next);
      },
      onStartRace: () => this.startRace(),
      onCloseSubmenu: () => {
        if (this.state === 'paused') this.menus.show('pause');
        else this.menus.show('main');
      },
      onResume: () => {
        this.state = 'playing';
        this.menus.hideAll();
        this.hud.show(true);
      },
      onRespawn: () => {
        this.inVehicle = true;
        this.character.hide();
        this.player.respawn();
        this.state = 'playing';
        this.menus.hideAll();
        this.hud.show(true);
        this.hud.showToast('Vehicle reset to avenue');
      },
      onGoHome: () => {
        this.missions.stop();
        this.police.clear();
        this.inVehicle = true;
        this.character.hide();
        this.state = 'menu';
        this.hud.show(false);
        this.menus.updateMainStats(this.save);
        this.menus.show('main');
      },
      onEnterExit: () => this.toggleEnterExit(),
      onToggleLights: () => this.toggleLights(),
      onToggleRadio: () => this.toggleRadio(),
      onCycleTime: () => this.cycleTime(),
      onCycleWeather: () => this.cycleWeather(),
      onCycleCamera: () => this.cycleCamera(),
      onToggleMap: () => this.toggleMap(),
      onTogglePause: () => this.togglePause(),
      onHorn: () => this.honk(),
      onResetVehicle: () => this.resetVehicleQuick(),
      onInteractOrEnter: () => {
        if (!this.inVehicle && this.nearEnterable) this.toggleEnterExit();
        else this.interactPoi();
      },
      onLanguageChange: (lang) => {
        this.save.settings.lang = lang === 'bn' ? 'bn' : 'en';
        saveGame(this.save);
        this.menus.applyLanguage(this.save.settings.lang);
        if (this.state === 'garage') this.menus.renderGarage(this.save);
        if (this.state === 'map') {
          this.minimap.renderBig(this.getActiveEntity(), this.police.units, this.missions.getCurrentTarget(), this.save.settings.lang);
        }
      },
      onQualityChange: (q) => {
        this.save.settings.quality = q;
        saveGame(this.save);
        this._applySettings();
      },
      onSoundChange: (on) => {
        this.save.settings.sound = on;
        saveGame(this.save);
        this.audio.setEnabled(on);
      },
      onTouchChange: (mode) => {
        this.save.settings.touch = mode;
        saveGame(this.save);
        this._updateTouchVisibility();
      },
      onResetSave: () => {
        this.save = resetSave();
        this.player.setVehicle(this.save.selectedVehicle, this.save.vehicleColors[this.save.selectedVehicle]);
        this.menus.updateMainStats(this.save);
        this.menus.show('main');
      },
    });
  }

  _applySettings() {
    const q = this.save.settings.quality || 'medium';
    const lang = this.save.settings.lang || 'en';
    document.getElementById('setting-quality').value = q;
    document.getElementById('setting-sound').checked = !!this.save.settings.sound;
    document.getElementById('setting-touch').value = this.save.settings.touch || 'auto';
    this.menus.applyLanguage(lang);

    this.audio.setEnabled(!!this.save.settings.sound);
    this.weather.setQuality(q);
    this.renderer.shadowMap.enabled = q !== 'low';
    this.renderer.setPixelRatio(q === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.traffic.setMaxCount(q === 'low' ? 28 : q === 'high' ? 84 : 66);
    this._updateTouchVisibility();
  }

  _updateTouchVisibility() {
    const mode = this.save.settings.touch || 'auto';
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const show = mode === 'on' || (mode === 'auto' && isTouch);
    document.getElementById('touch-controls').classList.toggle('hidden', !show);
  }

  _setLoading(pct, text) {
    const bar = document.getElementById('loading-bar');
    const st = document.getElementById('loading-status');
    const pctEl = document.getElementById('loading-pct');
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    if (bar) bar.style.width = `${p}%`;
    if (st) st.textContent = text;
    if (pctEl) pctEl.textContent = `${p}%`;
  }

  _finishLoading() {
    this._setLoading(100, 'Ready — Launching Street Velocity');
    this.menus.updateMainStats(this.save);
    document.getElementById('loading-screen').classList.remove('active');
    this.menus.show('main');
  }

  getActiveEntity() {
    return this.inVehicle ? this.player : this.character;
  }

  _collectVehicleObstacles(excludeVeh = null) {
    const obs = [];
    if (this.player && excludeVeh !== this.player) {
      obs.push({
        x: this.player.position.x,
        y: this.player.position.y,
        z: this.player.position.z,
        rotY: this.player.rotY,
        type: this.player.vehicleId,
      });
    }
    if (this.cityVisuals && this.cityVisuals.parkedVehicles) {
      for (const pv of this.cityVisuals.parkedVehicles) {
        if (!pv.mesh || !pv.mesh.visible || excludeVeh === pv) continue;
        obs.push({
          x: pv.mesh.position.x,
          y: pv.mesh.position.y,
          z: pv.mesh.position.z,
          rotY: pv.mesh.rotation.y,
          type: pv.type,
        });
      }
    }
    if (this.traffic && this.traffic.vehicles) {
      for (const tv of this.traffic.vehicles) {
        if (!tv.mesh || !tv.mesh.visible || excludeVeh === tv) continue;
        obs.push({
          x: tv.mesh.position.x,
          y: tv.mesh.position.y,
          z: tv.mesh.position.z,
          rotY: tv.mesh.rotation.y,
          type: tv.type,
        });
      }
    }
    if (this.police && this.police.units) {
      for (const pu of this.police.units) {
        if (!pu.active || !pu.mesh || !pu.mesh.visible) continue;
        obs.push({
          x: pu.mesh.position.x,
          y: pu.mesh.position.y,
          z: pu.mesh.position.z,
          rotY: pu.mesh.rotation.y,
          type: 'police',
        });
      }
    }
    return obs;
  }

  _computeNearestDoorPoint(vehX, vehZ, vehRotY, vehType) {
    const ext = getVehicleHalfExtents(vehType);
    const doorOff = vehType === 'airplane' ? 5.8 : ext.hw + 0.68;
    const rx = Math.cos(vehRotY);
    const rz = -Math.sin(vehRotY);
    const p1x = vehX + rx * doorOff;
    const p1z = vehZ + rz * doorOff;
    const p2x = vehX - rx * doorOff;
    const p2z = vehZ - rz * doorOff;
    const d1 = Math.hypot(p1x - this.character.position.x, p1z - this.character.position.z);
    const d2 = Math.hypot(p2x - this.character.position.x, p2z - this.character.position.z);
    return d1 <= d2 ? { x: p1x, z: p1z } : { x: p2x, z: p2z };
  }

  toggleEnterExit() {
    if (this.state !== 'playing') return;
    if (this.character.entering) return;
    this.audio.unlock();

    // Safe GTA Vehicle Exit — tests Right Door, Left Door, Rear & Front so character NEVER spawns inside a neighboring car or wall!
    if (this.inVehicle) {
      const ext = getVehicleHalfExtents(this.player.vehicleId);
      const sideDist = this.player.vehicleId === 'airplane'
        ? 6.4
        : Math.max(1.65, ext.hw + 0.85);
      const rx = Math.cos(this.player.rotY);
      const rz = -Math.sin(this.player.rotY);
      const fx = Math.sin(this.player.rotY);
      const fz = Math.cos(this.player.rotY);
      const candidates = [
        { x: this.player.position.x + rx * sideDist, z: this.player.position.z + rz * sideDist },
        { x: this.player.position.x - rx * sideDist, z: this.player.position.z - rz * sideDist },
        { x: this.player.position.x - fx * (ext.hl + 1.1), z: this.player.position.z - fz * (ext.hl + 1.1) },
        { x: this.player.position.x + fx * (ext.hl + 1.1), z: this.player.position.z + fz * (ext.hl + 1.1) },
      ];
      const otherVehicles = this._collectVehicleObstacles(this.player);
      const charR = this.character.getRadius();
      let chosen = candidates[0];

      for (const cand of candidates) {
        let blocked = false;
        const nearbyStatic = this.cityVisuals.queryColliders(cand.x, cand.z, 2.5);
        for (const c of nearbyStatic) {
          if (this.player.position.y > (c.height || 10) - 0.3) continue;
          const cx = THREE.MathUtils.clamp(cand.x, c.minX, c.maxX);
          const cz = THREE.MathUtils.clamp(cand.z, c.minZ, c.maxZ);
          if (Math.hypot(cand.x - cx, cand.z - cz) < charR + 0.15) { blocked = true; break; }
        }
        if (!blocked) {
          for (const vo of otherVehicles) {
            const vExt = getVehicleHalfExtents(vo.type);
            if (resolveCircleVsOBB(cand.x, cand.z, charR + 0.12, vo.x, vo.z, vo.rotY, vExt.hw, vExt.hl)) {
              blocked = true;
              break;
            }
          }
        }
        if (!blocked) { chosen = cand; break; }
      }

      this.character.spawnAt(
        chosen.x,
        this.player.position.y,
        chosen.z,
        this.player.rotY
      );
      this.input.orbitYaw = this.player.rotY;
      this.inVehicle = false;
      this.hud.showToast((I18N[this.save.settings.lang] || I18N.en).onFootToast, 2.2);
      return;
    }

    // Re-enter player's own vehicle via SIDE DOOR (never walks inside the vehicle mesh!)
    const ownRadius = this.player.vehicleId === 'airplane'
      ? 10.8
      : (this.player.vehicleId === 'bus' || this.player.vehicleId === 'army_truck' || this.player.vehicleId === 'helicopter') ? 8.8 : 6.8;
    const dOwn = Math.hypot(this.player.position.x - this.character.position.x, this.player.position.z - this.character.position.z);
    if (dOwn < ownRadius && Math.abs(this.player.position.y - this.character.position.y) < 3.6) {
      const door = this._computeNearestDoorPoint(this.player.position.x, this.player.position.z, this.player.rotY, this.player.vehicleId);
      this.character.startEnterGlide(door.x, door.z, () => {
        this.inVehicle = true;
        this.character.hide();
        this.input.orbitYaw = this.player.rotY;
        const msg = this.player.spec.isAirplane
          ? `${this.player.spec.name} — W: Thrust | Space: Climb 1600m | Q/Ctrl: Land | Shift: Afterburner | C: Cockpit`
          : this.player.spec.isAircraft
            ? `${this.player.spec.name} — Space: Climb 1200m | Q/Ctrl: Land | Shift: Turbo | C: Cockpit`
            : this.player.spec.name;
        this.hud.showToast(msg, 2.2);
      });
      return;
    }

    // Enter ANY parked, helipad, airstrip, or moving Dhaka traffic vehicle via its SIDE DOOR!
    const near = this.traffic.findNearestEnterable(this.character.position, this.cityVisuals.parkedVehicles, 10.4);
    if (near) {
      if (near.source === 'traffic') near.vehicle.speed = 0;
      const door = this._computeNearestDoorPoint(near.x, near.z, near.rotY || near.vehicle.mesh.rotation.y, near.type);
      this.character.startEnterGlide(door.x, door.z, () => {
        // Leave your previous vehicle behind as a persistent parked vehicle on the map!
        const prevType = this.player.vehicleId;
        const prevCol = this.player.mesh && this.player.mesh.userData.paintMat
          ? '#' + this.player.mesh.userData.paintMat.color.getHexString()
          : this.player.spec.defaultColor;
        const parkedCopy = createVehicleMesh(prevType, prevCol, { isPolice: prevType === 'police' });
        parkedCopy.position.copy(this.player.position);
        parkedCopy.rotation.y = this.player.rotY;
        if (parkedCopy.userData.driverMesh) parkedCopy.userData.driverMesh.visible = false;
        this.scene.add(parkedCopy);
        this.cityVisuals.parkedVehicles.push({
          mesh: parkedCopy,
          type: prevType,
          color: prevCol,
          radius: prevType === 'bus' ? 3.2 : 1.9,
          parked: true,
        });

        // Take control of the new vehicle smoothly at its exact position & heading!
        const targetPos = near.source === 'traffic' ? near.vehicle.mesh.position : near.vehicle.mesh.position;
        const targetRot = near.vehicle.mesh.rotation.y;
        this.player.position.set(targetPos.x, this.cityVisuals.getSurfaceHeight(targetPos.x, targetPos.z, 0), targetPos.z);
        this.player.rotY = targetRot;
        this.player.velocity.set(0, 0, 0);
        this.player.speed = 0;
        this.player.fuel = Math.max(45, this.player.fuel);
        this.player.setVehicle(near.type, near.color);
        this.audio.setVehicleProfile((VEHICLES[near.type] || VEHICLES.car).audio);
        this.input.orbitYaw = targetRot;

        if (near.source === 'traffic') {
          this.traffic.relocateTrafficVehicle(near.vehicle, this.player.position.x, this.player.position.z);
          this.police.addHeat(near.type === 'police' ? 42 : 22);
          this.peds.spawnEjected(near.x, near.z, near.rotY || 0, this.character.position);
          this.hud.showToast(`${this.player.spec.name} — Police alerted`, 2.2);
        } else {
          near.vehicle.mesh.visible = false;
          const enterMsg = this.player.spec.isAirplane
            ? `${this.player.spec.name} — Space: Climb 950m | Q/Ctrl: Land | Shift: Afterburner | C: Cockpit`
            : this.player.spec.isAircraft
              ? `${this.player.spec.name} — Space: Climb 650m | Q/Ctrl: Land | Shift: Turbo | C: Cockpit`
              : this.player.spec.name;
          this.hud.showToast(enterMsg, 2.4);
        }

        this.inVehicle = true;
        this.character.hide();
      });
    } else {
      this.hud.showToast('Walk closer to any vehicle and press F', 1.6);
    }
  }

  startFreeRoam() {
    this.audio.unlock();
    this.missions.stop();
    this.inVehicle = true;
    this.character.hide();
    this.state = 'playing';
    this.menus.hideAll();
    this.hud.show(true);
    this.hud.showToast((I18N[this.save.settings.lang] || I18N.en).welcomeMsg, 2.5);
  }

  startMission(mission) {
    this.audio.unlock();
    this.inVehicle = true;
    this.character.hide();
    this.player.fuel = Math.max(this.player.fuel, 50);
    this.missions.startMission(mission, this.player, this.police);
    this.audio.setVehicleProfile(this.player.spec.audio);
    this.state = 'playing';
    this.menus.hideAll();
    this.hud.show(true);
    this.hud.showToast(`Mission: ${this.save.settings.lang === 'bn' ? mission.titleBn : mission.title}`);
  }

  startRace() {
    this.audio.unlock();
    this.inVehicle = true;
    this.character.hide();
    this.player.fuel = 100;
    this.player.damage = 0;
    this.missions.startRace(this.player);
    this.state = 'playing';
    this.menus.hideAll();
    this.hud.show(true);
    this.hud.showToast('GO! ঢাকা স্ট্রিট রেস শুরু!');
  }

  _enterGarageStage(prevState = 'menu') {
    this.garagePrevState = prevState === 'playing' ? 'playing' : 'menu';
    this.garageReturnPos = this.player.position.clone();
    this.garageReturnRotY = this.player.rotY;
    this.inVehicle = true;
    this.character.hide();
    this.state = 'garage';
    this.hud.show(false);
    if (this.showroomPad) this.showroomPad.visible = true;
    this.player.velocity.set(0, 0, 0);
    this.player.speed = 0;
    this.player.position.set(0, 0.28, 38);
    this.player.rotY = Math.PI * 0.25;
    if (this.player.mesh) {
      this.player.mesh.position.copy(this.player.position);
      this.player.mesh.rotation.y = this.player.rotY;
      if (this.player.mesh.userData.cockpitGroup) this.player.mesh.userData.cockpitGroup.visible = false;
    }
    this.menus.renderGarage(this.save);
    this.menus.show('garage');
  }

  _exitGarageStage(restorePreviousPos = false) {
    if (this.showroomPad) this.showroomPad.visible = false;
    if (restorePreviousPos && this.garageReturnPos) {
      this.player.position.copy(this.garageReturnPos);
      this.player.position.y = this.cityVisuals.getSurfaceHeight(this.player.position.x, this.player.position.z, 0);
      this.player.rotY = this.garageReturnRotY;
    } else {
      this.player.position.set(this.city.spawn.x, 0, this.city.spawn.z);
      this.player.rotY = this.city.spawn.rotY;
    }
    this.player.velocity.set(0, 0, 0);
    this.player.speed = 0;
    if (this.player.mesh) {
      this.player.mesh.position.copy(this.player.position);
      this.player.mesh.rotation.y = this.player.rotY;
    }
  }

  cycleCamera() {
    if (this.state !== 'playing') return;
    this.cameraMode = (this.cameraMode + 1) % 5;
    this.droneAnchor.copy(this.getActiveEntity().position);
    const isBn = this.save.settings.lang === 'bn';
    const names = isBn
      ? ['চেজ ভিউ', 'ককপিট / কেবিন ভিউ', 'ফার অ্যাকশন ভিউ', 'প্রো ড্রোন ভিউ', 'টপ স্যাটেলাইট ভিউ']
      : ['Chase View', 'Inside Cockpit', 'Far Action View', 'Pro Drone View', 'Top Satellite View'];
    this.hud.showToast(names[this.cameraMode], 1.5);
  }

  toggleDroneCamera() {
    if (this.state !== 'playing') return;
    this.cameraMode = this.cameraMode === 3 ? 0 : 3;
    this.droneAnchor.copy(this.getActiveEntity().position);
    const isBn = this.save.settings.lang === 'bn';
    this.hud.showToast(
      this.cameraMode === 3
        ? (isBn ? 'প্রো ড্রোন ভিউ চালু (ড্র্যাগ করে ৩৬০° ঘোরান)' : 'Pro Drone View (Drag 360° Aerial Orbit)')
        : (isBn ? 'চেজ ভিউ' : 'Chase View'),
      1.8
    );
  }

  toggleMap() {
    const ent = this.getActiveEntity();
    if (this.state === 'playing') {
      this.state = 'map';
      this.menus.show('bigmap');
      this.minimap.renderBig(ent, this.police.units, this.missions.getCurrentTarget(), this.save.settings.lang || 'en');
    } else if (this.state === 'map') {
      this.state = 'playing';
      this.menus.hideAll();
      this.hud.show(true);
    }
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.menus.show('pause');
    } else if (this.state === 'paused' || this.state === 'map') {
      this.state = 'playing';
      this.menus.hideAll();
      this.hud.show(true);
    }
  }

  honk() {
    this.audio.unlock();
    this.audio.playHorn(this.player.vehicleId);
  }

  cycleTime() {
    const lbl = this.weather.cycleTimePreset();
    this.hud.showToast(`Time: ${lbl}`, 1.6);
  }

  cycleWeather() {
    const w = this.weather.cycleWeather();
    this.hud.showToast(`Weather: ${w.toUpperCase()}`, 1.6);
  }

  toggleLights() {
    const t = I18N[this.save.settings.lang] || I18N.en;
    this.player.headlightsOverride = this.player.headlightsOverride === true ? false : true;
    this.hud.showToast(this.player.headlightsOverride ? t.lightsOnToast : t.lightsOffToast, 1.4);
  }

  toggleRadio() {
    const t = I18N[this.save.settings.lang] || I18N.en;
    this.audio.unlock();
    const on = this.audio.toggleRadio();
    this.hud.showToast(on ? t.radioOnToast : t.radioOffToast, 1.5);
  }

  equipWeapon(id) {
    if (this.state !== 'playing') return;
    const bn = this.save.settings.lang === 'bn';
    if (this.inVehicle) {
      this.hud.showToast(bn ? 'অস্ত্র বের করতে গাড়ি থেকে নামুন (F)' : 'Get out of the vehicle first (F) to draw a weapon', 1.8);
      return;
    }
    if (id === 'cycle') this.weapons.cycle();
    else this.weapons.equip(id);
    const eq = this.weapons.equipped;
    document.querySelectorAll('#weapon-hotbar .wslot[data-wep]').forEach((b) => {
      b.classList.toggle('active', (b.getAttribute('data-wep') || 'none') === (eq || 'none'));
    });
    this.hud.showToast(
      eq ? (bn ? WEAPONS[eq].nameBn : WEAPONS[eq].name) + (bn ? ' — ফায়ার: বাম ক্লিক / J' : ' — Fire: Click / J, Reload: R') : (bn ? 'অস্ত্র হাত থেকে সরানো হয়েছে' : 'Weapon holstered'),
      1.8
    );
  }

  resetVehicleQuick() {
    if (this.state !== 'playing') return;
    if (!this.inVehicle) {
      this.weapons.startReload();
      return;
    }
    this.player.velocity.set(0, 0, 0);
    this.player.speed = 0;
    this.player.position.y = this.cityVisuals.getSurfaceHeight(this.player.position.x, this.player.position.z, 0);
    this.hud.showToast((I18N[this.save.settings.lang] || I18N.en).resetToast, 1.4);
  }

  getNearestDistrictLabel(x, z) {
    if (!this.city.districts) return 'DHAKA';
    let best = this.city.districts[0];
    let bestD = Infinity;
    for (const d of this.city.districts) {
      const dist = Math.hypot(x - d.x, z - d.z);
      if (dist < bestD) { bestD = dist; best = d; }
    }
    return this.save.settings.lang === 'bn' ? best.nameBn : best.name;
  }

  getNearestPetrolStation(x, z) {
    let best = null;
    let bestD = Infinity;
    for (const poi of this.city.pois) {
      if (poi.type !== 'petrol') continue;
      const dist = Math.hypot(x - poi.x, z - poi.z);
      if (dist < bestD) { bestD = dist; best = poi; }
    }
    return best ? { poi: best, dist: bestD } : null;
  }

  getRefuelCost() {
    return Math.max(30, Math.round((100 - this.player.fuel) * 1.3));
  }

  interactPoi() {
    if (this.state !== 'playing') return;
    const t = I18N[this.save.settings.lang] || I18N.en;
    this.audio.unlock();

    // V18 Enterable 3D Interiors & Police Jail Cell Actions on [E]!
    if (!this.inVehicle && this.interiors) {
      if (this.interiors.active) {
        const p = this.interiors.active;
        if (this.interiors.isJailed) {
          const bail = this.save.money >= 300 ? 300 : 0;
          this.save.money -= bail;
          saveGame(this.save);
          this.interiors.releaseFromJail();
          this.interiors.exit(this.character);
          this.input.orbitYaw = 0;
          this.audio.playChime('checkpoint');
          this.hud.showToast(bail > 0 ? 'জামিন পরিশোধ (৳ 300)! জেল থেকে ছাড়া পেয়েছেন।' : 'মুক্তি দেওয়া হয়েছে! রাস্তায় ফিরে এসেছেন।', 2.4);
          return;
        }
        const nearExit = Math.hypot(this.character.position.x - this.interiors.exitPoint.x, this.character.position.z - this.interiors.exitPoint.z) < 2.6;
        if (nearExit) {
          this.interiors.exit(this.character);
          this.hud.showToast('Stepped back outside onto Dhaka Avenue', 1.6);
          return;
        }
        // Perform interior counter action (Armory / Shop / Office / Mosque / Police)
        if (p.id === 'armory') {
          this.weapons.refillAllAmmo();
          this.audio.playChime('checkpoint');
          this.hud.showToast('Dhaka Armory: All 5 Weapons Refilled 100%! (Keys 1-5)', 2.4);
        } else if (p.id === 'shop') {
          if (this.save.money >= 40) { this.save.money -= 40; saveGame(this.save); }
          this.audio.playChime('checkpoint');
          this.hud.showToast('Fresh Dhaka Cha & Snacks enjoyed! Full stamina restored.', 2.2);
        } else if (p.id === 'office') {
          this.save.money += 500;
          saveGame(this.save);
          this.audio.playChime('success');
          this.hud.showToast('Corporate Executive Bonus collected: +৳ 500!', 2.2);
        } else if (p.id === 'mosque') {
          this.police.clear();
          this.hud.showToast('Peaceful rest at Baitul Aman Mosque.', 2.2);
        } else if (p.id === 'police_jail') {
          this.police.clear();
          this.hud.showToast('Record cleared at Dhaka Metro Police Station.', 2.0);
        }
        return;
      }
      const nearPortal = this.interiors.findNearPortal(this.character.position);
      if (nearPortal) {
        if (nearPortal.id === 'mosque') this.weapons.holster();
        this.interiors.enter(nearPortal, this.character, false);
        this.audio.playChime('checkpoint');
        this.hud.showToast(`Entered ${this.save.settings.lang === 'bn' ? nearPortal.nameBn : nearPortal.name} — Press [E] at counter or walk to green door`, 2.8);
        return;
      }
    }

    if (!this.inVehicle) return;

    // Emergency Roadside Fuel Rescue if tank hit 0% away from stations
    if (!this.nearbyPoi) {
      if (this.player.spec.physics.fuelDrain > 0 && this.player.fuel <= 0.3) {
        const rescueCost = this.save.money >= 250 ? 250 : 0;
        this.save.money -= rescueCost;
        this.player.fuel = rescueCost > 0 ? 55 : 30;
        saveGame(this.save);
        this.audio.playChime('checkpoint');
        this.hud.showToast(t.fuelRescueToast, 2.2);
      }
      return;
    }

    if (this.nearbyPoi.type === 'petrol') {
      if (this.player.fuel >= 99) { this.hud.showToast(t.fullTankMsg); return; }
      const cost = this.getRefuelCost();
      if (this.save.money < cost) { this.hud.showToast(`Need ৳ ${cost} to refuel`); return; }
      this.save.money -= cost;
      this.player.fuel = 100;
      saveGame(this.save);
      this.audio.playChime('checkpoint');
      this.hud.showToast(t.refueledMsg);
    } else {
      if (this.player.damage <= 1) { this.hud.showToast('Vehicle is already clean'); return; }
      const cost = 180;
      if (this.save.money < cost) { this.hud.showToast('Need ৳ 180 to repair'); return; }
      this.save.money -= cost;
      this.player.damage = 0;
      saveGame(this.save);
      this.audio.playChime('checkpoint');
      this.hud.showToast(t.repairedMsg);
    }
  }

  _updateCamera(dt) {
    const ent = this.getActiveEntity();
    const p = ent.position;

    if (this.state === 'menu') {
      this.garageOrbit += dt * 0.12;
      this.camera.position.set(Math.sin(this.garageOrbit) * 230, 62, 60 + Math.cos(this.garageOrbit) * 190);
      this.camera.lookAt(0, 10, 40);
      return;
    }

    if (this.state === 'garage') {
      this.garageOrbit += dt * 0.52;
      const isNarrow = window.innerWidth <= 860;
      const isPlane = this.player.vehicleId === 'airplane';
      const isBig = isPlane || this.player.vehicleId === 'helicopter' || this.player.vehicleId === 'bus' || this.player.vehicleId === 'army_truck';
      const dist = isNarrow ? (isPlane ? 16.5 : isBig ? 13.5 : 9.6) : (isPlane ? 15.2 : isBig ? 12.2 : 8.4);
      this.camera.position.set(
        this.player.position.x + Math.sin(this.garageOrbit) * dist,
        this.player.position.y + (isBig ? 4.4 : isNarrow ? 3.2 : 2.65),
        this.player.position.z + Math.cos(this.garageOrbit) * dist
      );
      if (isNarrow) {
        // Keep vehicle centered cleanly in top 55% above bottom mobile drawer
        this.camera.lookAt(this.player.position.x, this.player.position.y - 0.5, this.player.position.z);
      } else {
        // Offset look slightly right so the vehicle sits clearly in the open left space beside desktop sidebar
        const rightVec = new THREE.Vector3(Math.cos(this.garageOrbit), 0, -Math.sin(this.garageOrbit)).multiplyScalar(1.9);
        this.camera.lookAt(
          this.player.position.x + rightVec.x,
          this.player.position.y + 0.9,
          this.player.position.z + rightVec.z
        );
      }
      return;
    }

    // Cinematic mission cutscene camera pan!
    if (this.missions.cutsceneTimer > 0) {
      const f = this.missions.cutsceneFocus;
      const t = this.missions.cutsceneTimer;
      this.camera.position.set(f.x + Math.cos(t * 1.4) * 32, f.y + 18, f.z + Math.sin(t * 1.4) * 32);
      this.camera.lookAt(f.x, 2, f.z);
      return;
    }

    // Toggle cockpit interior dashboard & steering wheel / flight deck when in Inside Cockpit View (cameraMode === 1)!
    const inCockpit = this.inVehicle && this.cameraMode === 1;
    if (this.player.mesh && this.player.mesh.userData.cockpitGroup) {
      this.player.mesh.userData.cockpitGroup.visible = inCockpit;
    }
    if (this.player.mesh && this.player.mesh.userData.hideInCockpit) {
      this.player.mesh.userData.hideInCockpit.forEach((m) => { m.visible = !inCockpit; });
    }

    // Dynamic Near/Far frustum planes: 0.25m inside interiors, 0.12m in cockpit, altitude-scaled externally so high-altitude planes NEVER shake!
    const inInterior = !!(this.interiors && this.interiors.active);
    const desiredNear = inCockpit ? 0.12 : inInterior ? 0.25 : Math.max(1.0, Math.min(32, this.camera.position.y * 0.03));
    if (Math.abs(this.camera.near - desiredNear) > 0.12) {
      this.camera.near = desiredNear;
      this.camera.far = 13000;
      this.camera.updateProjectionMatrix();
    }
    this.camera.up.set(0, 1, 0);

    // Smooth 360° GTA-style free-look mouse-drag orbit camera (stays user-directed in Pro Drone View!)
    const isDrone = this.cameraMode === 3;
    const mouseIdle = performance.now() - this.input.lastOrbitTime > 2200;
    if (this.inVehicle && !isDrone && !this.input.isDragging && mouseIdle) {
      let diff = this.player.rotY - this.input.orbitYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.input.orbitYaw += diff * Math.min(1, dt * (inCockpit ? 11.0 : 4.8));
      this.input.orbitPitch = THREE.MathUtils.lerp(this.input.orbitPitch, inCockpit ? 0.08 : 0.15, Math.min(1, dt * 3.5));
    }

    const camYaw = this.input.orbitYaw;
    const sin = Math.sin(camYaw);
    const cos = Math.cos(camYaw);
    const speedRatio = this.inVehicle ? Math.min(1.4, Math.abs(this.player.speed) / this.player.spec.physics.maxSpeed) : 0;
    const aimingOnFoot = !this.inVehicle && !!(this.weapons && this.weapons.equipped) && (this.aimMode || this.input.mouseAim);
    const isSniperAim = aimingOnFoot && this.weapons.equipped === 'sniper';
    const targetFov = inCockpit
      ? 75 + speedRatio * 10 + (this.player.nitroActive ? 6 : 0)
      : isDrone
        ? 56
        : this.inVehicle
          ? 58 + speedRatio * 16 + (this.player.nitroActive ? 9 : 0)
          : isSniperAim
            ? 26
            : aimingOnFoot
              ? 45
              : this.character.sprinting ? 68 : 56;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-6 * dt));
    this.camera.updateProjectionMatrix();

    // Real First-Person Driver / Pilot Flight-Sim Glass Cockpit View (panoramic downward sightline so ground & city below are clearly visible!)
    if (inCockpit) {
      const off = (this.player.mesh && this.player.mesh.userData.cockpitOffset) || { x: 0.35, y: 1.38, z: 0.22 };
      const isAir = !!(this.player.spec && this.player.spec.isAircraft);
      const tiltObj = this.player.mesh && this.player.mesh.userData.bodyTilt;
      if (isAir && tiltObj) {
        this.player.mesh.updateMatrixWorld(true);
        const localEye = new THREE.Vector3(off.x, off.y, off.z);
        const worldEye = tiltObj.localToWorld(localEye.clone());
        const yawOff = camYaw - this.player.rotY;
        const pitchOff = (0.08 - this.input.orbitPitch) * 0.7;
        // Slight -3.2m downward forward sightline over lowered glareshield reveals both the sky AND the city/runway below!
        const localAhead = new THREE.Vector3(
          off.x + Math.sin(yawOff) * 40,
          off.y - 3.2 + pitchOff * 24,
          off.z + Math.cos(yawOff) * 40
        );
        const worldAhead = tiltObj.localToWorld(localAhead);
        const bankAngle = this.player.roll * 0.72;
        const localUp = new THREE.Vector3(-Math.sin(bankAngle), Math.cos(bankAngle), 0).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          this.player.rotY
        );
        this.camera.up.copy(localUp).normalize();
        this.camera.position.copy(worldEye);
        this.camera.lookAt(worldAhead);
        this.camPos.copy(worldEye);
        return;
      }

      const pSin = Math.sin(this.player.rotY);
      const pCos = Math.cos(this.player.rotY);
      const wx = p.x + off.x * pCos + off.z * pSin;
      const wz = p.z - off.x * pSin + off.z * pCos;
      const wy = p.y + off.y + Math.max(-0.05, this.player.suspY * 0.35);
      const shakeAmt = this.player.shake * 0.16;
      this.camera.position.set(wx + (Math.random() - 0.5) * shakeAmt, wy + (Math.random() - 0.5) * shakeAmt, wz);
      this.camera.lookAt(wx + sin * 34, wy - 0.62 + (0.08 - this.input.orbitPitch) * 14, wz + cos * 34);
      this.camPos.copy(this.camera.position);
      return;
    }

    // Pro Gimbal-Stabilized Drone View (mode 3) & Top Satellite View (mode 4) — ZERO pitch oscillation, ZERO road shake!
    if (this.cameraMode === 3 || this.cameraMode === 4) {
      const anchorAlpha = 1 - Math.exp(-9.5 * dt);
      this.droneAnchor.lerp(p, anchorAlpha);
      if (this.cameraMode === 3) {
        const droneRadius = 64;
        const droneHeight = 46 + Math.sin(this.input.orbitPitch) * 52;
        this.camera.position.set(
          this.droneAnchor.x - sin * droneRadius,
          this.droneAnchor.y + droneHeight,
          this.droneAnchor.z - cos * droneRadius
        );
        this.camera.lookAt(
          this.droneAnchor.x + sin * 14,
          this.droneAnchor.y + 2.0,
          this.droneAnchor.z + cos * 14
        );
      } else {
        this.camera.position.set(this.droneAnchor.x, this.droneAnchor.y + 115, this.droneAnchor.z - 18);
        this.camera.lookAt(this.droneAnchor.x, this.droneAnchor.y, this.droneAnchor.z);
      }
      this.camPos.copy(this.camera.position);
      this.camLook.copy(this.droneAnchor);
      return;
    }

    let desiredPos;
    let desiredLook;

    if (!this.inVehicle) {
      // Smooth GTA V/VI Over-the-Right-Shoulder Third-Person & Tactical Shoot Mode Camera (clamped cleanly inside 3D Interiors!)
      const inRoom = !!(this.interiors && this.interiors.active);
      const dist = aimingOnFoot ? 2.15 : inRoom ? 2.75 : this.character.sprinting ? 4.3 : 3.55;
      const elev = aimingOnFoot ? 1.54 + Math.sin(this.input.orbitPitch) * 1.05 : inRoom ? 1.65 : 1.45 + Math.sin(this.input.orbitPitch) * 2.3;
      const shoulderOffset = aimingOnFoot ? 0.58 : 0.4;
      const shoulderX = cos * shoulderOffset;
      const shoulderZ = -sin * shoulderOffset;
      desiredPos = new THREE.Vector3(p.x - sin * dist + shoulderX, p.y + elev, p.z - cos * dist + shoulderZ);
      if (inRoom) {
        desiredPos.x = THREE.MathUtils.clamp(desiredPos.x, -7.4, 7.4);
        desiredPos.z = THREE.MathUtils.clamp(desiredPos.z, -6.5, 6.5);
        desiredPos.y = THREE.MathUtils.clamp(desiredPos.y, STAGE_Y + 0.8, STAGE_Y + 4.1);
      }
      desiredLook = new THREE.Vector3(
        p.x + sin * (aimingOnFoot ? 18.0 : 4.0) + shoulderX * (aimingOnFoot ? 0.85 : 0.4),
        p.y + (aimingOnFoot ? 1.48 : 1.42),
        p.z + cos * (aimingOnFoot ? 18.0 : 4.0) + shoulderZ * (aimingOnFoot ? 0.85 : 0.4)
      );
    } else if (this.cameraMode === 0) {
      // V12 Cinematic GTA V / Forza Default Chase Camera — proportioned per vehicle class so cars look sleek, close & punchy!
      const vid = this.player.vehicleId;
      const isPlane = !!(this.player.spec && this.player.spec.isAirplane);
      const isHeli = !!(this.player.spec && this.player.spec.isAircraft && !isPlane);
      const isHeavy = vid === 'bus' || vid === 'army_truck' || vid === 'truck';
      const isTallSuv = vid === 'suv' || vid === 'jeep' || vid === 'army_jeep' || vid === 'pickup' || vid === 'ambulance' || vid === 'police';
      const isBikeOrCng = vid === 'motorcycle' || vid === 'cng' || vid === 'rickshaw';

      const baseDist = isPlane ? 18.2 : isHeli ? 14.6 : isHeavy ? 11.8 : isTallSuv ? 7.35 : isBikeOrCng ? 5.3 : 6.45;
      const baseElev = isPlane ? 4.8 : isHeli ? 4.2 : isHeavy ? 3.6 : isTallSuv ? 2.15 : isBikeOrCng ? 1.68 : 1.78;
      const pitchRange = isPlane || isHeli ? 5.4 : isHeavy ? 3.8 : 2.8;
      const lookY = isPlane ? 2.3 : isHeli ? 1.95 : isHeavy ? 2.1 : isTallSuv ? 1.32 : 1.08;
      const lookAhead = isPlane || isHeli ? 13 : 9.5;

      const pitchShift = isPlane ? -this.player.pitch * 8.5 : 0;
      const dist = baseDist + speedRatio * 1.35;
      const elev = baseElev + Math.sin(this.input.orbitPitch) * pitchRange - pitchShift * 0.45;
      desiredPos = new THREE.Vector3(p.x - sin * dist, Math.max(0.85, p.y + elev), p.z - cos * dist);
      desiredLook = new THREE.Vector3(p.x + sin * lookAhead, p.y + lookY + pitchShift, p.z + cos * lookAhead);
    } else {
      const isPlane = !!(this.player.spec && this.player.spec.isAirplane);
      const dist = isPlane ? 28 : 18.5;
      const elev = isPlane ? 10.5 : 8.4;
      desiredPos = new THREE.Vector3(p.x - sin * dist, p.y + elev, p.z - cos * dist);
      desiredLook = new THREE.Vector3(p.x + sin * 8, p.y + 1.8, p.z + cos * 8);
    }

    const posAlpha = 1 - Math.exp(-8.5 * dt);
    const lookAlpha = 1 - Math.exp(-10.5 * dt);
    this.camPos.lerp(desiredPos, posAlpha);
    this.camLook.lerp(desiredLook, lookAlpha);

    const shakeAmt = this.inVehicle ? this.player.shake * 0.55 : 0;
    this.camera.position.set(
      this.camPos.x + (Math.random() - 0.5) * shakeAmt,
      this.camPos.y + (Math.random() - 0.5) * shakeAmt,
      this.camPos.z + (Math.random() - 0.5) * shakeAmt
    );
    this.camera.lookAt(this.camLook);
  }

  _loop(now) {
    requestAnimationFrame(this._loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    const ent = this.getActiveEntity();
    const weatherInfo = this.weather.update(dt, ent.position);
    if (this.cityVisuals && this.cityVisuals.updateCityAnimations) {
      this.cityVisuals.updateCityAnimations(dt);
    }

    if (this.state === 'playing') {
      const controls = this.input.getControls();

      this.player.update(
        dt,
        controls,
        weatherInfo,
        this.cityVisuals.queryColliders,
        this.particles,
        this.cityVisuals.getSurfaceHeight,
        (impact) => {
          this.audio.playCollision(impact / 22);
          this.hud.flashDamage();
        },
        this.inVehicle,
        this.cityVisuals.parkedVehicles
      );

      if (!this.inVehicle) {
        const inRoom = !!(this.interiors && this.interiors.active);
        const vehObstacles = inRoom ? [] : this._collectVehicleObstacles(null);
        const surfFn = inRoom ? () => STAGE_Y : this.cityVisuals.getSurfaceHeight;
        const colFn = inRoom ? () => [] : this.cityVisuals.queryColliders;
        this.character.update(
          dt,
          controls,
          this.input.orbitYaw,
          colFn,
          surfFn,
          vehObstacles
        );
        const aiming = !!(this.weapons.equipped && (controls.aim || this.aimMode));
        this.input.mouseFireEnabled = true;
        const chEl = document.getElementById('crosshair');
        if (chEl) chEl.classList.toggle('aiming', aiming);
        if ((this.weapons.equipped && (controls.fire || aiming)) || (!this.weapons.equipped && controls.fire)) {
          this.character.rotY = this.input.orbitYaw;
          this.character.mesh.rotation.y = this.character.rotY;
        }
        this.weapons.update(dt, controls, this.input.orbitYaw, {
          aiming,
          queryColliders: this.cityVisuals.queryColliders,
          peds: this.peds,
          traffic: this.traffic,
          audio: this.audio,
          particles: this.particles,
          onPedHit: (ped, dx, dz) => {
            this.peds.kill(ped, dx, dz);
            this.police.addHeat(14);
            if (chEl) {
              chEl.classList.add('hit');
              setTimeout(() => chEl.classList.remove('hit'), 110);
            }
          },
          onMeleeHit: (ped, dx, dz) => {
            const res = this.peds.punch(ped, dx, dz, this.character.position);
            this.audio.playCollision(0.35);
            if (res === 'knockdown') this.police.addHeat(8);
          },
          onAmmoPickup: () => {
            this.audio.playChime('checkpoint');
            this.hud.showToast(this.save.settings.lang === 'bn' ? 'সব অস্ত্রের অ্যামো ১০০% রিফিল হয়েছে! (1/2/3)' : 'Armory Crate! All Weapons & Ammo Refilled (1 / 2 / 3)', 2.2);
          },
          onVehicleHit: (v) => {
            v.speed = Math.min(28, (v.speed || 10) + 12);
            this.police.addHeat(6);
            if (chEl) {
              chEl.classList.add('hit');
              setTimeout(() => chEl.classList.remove('hit'), 110);
            }
          },
        });
        const ownR = this.player.vehicleId === 'airplane'
          ? 10.8
          : (this.player.vehicleId === 'bus' || this.player.vehicleId === 'army_truck' || this.player.vehicleId === 'helicopter') ? 8.8 : 6.8;
        const dOwn = Math.hypot(this.player.position.x - this.character.position.x, this.player.position.z - this.character.position.z);
        if (dOwn < ownR) {
          this.nearEnterable = { label: this.player.spec.name };
        } else {
          const near = this.traffic.findNearestEnterable(this.character.position, this.cityVisuals.parkedVehicles, 10.4);
          this.nearEnterable = near ? { label: (VEHICLES[near.type] || VEHICLES.car).name } : null;
        }
      } else {
        this.nearEnterable = null;
        this.aimMode = false;
        this.input.mouseFireEnabled = false;
        if (this.weapons.equipped) this.weapons.holster();
        this.weapons.update(dt, { fire: false }, 0, null);
        // Drive-By Shooting (cars/bikes) & Twin Nose-Cannon Fire (Fighter Jet / BD Army Chopper) on KeyJ!
        if (controls.fire) {
          const isCombatAir = !!(this.player.spec && this.player.spec.isAircraft);
          const fireYaw = isCombatAir ? this.player.rotY : this.input.orbitYaw;
          this.weapons.fireFromVehicle(this.player.position, fireYaw, isCombatAir, {
            queryColliders: this.cityVisuals.queryColliders,
            peds: this.peds,
            audio: this.audio,
            particles: this.particles,
            onPedHit: (ped, dx, dz) => {
              this.peds.kill(ped, dx, dz);
              this.police.addHeat(16);
            },
          });
        }
      }

      this.peds.update(dt, ent.position, {
        player: this.player,
        inVehicle: this.inVehicle,
        armed: !this.inVehicle && !!this.weapons.equipped,
        traffic: this.traffic.vehicles,
        onEvent: (type) => {
          // NPC punching back does NOT raise player wanted heat!
          if (type === 'killedByCar') this.police.addHeat(16);
          else if (type === 'knockedByCar') this.police.addHeat(6);
          this.audio.playCollision(0.35);
        },
      });
      this.hud.setWeaponInfo(this.inVehicle ? null : this.weapons.getHudInfo(), this.save.settings.lang);

      this.traffic.update(
        dt,
        ent,
        weatherInfo.rushHourFactor,
        this.cityVisuals.getSignalState,
        (relSpeed, hitPos) => {
          this.audio.playCollision(relSpeed / 20);
          this.hud.flashDamage();
          this.player.damage = Math.min(100, this.player.damage + relSpeed * 0.28);
          this.player.shake = Math.min(1.0, relSpeed / 18);
          if (hitPos && relSpeed > 12) this.particles.spawnSparks(hitPos.x, 0.85, hitPos.z, 4);
          this.police.reportTrafficCrash(relSpeed);
        },
        (vehType) => this.audio.playHorn(vehType),
        this.inVehicle,
        this.player,
        this.cityVisuals.parkedVehicles
      );

      const speedKmh = this.inVehicle ? this.player.getSpeedKmh() : 8;
      const policeState = this.police.update(dt, ent, speedKmh, (fine, goToJail) => {
        this.save.money = Math.max(0, this.save.money - fine);
        saveGame(this.save);
        if (!goToJail) {
          // 1-2 Stars = Minor Offense -> Ticket Warning & Fine ONLY (keep driving/playing, NO jail!)
          this.audio.playChime('checkpoint');
          this.hud.showToast(`পুলিশ সতর্কতা! জরিমানা ৳ ${fine} দিয়ে ছেড়ে দেওয়া হয়েছে। (৩+ স্টারে জেল)`, 3.2);
          return;
        }
        // 3+ Stars = Serious Repeated Crimes -> Sent to clean Dhaka Metro Jail Cell (auto-releases in 6s or [E] Bail!)
        this.audio.playChime('fail');
        this.missions.stop();
        this.inVehicle = false;
        this.weapons.holster();
        const jailPortal = INTERIOR_PORTALS.find((p) => p.id === 'police_jail') || INTERIOR_PORTALS[0];
        this.interiors.enter(jailPortal, this.character, true);
        this.input.orbitYaw = 0;
        this.hud.showToast(`অ্যারেস্ট! জরিমানা ৳ ${fine} — জেলখানা (৬ সেকেন্ড পর অটো মুক্তি, অথবা [E] জামিন)`, 3.8);
      });

      // Update Enterable 3D Interiors & On-Foot Weapon Hotbar Visibility
      const intState = this.interiors ? this.interiors.update(dt, this.character, () => {
        this.input.orbitYaw = 0;
        this.audio.playChime('checkpoint');
        this.hud.showToast('জেল থেকে মুক্তি পেয়েছেন! রাস্তায় ফিরে এসেছেন।', 2.4);
      }) : null;
      const hotbar = document.getElementById('weapon-hotbar');
      if (hotbar) hotbar.classList.toggle('hidden', this.inVehicle || !!(intState && intState.isJailed));

      if (policeState && policeState.escaped) {
        this.hud.showToast((I18N[this.save.settings.lang] || I18N.en).escapedToast);
      }

      const missionInfo = this.missions.update(dt, ent, this.player, this.police, {
        onCheckpoint: (idx, total) => {
          this.audio.playChime('checkpoint');
          this.hud.showToast(`Checkpoint ${idx}/${total} cleared`, 1.4);
        },
        onMissionComplete: (m, timeRemaining) => {
          const bonus = timeRemaining * 5;
          const total = m.reward + bonus;
          this.save.money += total;
          if (!this.save.completedMissions.includes(m.id)) this.save.completedMissions.push(m.id);
          saveGame(this.save);
          this.audio.playChime('success');
          this.state = 'result';
          this.hud.show(false);
          this.menus.showResult({
            badge: 'MISSION COMPLETE / সম্পন্ন',
            title: `অভিনন্দন! ${m.title}`,
            desc: m.titleBn,
            stats: [['Reward', `৳ ${m.reward}`], ['Time Bonus', `+৳ ${bonus}`]],
            primaryLabel: 'Next Mission',
            onPrimary: () => {
              const next = MISSIONS.find((x) => !this.save.completedMissions.includes(x.id)) || MISSIONS[0];
              this.startMission(next);
            },
            secondaryLabel: 'Continue Free Roam',
            onSecondary: () => this.startFreeRoam(),
          });
        },
        onMissionFail: (m, reason) => {
          this.audio.playChime('fail');
          this.state = 'result';
          this.hud.show(false);
          this.menus.showResult({
            badge: 'MISSION FAILED / ব্যর্থ',
            isFail: true,
            title: m.title,
            desc: reason,
            stats: [['Damage', `${Math.round(this.player.damage)}%`], ['Balance', `৳ ${this.save.money}`]],
            primaryLabel: 'Retry Mission',
            onPrimary: () => this.startMission(m),
            secondaryLabel: 'Free Roam',
            onSecondary: () => this.startFreeRoam(),
          });
        },
        onRaceComplete: (place, time) => {
          const prize = place === 1 ? 3000 : place === 2 ? 1500 : place === 3 ? 750 : 250;
          this.save.money += prize;
          if (!this.save.bestRaceTime || time < this.save.bestRaceTime) this.save.bestRaceTime = time;
          saveGame(this.save);
          this.audio.playChime('success');
          this.state = 'result';
          this.hud.show(false);
          this.menus.showResult({
            badge: `RACE FINISH • #${place}`,
            title: place === 1 ? 'Champion! চ্যাম্পিয়ন!' : `Finished #${place}`,
            desc: `Dhaka Street Race completed in ${time.toFixed(1)}s`,
            stats: [['Prize Money', `৳ ${prize}`], ['Time', `${time.toFixed(1)}s`]],
            primaryLabel: 'Race Again',
            onPrimary: () => this.startRace(),
            secondaryLabel: 'Free Roam',
            onSecondary: () => this.startFreeRoam(),
          });
        },
      });

      this.nearbyPoi = this.inVehicle
        ? this.city.pois.find((poi) => Math.hypot(this.player.position.x - poi.x, this.player.position.z - poi.z) < poi.radius + 3) || null
        : null;

      this.particles.update(dt);
      const speedNorm = this.inVehicle ? Math.abs(this.player.speed) / this.player.spec.physics.maxSpeed : 0;
      this.audio.update(speedNorm, this.inVehicle, weatherInfo.rainIntensity, policeState ? policeState.proximity : 0, dt);

      this.hud.update(dt, {
        player: this.player,
        character: this.character,
        inVehicle: this.inVehicle,
        nearEnterable: this.nearEnterable,
        money: this.save.money,
        weatherInfo,
        clockText: this.weather.getFormattedClock(),
        districtLabel: this.getNearestDistrictLabel(ent.position.x, ent.position.z),
        missionInfo,
        wantedStars: policeState ? policeState.stars : 0,
        sirenProximity: policeState ? policeState.proximity : 0,
        nearbyPoi: this.nearbyPoi,
        nearestPump: this.getNearestPetrolStation(ent.position.x, ent.position.z),
        refuelCost: this.getRefuelCost(),
        lang: this.save.settings.lang || 'en',
      });

      // V18.3 Keep Interior & Jail Bail/Exit prompt ALWAYS visible (never overwritten by hud.update!)
      if (!this.inVehicle && this.interiors) {
        const nearP = this.interiors.findNearPortal(this.character.position);
        const bn = this.save.settings.lang === 'bn';
        if (intState && intState.isJailed) {
          this.hud.interactBox.classList.remove('hidden');
          this.hud.interactText.textContent = bn
            ? `ঢাকা জেলখানা (${intState.jailSec} সেকেন্ড পর অটো মুক্তি) — [E] জামিন`
            : `Dhaka Jail Cell (${intState.jailSec}s auto-release) — [E] Pay Bail`;
          this.hud.interactBtn.textContent = bn ? 'জামিন [E]' : 'Pay Bail [E]';
        } else if (intState && intState.nearExit) {
          this.hud.interactBox.classList.remove('hidden');
          this.hud.interactText.textContent = bn ? 'বাইরে রাস্তায় বের হন — [E]' : 'Exit to Dhaka Street — [E]';
          this.hud.interactBtn.textContent = bn ? 'বের হন [E]' : 'Exit [E]';
        } else if (intState && intState.nearCounter) {
          this.hud.interactBox.classList.remove('hidden');
          this.hud.interactText.textContent = `${intState.portal.action} — [E]`;
          this.hud.interactBtn.textContent = bn ? 'ব্যবহার [E]' : 'Use [E]';
        } else if (nearP) {
          this.hud.interactBox.classList.remove('hidden');
          this.hud.interactText.textContent = `[E] ${bn ? 'প্রবেশ:' : 'Enter'} ${bn ? nearP.nameBn : nearP.name}`;
          this.hud.interactBtn.textContent = bn ? 'প্রবেশ [E]' : 'Enter [E]';
        }
      }

      // Clean uncluttered mobile touch controls: show Fire/Weapon only on foot, Horn/Drift only in vehicle
      const tFire = document.getElementById('touch-fire');
      const tWep = document.getElementById('touch-weapon');
      const tDrift = document.getElementById('touch-drift');
      const tHorn = document.getElementById('touch-horn');
      if (tFire) tFire.classList.toggle('hidden', this.inVehicle);
      if (tWep) tWep.classList.toggle('hidden', this.inVehicle);
      if (tDrift) tDrift.classList.toggle('hidden', !this.inVehicle);
      if (tHorn) tHorn.classList.toggle('hidden', !this.inVehicle);

      this.minimap.renderMini(ent, this.police.units, this.missions.getCurrentTarget(), this.input.orbitYaw);
    } else {
      this.audio.update(0, false, 0, 0, dt);
    }

    this._updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  try {
    window.__banglaDrive = new BanglaDriveGame();
  } catch (err) {
    console.error('Street Velocity boot failed:', err);
    const st = document.getElementById('loading-status');
    if (st) st.textContent = `Boot error: ${err && err.message ? err.message : err}`;
  }
});
