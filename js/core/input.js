// V11 Unified Keyboard + Mobile Touch + Pro Drone & Aviation Input Controller
// Shift = Sprint on foot & Nitro/Afterburner in vehicles/planes (NEVER accidentally forces planes downward!)
// Space = Handbrake / Jump / Aircraft Climb | Q / Ctrl / X = Aircraft Descend & Land | V = Direct Drone View
export class InputManager {
  constructor() {
    this.keys = {};
    this.touch = {
      left: false,
      right: false,
      gas: false,
      brake: false,
      drift: false,
      nitro: false,
      climb: false,
      descend: false,
      fire: false,
      jump: false,
    };
    // 360° Free Fire-style analog joystick state (on-foot)
    this.joy = { active: false, id: null, x: 0, y: 0, mag: 0, sprint: false };
    this.callbacks = {};
    this.mouseFire = false;
    this.mouseAim = false;
    this.mouseFireEnabled = false;
    // 360-degree GTA-style mouse drag camera orbit
    this.orbitYaw = 0;
    this.orbitPitch = 0.22;
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.lastOrbitTime = 0;

    this._bindKeyboard();
    this._bindTouch();
    this._bindMouseOrbit();
  }

  on(event, fn) {
    this.callbacks[event] = fn;
  }

  _emit(event) {
    if (this.callbacks[event]) this.callbacks[event]();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'AltLeft', 'AltRight', 'Tab'].includes(code)) {
        e.preventDefault();
      }
      const wasDown = !!this.keys[code];
      this.keys[code] = true;

      if (!wasDown) {
        if (code === 'KeyC') this._emit('camera');
        if (code === 'KeyV') this._emit('drone');
        if (code === 'KeyM') this._emit('map');
        if (code === 'KeyP' || code === 'Escape') this._emit('pause');
        if (code === 'KeyH') this._emit('horn');
        if (code === 'KeyE') this._emit('interact');
        if (code === 'KeyF') this._emit('enterExit');
        if (code === 'KeyT') this._emit('time');
        if (code === 'KeyY') this._emit('weather');
        if (code === 'KeyL') this._emit('lights');
        if (code === 'KeyK') this._emit('radio');
        if (code === 'KeyR') this._emit('resetVeh');
        if (code === 'KeyG') this._emit('quickGarage');
        if (code === 'Digit1') this._emit('weapon1');
        if (code === 'Digit2') this._emit('weapon2');
        if (code === 'Digit3') this._emit('weapon3');
        if (code === 'Digit4') this._emit('weapon4');
        if (code === 'Digit5') this._emit('weapon5');
        if (code === 'Digit6' || code === 'Digit0') this._emit('holster');
        if (code === 'KeyB') this._emit('weaponCycle');
        if (code === 'Tab') this._emit('aimToggle');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('blur', () => {
      this.keys = {};
      Object.keys(this.touch).forEach((k) => { this.touch[k] = false; });
    });
  }

  _bindTouch() {
    const mapBtn = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      const start = (e) => {
        e.preventDefault();
        this.touch[key] = true;
        el.classList.add('pressed');
      };
      const end = (e) => {
        e.preventDefault();
        this.touch[key] = false;
        el.classList.remove('pressed');
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('pointerleave', end);
    };

    mapBtn('touch-left', 'left');
    mapBtn('touch-right', 'right');
    mapBtn('touch-gas', 'gas');
    mapBtn('touch-brake', 'brake');
    mapBtn('touch-drift', 'drift');
    mapBtn('touch-nitro', 'nitro');
    mapBtn('flight-climb', 'climb');
    mapBtn('flight-descend', 'descend');
    mapBtn('touch-fire', 'fire');
    mapBtn('touch-jump', 'jump');
    const weaponBtn = document.getElementById('touch-weapon');
    if (weaponBtn) weaponBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); this._emit('weaponCycle'); });

    const hornBtn = document.getElementById('touch-horn');
    if (hornBtn) hornBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); this._emit('horn'); });
    const camBtn = document.getElementById('touch-cam');
    if (camBtn) camBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); this._emit('camera'); });
    const enterBtn = document.getElementById('touch-enter');
    if (enterBtn) enterBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); this._emit('enterExit'); });

    // 360° Virtual Analog Joystick (pointer-captured, zero lag GPU transform)
    const pad = document.getElementById('touch-joystick');
    const knob = document.getElementById('touch-joy-knob');
    if (pad && knob) {
      const maxR = 42;
      const resetJoy = () => {
        this.joy.active = false;
        this.joy.id = null;
        this.joy.x = 0;
        this.joy.y = 0;
        this.joy.mag = 0;
        this.joy.sprint = false;
        knob.style.transform = 'translate3d(0px, 0px, 0px)';
        pad.classList.remove('active', 'sprinting');
      };
      const updateJoy = (clientX, clientY) => {
        const rect = pad.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(maxR, dist);
        const angle = Math.atan2(dy, dx);
        const ox = Math.cos(angle) * clamped;
        const oy = Math.sin(angle) * clamped;
        knob.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0px)`;
        const mag = clamped / maxR;
        // Map screen coords -> character controls: forward = -dy, left strafe = -dx
        this.joy.x = dist > 2 ? (-dx / dist) * mag : 0;
        this.joy.y = dist > 2 ? (-dy / dist) * mag : 0;
        this.joy.mag = mag;
        this.joy.sprint = mag > 0.82;
        pad.classList.toggle('sprinting', this.joy.sprint);
      };
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.joy.active = true;
        this.joy.id = e.pointerId;
        try { pad.setPointerCapture(e.pointerId); } catch {}
        pad.classList.add('active');
        updateJoy(e.clientX, e.clientY);
      });
      pad.addEventListener('pointermove', (e) => {
        if (!this.joy.active || e.pointerId !== this.joy.id) return;
        e.preventDefault();
        updateJoy(e.clientX, e.clientY);
      });
      const endJoy = (e) => {
        if (e.pointerId !== this.joy.id) return;
        resetJoy();
      };
      pad.addEventListener('pointerup', endJoy);
      pad.addEventListener('pointercancel', endJoy);
    }
  }

  _bindMouseOrbit() {
    const container = document.getElementById('game-container');
    if (!container) return;
    container.addEventListener('contextmenu', (e) => e.preventDefault());
    container.addEventListener('pointerdown', (e) => {
      if (e.button === 0 && this.mouseFireEnabled) {
        this.mouseFire = true;
        return;
      }
      if (e.button === 2 && this.mouseFireEnabled) {
        this.mouseAim = true;
      }
      if (e.button !== 0 && e.button !== 2) return;
      this.isDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.orbitYaw -= dx * 0.0065;
      this.orbitPitch = Math.max(0.04, Math.min(0.95, this.orbitPitch + dy * 0.005));
      this.lastOrbitTime = performance.now();
    });
    window.addEventListener('pointerup', (e) => {
      this.isDragging = false;
      if (e.button === 0) this.mouseFire = false;
      if (e.button === 2) this.mouseAim = false;
    });
    window.addEventListener('pointercancel', () => { this.isDragging = false; this.mouseFire = false; this.mouseAim = false; });
  }

  getControls() {
    const up = this.keys['KeyW'] || this.keys['ArrowUp'] || this.touch.gas;
    const down = this.keys['KeyS'] || this.keys['ArrowDown'] || this.touch.brake;
    const left = this.keys['KeyA'] || this.keys['ArrowLeft'] || this.touch.left;
    const right = this.keys['KeyD'] || this.keys['ArrowRight'] || this.touch.right;
    const handbrake = this.keys['Space'] || this.touch.drift || this.touch.jump;
    const sprint = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.joy.sprint);
    const walk = !!(this.keys['AltLeft'] || this.keys['AltRight'] || this.keys['KeyZ']);
    const climb = !!(this.keys['Space'] || this.touch.climb || this.touch.jump);
    const descend = !!(this.keys['KeyQ'] || this.keys['ControlLeft'] || this.keys['ControlRight'] || this.keys['KeyX'] || this.touch.descend);
    const nitro = !!(this.keys['KeyN'] || sprint || this.touch.nitro);

    return {
      throttle: up ? 1 : 0,
      brake: down ? 1 : 0,
      steer: (left ? 1 : 0) - (right ? 1 : 0),
      joyX: this.joy.x,
      joyY: this.joy.y,
      joyMag: this.joy.mag,
      handbrake: !!handbrake,
      sprint,
      walk,
      climb,
      descend,
      nitro,
      fire: !!(this.keys['KeyJ'] || this.touch.fire || this.mouseFire),
      kick: !!(this.keys['KeyU']),
      guard: !!(this.keys['KeyI'] || this.mouseAim),
      aim: !!this.mouseAim,
    };
  }
}
