// V11 Atmospheric Sky (Logarithmic-Depth Compatible Vertex-Color Sky Dome), Multi-Altitude Cloud Decks (220m & 540m),
// Altitude-Aware Clear Horizon Fog, Shadow-Texel Grid Snapping (ZERO Road Shadow Shimmer!) & Gradual Weather!
import * as THREE from 'three';

const WEATHER_STATES = ['clear', 'cloudy', 'rain', 'fog'];

function createGradientSkyGeometry(radius, widthSegs = 32, heightSegs = 24) {
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function updateSkyVertexColors(geo, topColor, midColor, horizonColor) {
  const pos = geo.attributes.position;
  const col = geo.attributes.color;
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const h = y / len;
    const t1 = THREE.MathUtils.smoothstep(h, -0.08, 0.26);
    const t2 = THREE.MathUtils.smoothstep(h, 0.18, 0.86);
    tmp.copy(horizonColor).lerp(midColor, t1).lerp(topColor, t2);
    col.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  col.needsUpdate = true;
}

export class WeatherSystem {
  constructor(scene, renderer, cityVisuals) {
    this.scene = scene;
    this.renderer = renderer;
    this.cityVisuals = cityVisuals;

    this.timeHours = 9.5;
    this.daySpeedDay = 0.0075;
    this.daySpeedNight = 0.022;

    this.weatherState = 'clear';
    this.weatherTimer = 75;
    this.rainIntensity = 0;
    this.fogIntensity = 0;
    this.cloudIntensity = 0;

    this.topColor = new THREE.Color(0x1b6bc2);
    this.midColor = new THREE.Color(0x63aee8);
    this.horizonColor = new THREE.Color(0xd2eafc);

    // Massive 11,500m Sky Dome using native Three.js MeshBasicMaterial vertexColors (covers 1,600m altitude & 13km far plane!)
    this.skyGeo = createGradientSkyGeometry(11500, 32, 22);
    const skyMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    updateSkyVertexColors(this.skyGeo, this.topColor, this.midColor, this.horizonColor);
    this.skyDome = new THREE.Mesh(this.skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // PMREM environment generator for glossy clearcoat car paint & cockpit glass reflections
    this.pmrem = renderer ? new THREE.PMREMGenerator(renderer) : null;
    this.envScene = new THREE.Scene();
    this.envGeo = createGradientSkyGeometry(60, 16, 12);
    updateSkyVertexColors(this.envGeo, this.topColor, this.midColor, this.horizonColor);
    const envSky = new THREE.Mesh(this.envGeo, skyMat);
    this.envScene.add(envSky);
    this.envTarget = null;
    this.lastEnvUpdate = performance.now() * 0.001 - 10.5;
    this.lastSkyUpdate = -10;

    // Sun & Moon
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(78, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })
    );
    this.scene.add(this.sunDisc);

    this.moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(52, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
    );
    this.scene.add(this.moonDisc);

    // Stars
    const starCount = 600;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 4200;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 160;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xf8fafc, size: 7.5, transparent: true, opacity: 0, fog: false });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.stars);

    // Dual-Deck Volumetric-Style Drifting Clouds (Low cumulus at 210–320m + High aviation deck at 460–680m!)
    this.clouds = new THREE.Group();
    this.cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      fog: false,
    });
    for (let i = 0; i < 36; i++) {
      const cg = new THREE.Group();
      const isHighDeck = i >= 20;
      const scaleMult = isHighDeck ? 1.55 : 1.0;
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry((18 + p * 5) * scaleMult, 9, 7), this.cloudMat);
        puff.scale.set(1.9, 0.42, 1.25);
        puff.position.set((p - 1.5) * 22 * scaleMult, (p % 2) * 3.5, (p - 1) * 6);
        cg.add(puff);
      }
      const altY = isHighDeck ? 460 + (i % 8) * 30 : 210 + (i % 6) * 22;
      cg.position.set((Math.random() - 0.5) * 3400, altY, (Math.random() - 0.5) * 3400);
      this.clouds.add(cg);
    }
    this.scene.add(this.clouds);

    // Realistic lighting rig with texel-snapped directional shadows (ZERO road shadow shimmer!)
    this.ambientLight = new THREE.AmbientLight(0x8aa8d6, 0.36);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xffe9c7, 0x334155, 0.94);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1cc, 1.65);
    this.sunLight.position.set(140, 160, 90);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 25;
    this.sunLight.shadow.camera.far = 560;
    const d = 192;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fog = new THREE.FogExp2(0x1f2937, 0.00052);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0xd2eafc);

    // Angled Rain Streaks
    this.rainCount = 900;
    const positions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const rx = (Math.random() - 0.5) * 150;
      const ry = Math.random() * 58;
      const rz = (Math.random() - 0.5) * 150;
      positions[i * 6] = rx;
      positions[i * 6 + 1] = ry;
      positions[i * 6 + 2] = rz;
      positions[i * 6 + 3] = rx + 0.15;
      positions[i * 6 + 4] = ry - 2.6;
      positions[i * 6 + 5] = rz + 0.15;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0 });
    this.rainPoints = new THREE.LineSegments(rainGeo, this.rainMat);
    this.scene.add(this.rainPoints);

    this.pal = {
      dawnTop: new THREE.Color(0x284776), dawnMid: new THREE.Color(0xba7c9b), dawnHor: new THREE.Color(0xffb68a),
      dayTop: new THREE.Color(0x1864bc), dayMid: new THREE.Color(0x5da9e6), dayHor: new THREE.Color(0xd2eafc),
      setTop: new THREE.Color(0x253563), setMid: new THREE.Color(0xc95a69), setHor: new THREE.Color(0xffa75e),
      duskTop: new THREE.Color(0x142240), duskMid: new THREE.Color(0x4b3b6e), duskHor: new THREE.Color(0xd66b52),
      nightTop: new THREE.Color(0x0b1833), nightMid: new THREE.Color(0x182b4d), nightHor: new THREE.Color(0x364668),
      rainTint: new THREE.Color(0x475569),
    };
  }

  cycleTimePreset() {
    const presets = [9.5, 13.0, 17.5, 22.0];
    const idx = presets.findIndex((p) => p > this.timeHours + 0.8);
    this.timeHours = idx === -1 ? presets[0] : presets[idx];
    this.lastEnvUpdate = -10;
    this.lastSkyUpdate = -10;
    const labels = ['Morning / সকাল', 'Noon / দুপুর', 'Sunset / সূর্যাস্ত', 'Night / রাত'];
    return labels[idx === -1 ? 0 : idx];
  }

  cycleWeather() {
    const idx = (WEATHER_STATES.indexOf(this.weatherState) + 1) % WEATHER_STATES.length;
    this.weatherState = WEATHER_STATES[idx];
    this.weatherTimer = 75;
    this.lastSkyUpdate = -10;
    return this.weatherState;
  }

  setQuality(quality) {
    if (quality === 'low') {
      this.sunLight.castShadow = false;
      this.clouds.visible = false;
    } else {
      this.sunLight.castShadow = true;
      this.clouds.visible = true;
    }
  }

  _refreshEnvMap() {
    if (!this.pmrem) return;
    updateSkyVertexColors(this.envGeo, this.topColor, this.midColor, this.horizonColor);
    if (this.envTarget) this.envTarget.dispose();
    this.envTarget = this.pmrem.fromScene(this.envScene, 0.04);
    this.scene.environment = this.envTarget.texture;
  }

  update(dt, playerPos) {
    const isDay = this.timeHours >= 6.0 && this.timeHours <= 17.6;
    const spd = isDay ? this.daySpeedDay : this.daySpeedNight;
    this.timeHours = (this.timeHours + dt * spd) % 24;

    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      const nextIdx = (WEATHER_STATES.indexOf(this.weatherState) + 1 + Math.floor(Math.random() * 2)) % WEATHER_STATES.length;
      this.weatherState = WEATHER_STATES[nextIdx];
      this.weatherTimer = 65 + Math.random() * 35;
    }

    const targetRain = this.weatherState === 'rain' ? 1 : 0;
    const targetFog = this.weatherState === 'fog' ? 1 : 0;
    const targetCloud = (this.weatherState === 'cloudy' || this.weatherState === 'rain') ? 1 : 0;

    this.rainIntensity += (targetRain - this.rainIntensity) * Math.min(1, dt * 0.55);
    this.fogIntensity += (targetFog - this.fogIntensity) * Math.min(1, dt * 0.45);
    this.cloudIntensity += (targetCloud - this.cloudIntensity) * Math.min(1, dt * 0.45);

    const h = this.timeHours;
    let sunFactor = 0.5;
    let period = 'Day';
    const { topColor, midColor, horizonColor } = this;

    if (h >= 5 && h < 7.5) {
      const t = (h - 5) / 2.5;
      topColor.copy(this.pal.nightTop).lerp(this.pal.dawnTop, t);
      midColor.copy(this.pal.nightMid).lerp(this.pal.dawnMid, t);
      horizonColor.copy(this.pal.nightHor).lerp(this.pal.dawnHor, t);
      sunFactor = 0.28 + t * 0.45;
      period = 'Dawn';
    } else if (h >= 7.5 && h < 10.5) {
      const t = (h - 7.5) / 3;
      topColor.copy(this.pal.dawnTop).lerp(this.pal.dayTop, t);
      midColor.copy(this.pal.dawnMid).lerp(this.pal.dayMid, t);
      horizonColor.copy(this.pal.dawnHor).lerp(this.pal.dayHor, t);
      sunFactor = 0.73 + t * 0.27;
      period = 'Morning';
    } else if (h >= 10.5 && h < 16.0) {
      topColor.copy(this.pal.dayTop);
      midColor.copy(this.pal.dayMid);
      horizonColor.copy(this.pal.dayHor);
      sunFactor = 1.0;
      period = 'Noon';
    } else if (h >= 16.0 && h < 18.8) {
      const t = (h - 16.0) / 2.8;
      topColor.copy(this.pal.dayTop).lerp(this.pal.setTop, t);
      midColor.copy(this.pal.dayMid).lerp(this.pal.setMid, t);
      horizonColor.copy(this.pal.dayHor).lerp(this.pal.setHor, t);
      sunFactor = 0.9 - t * 0.42;
      period = 'Sunset';
    } else if (h >= 18.8 && h < 20.5) {
      const t = (h - 18.8) / 1.7;
      topColor.copy(this.pal.setTop).lerp(this.pal.nightTop, t);
      midColor.copy(this.pal.setMid).lerp(this.pal.nightMid, t);
      horizonColor.copy(this.pal.setHor).lerp(this.pal.nightHor, t);
      sunFactor = 0.48 - t * 0.28;
      period = 'Dusk';
    } else {
      topColor.copy(this.pal.nightTop);
      midColor.copy(this.pal.nightMid);
      horizonColor.copy(this.pal.nightHor);
      sunFactor = 0.18;
      period = 'Night';
    }

    const overcast = Math.max(this.rainIntensity * 0.52, this.cloudIntensity * 0.28, this.fogIntensity * 0.34);
    if (overcast > 0.01) {
      topColor.lerp(this.pal.rainTint, overcast);
      midColor.lerp(this.pal.rainTint, overcast * 0.8);
      horizonColor.lerp(this.pal.rainTint, overcast * 0.7);
    }

    const nowSec = performance.now() * 0.001;
    if (nowSec - this.lastSkyUpdate > 0.8) {
      this.lastSkyUpdate = nowSec;
      updateSkyVertexColors(this.skyGeo, topColor, midColor, horizonColor);
    }
    if (nowSec - this.lastEnvUpdate > 45.0) {
      this.lastEnvUpdate = nowSec;
      this._refreshEnvMap();
    }

    this.scene.background.copy(horizonColor);
    this.fog.color.copy(horizonColor);

    // Thin fog smoothly as aircraft or drone climbs high so the whole 14km Greater Dhaka skyline is crystal clear from the sky!
    const baseFog = 0.00046 + this.fogIntensity * 0.0018 + this.rainIntensity * 0.001 + (period === 'Dawn' ? 0.00045 : 0);
    const highAltClear = THREE.MathUtils.clamp((playerPos.y - 55) / 420, 0, 0.76);
    this.fog.density = baseFog * (1 - highAltClear);

    this.skyDome.position.set(playerPos.x, playerPos.y * 0.35, playerPos.z);
    this.stars.position.set(playerPos.x, playerPos.y * 0.35, playerPos.z);
    this.clouds.children.forEach((c, idx) => {
      c.position.x += dt * (3.5 + (idx % 4) * 1.4);
      if (c.position.x - playerPos.x > 1700) c.position.x -= 3400;
      if (c.position.x - playerPos.x < -1700) c.position.x += 3400;
      if (c.position.z - playerPos.z > 1700) c.position.z -= 3400;
      if (c.position.z - playerPos.z < -1700) c.position.z += 3400;
    });

    const angle = ((h - 6) / 12) * Math.PI;
    const sx = Math.cos(angle) * 2600;
    const sy = Math.sin(angle) * 1950;
    this.sunDisc.position.set(playerPos.x + sx, playerPos.y * 0.35 + sy, playerPos.z - 1400);
    this.sunDisc.visible = sy > -50;
    this.sunDisc.material.color.setHex(period === 'Sunset' || period === 'Dawn' ? 0xffb36b : 0xfff7cc);

    this.moonDisc.position.set(playerPos.x - sx, playerPos.y * 0.35 - sy, playerPos.z - 1450);
    this.moonDisc.visible = -sy > 20;

    const nightAmt = THREE.MathUtils.clamp(1 - sunFactor * 1.25, 0, 1);
    this.starMat.opacity = THREE.MathUtils.clamp(nightAmt * 0.9 - this.rainIntensity, 0, 0.9);
    this.cloudMat.opacity = 0.24 + this.cloudIntensity * 0.34;
    this.cloudMat.color.setHex(period === 'Sunset' ? 0xffc6a8 : nightAmt > 0.5 ? 0x3b4d70 : 0xffffff);

    // Shadow-map texel grid snapping (prevents shadows from shimmering/vibrating across roads during Drone View & flight!)
    const shadowSnap = 1.5; // ~2 * 192 / 256 world units
    const snapX = Math.round(playerPos.x / shadowSnap) * shadowSnap;
    const snapZ = Math.round(playerPos.z / shadowSnap) * shadowSnap;
    this.sunLight.position.set(snapX + Math.cos(angle) * 165, Math.max(60, Math.sin(angle) * 185), snapZ + 90);
    this.sunLight.target.position.set(snapX, 0, snapZ);
    this.sunLight.intensity = 0.72 + sunFactor * 1.2 * (1 - this.rainIntensity * 0.22);
    this.sunLight.color.setHex(
      period === 'Sunset' ? 0xffab62 :
      period === 'Dawn' ? 0xffcca6 :
      nightAmt > 0.5 ? 0xa5c4ff : 0xfff7e2
    );

    this.ambientLight.intensity = 0.35 + nightAmt * 0.38;
    this.ambientLight.color.setHex(nightAmt > 0.4 ? 0x90b0e8 : 0xffffff);
    this.hemiLight.intensity = 0.76 + sunFactor * 0.42;
    this.hemiLight.color.setHex(period === 'Sunset' ? 0xffcf9e : nightAmt > 0.4 ? 0x8fb3f0 : 0xfff4de);
    this.hemiLight.groundColor.setHex(nightAmt > 0.4 ? 0x3c4b68 : 0x475569);

    if (this.cityVisuals) {
      this.cityVisuals.buildingMaterials.forEach((m) => {
        m.emissiveIntensity = 0.14 + nightAmt * 0.92;
      });
      this.cityVisuals.neonMaterials.forEach((m) => {
        m.emissiveIntensity = 0.35 + nightAmt * 1.15;
      });
      if (this.cityVisuals.bulbMat) {
        this.cityVisuals.bulbMat.color.setHex(nightAmt > 0.25 ? 0xfff3b0 : 0xcbd5e1);
      }
      if (this.cityVisuals.lampPoolMat) {
        this.cityVisuals.lampPoolMat.opacity = THREE.MathUtils.clamp(nightAmt * 0.65 + this.rainIntensity * 0.22, 0.02, 0.72);
      }
      this.cityVisuals.roadMaterials.forEach((rm) => {
        rm.roughness = THREE.MathUtils.lerp(0.82, 0.14, this.rainIntensity);
        rm.metalness = THREE.MathUtils.lerp(0.08, 0.65, this.rainIntensity);
      });
      if (this.cityVisuals.waterMeshes) {
        this.cityVisuals.waterMeshes.forEach((wm) => {
          wm.material.roughness = THREE.MathUtils.lerp(0.12, 0.05, this.rainIntensity);
          wm.material.emissiveIntensity = 0.2 + nightAmt * 0.35;
          if (wm.material.bumpMap) {
            wm.material.bumpMap.offset.x += dt * 0.035;
            wm.material.bumpMap.offset.y += dt * 0.015;
          }
        });
      }
    }

    // Rain streaks follow player altitude too
    this.rainMat.opacity = this.rainIntensity * 0.55;
    this.rainPoints.visible = this.rainIntensity > 0.03;
    if (this.rainIntensity > 0.03) {
      const posAttr = this.rainPoints.geometry.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < this.rainCount; i++) {
        const idx = i * 6;
        arr[idx + 1] -= dt * 62;
        arr[idx + 4] -= dt * 62;
        if (arr[idx + 1] < playerPos.y - 8) {
          const rx = playerPos.x + (Math.random() - 0.5) * 140;
          const ry = playerPos.y + 34 + Math.random() * 24;
          const rz = playerPos.z + (Math.random() - 0.5) * 140;
          arr[idx] = rx;
          arr[idx + 1] = ry;
          arr[idx + 2] = rz;
          arr[idx + 3] = rx + 0.16;
          arr[idx + 4] = ry - 2.6;
          arr[idx + 5] = rz + 0.16;
        }
      }
      posAttr.needsUpdate = true;
    }

    const rushHour = (h >= 17 && h <= 20.5) || (h >= 8 && h <= 10.5);
    this.rushHourFactor = rushHour ? 1.0 : 0.72;

    return {
      hours: h,
      period,
      weatherState: this.weatherState,
      isRaining: this.weatherState === 'rain',
      rainIntensity: this.rainIntensity,
      nightFactor: nightAmt,
      rushHourFactor: this.rushHourFactor,
    };
  }

  getFormattedClock() {
    const totalMins = Math.floor(this.timeHours * 60);
    const hh = String(Math.floor(totalMins / 60) % 24).padStart(2, '0');
    const mm = String(totalMins % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }
}
