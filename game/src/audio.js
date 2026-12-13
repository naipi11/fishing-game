// audio.js — every sound in Lantern Tide is synthesised with WebAudio:
// harbour waves, the cast whoosh, the bite bell, reel clicks under tension,
// the splash of a landed fish and the coin chime of a sale. No audio files.

export class LanternAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientStarted = false;
  }

  // Browsers only allow audio after a gesture; main.js calls this on the
  // first press, and every method below is safe before that.
  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      this.startHarbourWaves();
    } catch (err) {
      this.ctx = null;
    }
  }

  toggleMuted() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noiseBurst(seconds, filterFreq, volume, delay = 0, type = 'bandpass') {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t0);
  }

  // Slow filtered noise, breathing like water against the pier posts.
  startHarbourWaves() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;
    const length = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
      data[i] = last * 3.2;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(gain.gain);
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    lfo.start();
  }

  castWhoosh() { this.noiseBurst(0.45, 900, 0.16); this.tone(320, 90, 0.4, 'sine', 0.05); }
  bobberPlop() { this.tone(420, 140, 0.16, 'sine', 0.18); this.noiseBurst(0.18, 1400, 0.08); }
  nibbleTick() { this.tone(880, 760, 0.07, 'triangle', 0.06); }
  biteBell() {
    this.tone(1560, 1540, 0.5, 'sine', 0.22);
    this.tone(2340, 2300, 0.35, 'sine', 0.10);
    this.noiseBurst(0.3, 1800, 0.14);
  }
  hookSet() { this.tone(240, 520, 0.14, 'triangle', 0.16); this.noiseBurst(0.25, 1200, 0.12); }
  reelClick() { this.noiseBurst(0.03, 2600, 0.05); }
  surgeStrain() { this.tone(90, 60, 0.5, 'sawtooth', 0.05); }
  lineSnap() { this.noiseBurst(0.12, 3200, 0.22); this.tone(900, 120, 0.3, 'square', 0.06); }
  fishEscaped() { this.tone(520, 210, 0.45, 'triangle', 0.12); this.noiseBurst(0.35, 1000, 0.10); }
  catchFanfare(stars) {
    const base = 523 + stars * 40;
    [0, 4, 7, 12].forEach((step, i) => {
      this.tone(base * Math.pow(2, step / 12), base * Math.pow(2, step / 12), 0.42, 'triangle', 0.16, i * 0.11);
    });
    this.noiseBurst(0.4, 1500, 0.10);
  }
  coinChime() {
    this.tone(1320, 1320, 0.12, 'sine', 0.14);
    this.tone(1760, 1760, 0.28, 'sine', 0.14, 0.09);
  }
  buyThunk() { this.tone(180, 90, 0.18, 'triangle', 0.18); this.coinChime(); }
  uiTap() { this.tone(660, 620, 0.06, 'triangle', 0.07); }
}
