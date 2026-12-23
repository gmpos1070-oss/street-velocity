// V7 AAA Gameplay HUD Manager (Zero Emojis — Crisp SVG Icons, Low-Fuel Telemetry, Dynamic EN/BN)
import { WEATHER_SVGS, I18N } from './icons.js';

export class HUDManager {
  constructor() {
    this.hud = document.getElementById('hud');
    this.speedEl = document.getElementById('hud-speed');
    this.gearEl = document.getElementById('hud-gear');
    this.vehNameEl = document.getElementById('hud-veh-name');
    this.moneyEl = document.getElementById('hud-money');
    this.clockEl = document.getElementById('hud-clock');
    this.periodEl = document.getElementById('hud-period');
    this.weatherIconEl = document.getElementById('hud-weather-icon');
    this.fuelBar = document.getElementById('hud-fuel-bar');
    this.fuelVal = document.getElementById('hud-fuel-val');
    this.fuelRow = document.getElementById('fuel-bar-row');
    this.bottomLeft = document.querySelector('.hud-bottom-left');
    this.bottomRight = document.querySelector('.hud-bottom-right');
    this.touchGasLabel = document.querySelector('#touch-gas span');
    this.touchBrakeLabel = document.querySelector('#touch-brake span');
    this.lowFuelChip = document.getElementById('hud-low-fuel');
    this.lowFuelText = document.getElementById('hud-low-fuel-text');
    this.nitroBar = document.getElementById('hud-nitro-bar');
    this.nitroVal = document.getElementById('hud-nitro-val');
    this.dmgBar = document.getElementById('hud-dmg-bar');
    this.dmgVal = document.getElementById('hud-dmg-val');
    this.speedArc = document.getElementById('hud-speed-arc');
    this.districtEl = document.getElementById('hud-district');
    this.wantedWrap = document.getElementById('hud-wanted');
    this.wantedStars = Array.from(document.querySelectorAll('#hud-wanted .w-star'));
    this.missionBox = document.getElementById('hud-mission-box');
    this.missionType = document.getElementById('hud-mission-type');
    this.missionTitle = document.getElementById('hud-mission-title');
    this.missionDesc = document.getElementById('hud-mission-desc');
    this.missionTimer = document.getElementById('hud-mission-timer');
    this.interactBox = document.getElementById('hud-interact');
    this.interactText = document.getElementById('hud-interact-text');
    this.interactBtn = document.getElementById('hud-interact-btn');
    this.flightControls = document.getElementById('flight-controls');
    this.toastEl = document.getElementById('hud-toast');
    this.damageFlash = document.getElementById('damage-flash');
    this.sirenFlash = document.getElementById('siren-flash');
    this.toastTimer = 0;
    this.lastWeatherKey = '';
    this.crosshair = document.getElementById('crosshair');
    this.weaponCard = document.getElementById('hud-weapon');
    this.weaponName = document.getElementById('hud-weapon-name');
    this.weaponAmmo = document.getElementById('hud-ammo');
  }

  setWeaponInfo(info, lang = 'en') {
    const on = !!info;
    if (this.crosshair) this.crosshair.classList.toggle('hidden', !on);
    if (this.weaponCard) this.weaponCard.classList.toggle('hidden', !on);
    if (!on) return;
    this.weaponName.textContent = lang === 'bn' ? info.nameBn : info.name;
    this.weaponAmmo.textContent = info.reloading
      ? (lang === 'bn' ? 'রিলোড...' : 'RELOADING')
      : `${info.mag} / ${info.reserve}`;
    this.weaponCard.classList.toggle('reloading', info.reloading);
  }

  show(visible) {
    this.hud.classList.toggle('hidden', !visible);
  }

