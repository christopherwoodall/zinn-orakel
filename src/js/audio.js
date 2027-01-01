// ZINN-ORAKEL 2000 — der Klang. Everything synthesized, nothing loaded.
// WebAudio graph: one master gain, unlocked on first user gesture.
// The Ländler loop: 3/4 oom-pah, ~76 bpm, D minor, zither via Karplus-Strong.

const LS_MUTE = 'zinn-orakel-muted';

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.music = null;      // music bus
    this.sfx = null;        // sfx bus
    this.muted = localStorage.getItem(LS_MUTE) === '1';
    this._waltzTimer = null;
    this._crackleTimer = null;
    this._nextBeat = 0;
    this._bar = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.music = this.ctx.createGain(); this.music.gain.value = 0.4; this.music.connect(this.master);
    this.sfx = this.ctx.createGain();   this.sfx.gain.value = 0.8;    this.sfx.connect(this.master);
    this._noiseBuf = this._makeNoise(2.0);
    this._pluckBufs = {};
    this.startWaltz();
  }

  get on() { return !!this.ctx; }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem(LS_MUTE, m ? '1' : '0');
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
  }

  _makeNoise(sec) {
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sec * sr, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // Karplus-Strong pluck -> sounds like a Zither. Cached per freq.
  _pluck(freq) {
    const key = Math.round(freq);
    if (!this._pluckBufs[key]) {
      const sr = this.ctx.sampleRate;
      const N = Math.round(sr / freq);
      const dur = 1.1, len = Math.floor(sr * dur);
      const buf = this.ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      const ring = new Float32Array(N);
      for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
      let idx = 0;
      for (let i = 0; i < len; i++) {
        const cur = ring[idx], next = ring[(idx + 1) % N];
        const v = 0.996 * 0.5 * (cur + next);
        d[i] = cur;
        ring[idx] = v;
        idx = (idx + 1) % N;
      }
      // fade tail
      for (let i = len - 2000; i < len; i++) d[i] *= (len - i) / 2000;
      this._pluckBufs[key] = buf;
    }
    return this._pluckBufs[key];
  }

  _playBuf(buf, dest, when, gain, dur) {
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(g); g.connect(dest);
    src.start(when);
    if (dur) src.stop(when + dur);
    return src;
  }

  _tone(freq, dest, when, dur, gain, type = 'sine', attack = 0.005) {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(dest);
    o.start(when); o.stop(when + dur + 0.05);
    return o;
  }

  _noise(dest, when, dur, gain, filterType, freq, q = 1) {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + dur * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(when); src.stop(when + dur + 0.1);
    return { src, g, f };
  }

  // ---------- Der Dreivierteltakt ----------
  startWaltz() {
    if (this._waltzTimer) return;
    this._nextBeat = this.ctx.currentTime + 0.1;
    this._bar = 0;
    const beat = 60 / 88; // bouncier party tempo
    const tick = () => {
      if (!this.ctx) return;
      while (this._nextBeat < this.ctx.currentTime + 0.25) {
        this._scheduleBar(this._nextBeat, beat);
        this._nextBeat += beat * 3;
        this._bar++;
      }
      this._waltzTimer = setTimeout(tick, 120);
    };
    tick();
  }

  // chords: Dm, Bb, F, A(7) — one bar (3 beats) each, loop
  _scheduleBar(t0, beat) {
    const bars = [
      { bass: 73.42, chord: [220.0, 261.63] }, // Dm: D2, A3 C4
      { bass: 58.27, chord: [233.08, 293.66] }, // Bb: Bb1, Bb3 D4
      { bass: 43.65, chord: [174.61, 220.0] }, // F: F1, F3 A3
      { bass: 55.0,  chord: [220.0, 277.18] }, // A(7): A1, A3 C#4
    ];
    const bar = bars[this._bar % 4];
    // oom (beat 1): tuba-ish
    this._tone(bar.bass, this.music, t0, beat * 1.6, 0.5, 'sine', 0.02);
    this._tone(bar.bass * 2, this.music, t0, beat * 0.8, 0.08, 'triangle', 0.01);
    // pah-pah (beats 2,3): soft clarinet-ish chord stabs
    for (const b of [1, 2]) {
      const t = t0 + b * beat;
      for (const f of bar.chord) this._tone(f, this.music, t, beat * 0.5, 0.045, 'triangle', 0.01);
    }
    // melody: zither plucks on a simple D-minor Ländler pattern
    const D4 = 293.66, F4 = 349.23, G4 = 392.0, A4 = 440.0, C5 = 523.25, D5 = 587.33, E5 = 659.26, F5 = 698.46, A5 = 880.0;
    const patterns = [
      [D5, A4, F4], [D5, E5, F5], [C5, A4, F4], [C5, E5, C5],
      [D5, A4, F4], [F5, D5, A4], [A4, C5, D5], [E5, C5, A4],
    ];
    const pat = patterns[this._bar % patterns.length];
    for (let i = 0; i < 3; i++) {
      this._playBuf(this._pluck(pat[i]), this.music, t0 + i * beat, 0.16);
    }
  }

  duckMusic(level, time = 0.4) {
    if (this.music) this.music.gain.setTargetAtTime(level, this.ctx.currentTime, time);
  }

  // ---------- SFX ----------
  // crackle: one filtered pop; call repeatedly while heating (rate ~ temperature)
  crackle() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(this.sfx, t, 0.03 + Math.random() * 0.05, 0.05 + Math.random() * 0.12, 'bandpass', 900 + Math.random() * 2200, 2);
  }

  // low rumble while the figure wobbles toward melting
  wobble(intensity) {
    if (!this.ctx) return;
    if (!this._wobbleOsc) {
      this._wobbleOsc = this.ctx.createOscillator();
      this._wobbleGain = this.ctx.createGain();
      this._wobbleGain.gain.value = 0;
      this._wobbleOsc.type = 'sine';
      this._wobbleOsc.frequency.value = 47;
      this._wobbleOsc.connect(this._wobbleGain);
      this._wobbleGain.connect(this.sfx);
      this._wobbleOsc.start();
    }
    this._wobbleGain.gain.setTargetAtTime(0.11 * intensity, this.ctx.currentTime, 0.15);
    this._wobbleOsc.frequency.setTargetAtTime(47 + 30 * intensity, this.ctx.currentTime, 0.2);
  }

  gloop() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(140 + Math.random() * 80, this.sfx, t, 0.22, 0.12, 'sine', 0.005);
    this._tone(65, this.sfx, t, 0.18, 0.1, 'sine', 0.005);
  }

  meltBurst() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(110, this.sfx, t, 0.6, 0.2, 'sine', 0.02);
    this._tone(220, this.sfx, t + 0.03, 0.5, 0.1, 'triangle', 0.02);
    this._noise(this.sfx, t, 0.5, 0.08, 'lowpass', 600, 1);
  }

  // pour: sustained sizzle for the given seconds
  pour(dur) {
    if (!this.ctx || this._pouring) return;
    this._pouring = true;
    const t = this.ctx.currentTime;
    this._pourNoise = this._noise(this.sfx, t, dur, 0.16, 'bandpass', 4200, 0.8);
    this._pourHiss = this._noise(this.sfx, t, dur, 0.06, 'highpass', 6000, 1);
    // bubbles
    const bubble = () => {
      if (!this._pouring) return;
      this._tone(300 + Math.random() * 700, this.sfx, this.ctx.currentTime, 0.08, 0.05, 'sine', 0.002);
      setTimeout(bubble, 90 + Math.random() * 220);
    };
    setTimeout(bubble, 120);
    setTimeout(() => { this._pouring = false; }, dur * 1000);
  }

  splash() {
    if (!this.ctx) return;
    this._noise(this.sfx, this.ctx.currentTime, 0.25, 0.22, 'bandpass', 900, 1.5);
    this._tone(90, this.sfx, this.ctx.currentTime, 0.3, 0.15, 'sine', 0.003);
  }

  // one metallic tink per particle freezing — pentatonic so cooling plays a melody
  ping(i, total) {
    if (!this.ctx) return;
    const pent = [587.33, 659.26, 783.99, 880.0, 1046.5]; // D E G A C
    const f = pent[i % pent.length] * (i % 7 === 6 ? 2 : 1);
    const t = this.ctx.currentTime;
    this._tone(f, this.sfx, t, 0.35, 0.07, 'sine', 0.001);
    this._tone(f * 2.76, this.sfx, t, 0.12, 0.015, 'sine', 0.001); // metallic partial
  }

  glitch() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(1200 + Math.random() * 1800, this.sfx, t, 0.04, 0.04, 'square', 0.001);
  }

  scanSweep() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(880, t + 1.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    o.connect(g); g.connect(this.sfx);
    o.start(t); o.stop(t + 1.4);
  }

  // the reveal: D-minor swell + sparkle arpeggio
  reveal() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const chord = [146.83, 220.0, 293.66, 349.23]; // D3 A3 D4 F4
    chord.forEach((f, i) => {
      this._tone(f, this.sfx, t + i * 0.03, 2.6, 0.14, i === 0 ? 'sawtooth' : 'triangle', 0.4);
    });
    const arp = [587.33, 698.46, 880.0, 1174.66];
    arp.forEach((f, i) => {
      this._playBuf(this._pluck(f), this.sfx, t + 0.6 + i * 0.11, 0.22);
    });
  }

  clack() {
    if (!this.ctx) return;
    this._noise(this.sfx, this.ctx.currentTime, 0.05, 0.18, 'bandpass', 1800, 3);
    this._tone(160, this.sfx, this.ctx.currentTime, 0.1, 0.12, 'square', 0.001);
  }

  plate() { // brass plate tap
    if (!this.ctx) return;
    this._noise(this.sfx, this.ctx.currentTime, 0.06, 0.08, 'highpass', 3000, 1);
    this._tone(520, this.sfx, this.ctx.currentTime, 0.12, 0.05, 'triangle', 0.001);
  }
}

export const audio = new AudioEngine();
