// Web Audio API procedural sound engine — zero external audio files
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.unlocked = false;

    // Engine nodes
    this.engineOsc = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.currentProfile = { baseFreq: 68, maxFreq: 190, type: 'triangle', gain: 0.075, wobble: 4 };

    // Rain noise
    this.rainGain = null;
    this.rainNode = null;
    // City ambience
    this.ambGain = null;

    // Police siren
    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;
    // Dhaka FM Chill Synth Radio [K]
    this.radioOn = false;
    this.radioTimer = 0;
    this.radioStep = 0;

    this.lastCollisionTime = 0;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.unlocked = true;
      this._setupEngine();
      this._setupRain();
      this._setupAmbience();
      this._setupSiren();
    } catch {
      // Ignore audio init failures
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled && this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      if (this.rainGain) this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      if (this.sirenGain) this.sirenGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  setVehicleProfile(profile) {
    this.currentProfile = profile;
    if (this.engineOsc && this.ctx) {
      this.engineOsc.type = profile.type;
    }
  }

  _setupEngine() {
    const ctx = this.ctx;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc2 = ctx.createOscillator();
    this.engineFilter = ctx.createBiquadFilter();
    this.engineGain = ctx.createGain();

    this.engineOsc.type = this.currentProfile.type;
    this.engineOsc2.type = 'sine';
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineGain.gain.value = 0;

    this.engineOsc.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);

    this.engineOsc.start();
    this.engineOsc2.start();
  }

  _setupRain() {
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.6;

    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;

    noise.connect(filter);
    filter.connect(this.rainGain);
    this.rainGain.connect(ctx.destination);
    noise.start();
    this.rainNode = noise;
  }

  _setupAmbience() {
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.03 * white) / 1.03;
      last = data[i];
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    this.ambGain = ctx.createGain();
    this.ambGain.gain.value = 0;
    noise.connect(filter);
    filter.connect(this.ambGain);
    this.ambGain.connect(ctx.destination);
    noise.start();
  }

  _setupSiren() {
    const ctx = this.ctx;
    this.sirenOsc = ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenGain = ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(ctx.destination);
    this.sirenOsc.start();
  }

  toggleRadio() {
    this.radioOn = !this.radioOn;
    return this.radioOn;
  }

  _playRadioPulse() {
    if (!this.ctx || !this.enabled || !this.radioOn) return;
    const scale = [220, 261.63, 293.66, 329.63, 392.0, 440, 329.63, 293.66];
    const freq = scale[this.radioStep % scale.length];
    this.radioStep++;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.035, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  update(speedNorm, active, rainIntensity, policeProximity, dt) {
    if (!this.ctx || !this.unlocked) return;
    const now = this.ctx.currentTime;

    if (this.radioOn && this.enabled && active) {
      this.radioTimer += dt;
      if (this.radioTimer >= 0.48) {
        this.radioTimer = 0;
        this._playRadioPulse();
      }
    }

    if (!this.enabled || !active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.rainGain.gain.setTargetAtTime(0, now, 0.1);
      this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      if (this.ambGain) this.ambGain.gain.setTargetAtTime(0, now, 0.1);
      return;
    }
    if (this.ambGain) this.ambGain.gain.setTargetAtTime(0.035, now, 0.25);

    const p = this.currentProfile;
    if (p.isChopper) {
      // Rhythmic helicopter blade thump-thump modulation!
      const bladeHz = 11 + Math.min(1, speedNorm) * 6;
      const pulse = 0.55 + 0.45 * Math.sin(now * Math.PI * 2 * bladeHz);
      this.engineOsc.frequency.setTargetAtTime(p.baseFreq + speedNorm * 28, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(22 + speedNorm * 14, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(160 + pulse * 260, now, 0.04);
      this.engineGain.gain.setTargetAtTime(p.gain * (0.45 + 0.55 * pulse), now, 0.03);
    } else if (p.isJet) {
      // Smooth turbine spool jet roar!
      this.engineOsc.frequency.setTargetAtTime(p.baseFreq + speedNorm * 290, now, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(72 + speedNorm * 140, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(480 + speedNorm * 1200, now, 0.08);
      this.engineGain.gain.setTargetAtTime(p.gain * (0.4 + speedNorm * 0.72), now, 0.06);
    } else {
      const freq = p.baseFreq + (p.maxFreq - p.baseFreq) * Math.min(1.15, speedNorm);
      const wobble = Math.sin(now * 28) * p.wobble * 0.25;
      this.engineOsc.frequency.setTargetAtTime(freq + wobble, now, 0.05);
      this.engineOsc2.frequency.setTargetAtTime((freq * 0.5) + wobble * 0.5, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(280 + speedNorm * 650, now, 0.08);
      this.engineGain.gain.setTargetAtTime(p.gain * (0.45 + speedNorm * 0.65), now, 0.06);
    }

    // Rain
    this.rainGain.gain.setTargetAtTime(rainIntensity * 0.04, now, 0.2);

    // Siren
    if (policeProximity > 0.05) {
      this.sirenPhase += dt * 4.8;
      const sf = 680 + Math.sin(this.sirenPhase) * 240;
      this.sirenOsc.frequency.setTargetAtTime(sf, now, 0.04);
      this.sirenGain.gain.setTargetAtTime(policeProximity * 0.055, now, 0.08);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.12);
    }
  }

  playGunshot(kind = 'pistol') {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const rifle = kind === 'rifle';
    const dur = rifle ? 0.22 : 0.16;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, rifle ? 2.4 : 3.2);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = rifle ? 3200 : 4200;
    const g = ctx.createGain();
    g.gain.value = rifle ? 0.34 : 0.28;
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);

    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(rifle ? 150 : 190, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    tg.gain.setValueAtTime(0.3, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    thump.connect(tg);
    tg.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.15);
  }

  playHorn(vehicleId = 'car') {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (vehicleId === 'cng') {
      osc1.frequency.value = 520;
      osc2.frequency.value = 640;
      osc1.type = 'sawtooth';
      osc2.type = 'square';
    } else if (vehicleId === 'motorcycle') {
      osc1.frequency.value = 620;
      osc2.frequency.value = 625;
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
    } else if (vehicleId === 'pickup') {
      osc1.frequency.value = 280;
      osc2.frequency.value = 350;
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
    } else {
      osc1.frequency.value = 390;
      osc2.frequency.value = 490;
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.36);
    osc2.stop(now + 0.36);
  }

  playCollision(intensity = 0.6) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCollisionTime < 0.14) return;
    this.lastCollisionTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);

    const vol = Math.min(0.24, 0.06 + intensity * 0.18);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playChime(type = 'success') {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = type === 'success' ? [523, 659, 784, 1046] : type === 'checkpoint' ? [587, 880] : [260, 200];
    notes.forEach((n, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = n;
      const t = now + i * 0.09;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
}