  showToast(msg, duration = 2.6) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = duration;
  }

  flashDamage() {
    this.damageFlash.style.opacity = '0.9';
    setTimeout(() => { this.damageFlash.style.opacity = '0'; }, 160);
  }

  update(dt, {
    player,
    character,
    inVehicle,
    nearEnterable,
    money,
    weatherInfo,
    clockText,
    districtLabel,
    missionInfo,
    wantedStars,
    sirenProximity,
    nearbyPoi,
    nearestPump,
    refuelCost,
    lang = 'en',
  }) {
    const t = I18N[lang] || I18N.en;
    let displayKmh = 0;

    if (inVehicle) {
      displayKmh = player.getSpeedKmh();
      this.speedEl.textContent = String(displayKmh);
      if (player.spec.isAircraft) {
        const altM = Math.max(0, Math.round(player.position.y));
        this.gearEl.textContent = altM > 1 ? `ALT ${altM}m` : 'PAD';
      } else {
        this.gearEl.textContent = player.nitroActive
          ? 'NITRO'
          : player.speed < -0.5
            ? 'R'
            : displayKmh < 2
              ? 'N'
              : displayKmh < 45
                ? '1'
                : displayKmh < 105
                  ? '2'
                  : displayKmh < 175
                    ? '3'
                    : displayKmh < 250
                      ? '4'
                      : displayKmh < 330
                        ? '5'
                        : '6';
      }
      this.vehNameEl.textContent = lang === 'bn' ? player.spec.nameBn : player.spec.name;
    } else {
      displayKmh = Math.round(Math.abs(character ? character.speed : 0) * 3.6);
      this.speedEl.textContent = String(displayKmh);
      this.gearEl.textContent = character && character.sprinting && displayKmh > 26
        ? 'SPRINT'
        : displayKmh > 13
          ? 'RUN'
          : 'WALK';
      this.vehNameEl.textContent = t.onFootLabel;
    }

    if (this.flightControls) {
      this.flightControls.classList.toggle('hidden', !(inVehicle && player.spec.isAircraft));
    }

    // Strict on-foot vs driving separation: hide fuel/vehicle bars completely when walking
    this.hud.classList.toggle('on-foot', !inVehicle);
    if (this.bottomLeft) {
      this.bottomLeft.classList.toggle('hidden', !inVehicle);
    }
    if (this.fuelRow) {
      this.fuelRow.classList.toggle('hidden', !inVehicle || player.spec.physics.fuelDrain <= 0);
    }
    if (this.touchGasLabel) this.touchGasLabel.textContent = inVehicle ? (player.spec.isAircraft ? 'THRUST' : 'GAS') : 'FWD';
    if (this.touchBrakeLabel) this.touchBrakeLabel.textContent = inVehicle ? 'BRAKE' : 'BACK';

    if (this.speedArc) {
      const pct = Math.min(1, displayKmh / 840);
      this.speedArc.style.strokeDashoffset = String(Math.round(151 * (1 - pct)));
    }

    if (this.districtEl && districtLabel) {
      this.districtEl.textContent = districtLabel;
    }
    this.moneyEl.textContent = `৳ ${money.toLocaleString()}`;

    this.clockEl.textContent = clockText;
    const wLabel = weatherInfo.weatherState === 'rain'
      ? 'Rain'
      : weatherInfo.weatherState === 'fog'
        ? 'Fog'
        : weatherInfo.weatherState === 'cloudy'
          ? 'Cloudy'
          : weatherInfo.period;
    this.periodEl.textContent = wLabel;

    const weatherKey = weatherInfo.weatherState === 'rain'
      ? 'rain'
      : weatherInfo.weatherState === 'fog'
        ? 'fog'
        : weatherInfo.weatherState === 'cloudy'
          ? 'cloud'
          : weatherInfo.period === 'Night'
            ? 'moon'
            : weatherInfo.period === 'Sunset' || weatherInfo.period === 'Dawn'
              ? 'sunset'
              : 'sun';

    if (weatherKey !== this.lastWeatherKey) {
      this.lastWeatherKey = weatherKey;
      this.weatherIconEl.innerHTML = WEATHER_SVGS[weatherKey] || WEATHER_SVGS.sun;
    }

    const fuel = Math.round(player.fuel);
    const nitro = Math.round(player.nitro ?? 100);
    const dmg = Math.round(player.damage);
    this.fuelBar.style.width = `${fuel}%`;
    this.fuelVal.textContent = `${fuel}%`;
    if (this.nitroBar) {
      this.nitroBar.style.width = `${nitro}%`;
      this.nitroVal.textContent = `${nitro}%`;
    }
    this.dmgBar.style.width = `${dmg}%`;
    this.dmgVal.textContent = `${dmg}%`;

    // Low-fuel telemetry & nearest filling station distance
    const usesFuel = player.spec.physics.fuelDrain > 0;
    const isLowFuel = inVehicle && usesFuel && fuel < 25;
    if (this.fuelRow) this.fuelRow.classList.toggle('low', isLowFuel);
    if (this.lowFuelChip) {
      this.lowFuelChip.classList.toggle('hidden', !isLowFuel);
      if (isLowFuel && nearestPump && nearestPump.poi) {
        const pName = lang === 'bn' ? nearestPump.poi.nameBn : nearestPump.poi.name;
        const distM = Math.round(nearestPump.dist);
        this.lowFuelText.textContent = `${t.lowFuelPrefix} • ${pName} (${distM}m)`;
      }
    }

    // Hide Wanted Stars cleanly when wanted level is 0
    if (this.wantedWrap) {
      this.wantedWrap.classList.toggle('hidden', wantedStars === 0);
    }
    this.wantedStars.forEach((el, i) => {
      el.classList.toggle('active', i < wantedStars);
    });

    this.sirenFlash.style.opacity = sirenProximity > 0.25
      ? String((Math.sin(performance.now() * 0.012) * 0.5 + 0.5) * sirenProximity * 0.65)
      : '0';

    if (missionInfo) {
      this.missionBox.classList.remove('hidden');
      this.missionType.textContent = missionInfo.type;
      this.missionTitle.textContent = missionInfo.title;
      this.missionDesc.textContent = missionInfo.desc;
      this.missionTimer.textContent = missionInfo.timer;
    } else {
      this.missionBox.classList.add('hidden');
    }

    // Contextual Interact Prompt (Filling Station / Garage / Roadside Fuel Rescue / Enter Vehicle)
    if (inVehicle && nearbyPoi) {
      const poiTitle = lang === 'bn' ? nearbyPoi.nameBn : nearbyPoi.name;
      if (nearbyPoi.type === 'petrol') {
        if (player.fuel >= 99) {
          this.interactBox.classList.add('hidden');
        } else {
          this.interactBox.classList.remove('hidden');
          const cost = refuelCost || 120;
          this.interactText.textContent = `${poiTitle} — [E]`;
          this.interactBtn.textContent = `${t.refuelLabel} (৳${cost})`;
        }
      } else {
        if (player.damage <= 1) {
          this.interactBox.classList.add('hidden');
        } else {
          this.interactBox.classList.remove('hidden');
          this.interactText.textContent = `${poiTitle} — [E]`;
          this.interactBtn.textContent = `${t.repairLabel} (৳180)`;
        }
      }
    } else if (inVehicle && usesFuel && player.fuel <= 0.3) {
      this.interactBox.classList.remove('hidden');
      const rescueCost = money >= 250 ? 250 : 0;
      this.interactText.textContent = `${t.emptyFuelText} [E]`;
      this.interactBtn.textContent = rescueCost > 0 ? `${t.rescueBtn} (৳${rescueCost})` : `${t.rescueBtn} (FREE)`;
    } else if (!inVehicle && nearEnterable) {
      this.interactBox.classList.remove('hidden');
      this.interactText.textContent = `[F] ${t.enterLabel} ${nearEnterable.label}`;
      this.interactBtn.textContent = `${t.enterLabel} [F]`;
    } else {
      this.interactBox.classList.add('hidden');
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.add('hidden');
    }
  }
}
