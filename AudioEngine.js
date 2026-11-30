class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambienceGain = null;
    this.sfxGain = null;
    this.ambienceNodes = [];
    this.muted = false;
    this.volume = 0.72;
    this.initialized = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.24;
    this.ambienceGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.85;
    this.sfxGain.connect(this.masterGain);

    this.initialized = true;
    this.startAmbience();
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  startAmbience() {
    if (!this.ctx || this.ambienceNodes.length > 0) return;

    // Deep subterranean reactor rumble
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 42;

    const filter1 = this.ctx.createBiquadFilter();
    filter1.type = 'lowpass';
    filter1.frequency.value = 95;

    const g1 = this.ctx.createGain();
    g1.gain.value = 0.38;

    osc1.connect(filter1);
    filter1.connect(g1);
    g1.connect(this.ambienceGain);
    osc1.start();

    // Eerie harmonic pad
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 84.5;

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain);
    lfoGain.connect(filter1.frequency);
    lfo.start();

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.14;
    osc2.connect(filter1);
    osc2.connect(g2);
    g2.connect(this.ambienceGain);
    osc2.start();

    // Subtle filtered ventilation air noise
    const bufSize = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const airFilter = this.ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 340;
    airFilter.Q.value = 1.6;

    const airGain = this.ctx.createGain();
    airGain.gain.value = 0.08;

    noiseSrc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(this.ambienceGain);
    noiseSrc.start();

    this.ambienceNodes = [osc1, osc2, lfo, noiseSrc];
  }

  _noiseBurst(duration, filterFreq, filterType = 'bandpass', gainVal = 0.25) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const out = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      out[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration);
  }

  playWeaponFire(weaponId) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (weaponId === 'pulse') {
      // Punchy plasma-kinetic rifle crack
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.12);

      this._noiseBurst(0.08, 1800, 'highpass', 0.24);
    } else if (weaponId === 'arc') {
      // High-voltage EMP snap
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1450, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.15);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);

      this._noiseBurst(0.09, 3200, 'bandpass', 0.2);
    } else if (weaponId === 'railgun') {
      // Heavy electromagnetic rail crack + sub boom
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.45);

      const sub = this.ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(150, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 0.48);

      const g1 = this.ctx.createGain();
      g1.gain.setValueAtTime(0.42, now);
      g1.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      osc.connect(g1);
      sub.connect(g1);
      g1.connect(this.sfxGain);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.48);
      sub.stop(now + 0.48);

      this._noiseBurst(0.28, 1100, 'lowpass', 0.42);
    }
  }

  playEmptyClick() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.03);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playReload() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.25, 0.65].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(idx === 2 ? 560 : 320, now + offset);
      osc.frequency.exponentialRampToValueAtTime(idx === 2 ? 840 : 180, now + offset + 0.06);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.07);
    });
  }

  playFootstep(sprinting = false, crouched = false) {
    if (!this.ctx) return;
    const vol = crouched ? 0.05 : sprinting ? 0.16 : 0.1;
    const freq = crouched ? 180 : sprinting ? 320 : 240;
    this._noiseBurst(0.055, freq, 'lowpass', vol);
  }

  playHitMarker(crit = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(crit ? 1580 : 1080, now);
    osc.frequency.exponentialRampToValueAtTime(crit ? 2200 : 720, now + 0.05);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(crit ? 0.22 : 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playExplosion(heavy = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = heavy ? 0.85 : 0.45;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 110 : 160, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.55 : 0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur);

    this._noiseBurst(dur * 0.9, heavy ? 420 : 680, 'lowpass', heavy ? 0.48 : 0.32);
  }

  playEnemyFire(isBoss = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isBoss ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(isBoss ? 320 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(isBoss ? 75 : 140, now + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isBoss ? 0.22 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playPlayerDamage() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.2);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
    this._noiseBurst(0.14, 700, 'lowpass', 0.22);
  }

  playDoorSlide() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this._noiseBurst(0.45, 950, 'bandpass', 0.18);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.linearRampToValueAtTime(80, now + 0.45);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  playPickup(type = 'ammo') {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = type === 'clue' ? [523, 659, 784] : type === 'weapon' ? [330, 494, 659, 987] : [440, 660];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.15);
    });
  }

  playUiBeep(type = 'click') {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type === 'error' ? 'sawtooth' : 'sine';
    if (type === 'error') {
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(160, now + 0.09);
    } else if (type === 'success') {
      osc.frequency.setValueAtTime(587, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
    } else {
      osc.frequency.setValueAtTime(760, now);
    }
    const dur = type === 'click' ? 0.05 : 0.22;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur);
  }

  playAlarm() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.42;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(540, t);
      osc.frequency.linearRampToValueAtTime(310, t + 0.34);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.36);
    }
  }
}

export const audioEngine = new AudioEngine();
