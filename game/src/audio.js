// WebAudio-only engine, wind and musical feedback. Audio starts after a user gesture.
export class FlightAudio {
  constructor() { this.context = null; this.muted = false; this.lastStall = 0; }

  async start() {
    if (!this.context) {
      this.context = new AudioContext();
      const c = this.context;
      this.master = c.createGain(); this.master.gain.value = 0.18; this.master.connect(c.destination);
      this.engine = c.createOscillator(); this.engine.type = 'sawtooth';
      this.engineFilter = c.createBiquadFilter(); this.engineFilter.type = 'lowpass';
      this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
      this.engine.connect(this.engineFilter).connect(this.engineGain).connect(this.master); this.engine.start();
      this.bass = c.createOscillator(); this.bass.type = 'sine';
      this.bassGain = c.createGain(); this.bassGain.gain.value = 0;
      this.bass.connect(this.bassGain).connect(this.master); this.bass.start();
      const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const channel = buffer.getChannelData(0);
      let value = 0;
      for (let i = 0; i < channel.length; i++) { value = (value + (Math.random() * 2 - 1) * 0.08) / 1.04; channel[i] = value * 5; }
      const wind = c.createBufferSource(); wind.buffer = buffer; wind.loop = true;
      this.windGain = c.createGain(); this.windGain.gain.value = 0;
      wind.connect(this.windGain).connect(this.master); wind.start();
    }
    await this.context.resume();
  }

  tone(frequency, delay, duration, volume = 0.25, type = 'sine') {
    if (!this.context || this.muted) return;
    const c = this.context, at = c.currentTime + delay;
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = type; osc.frequency.setValueAtTime(frequency, at);
    gain.gain.setValueAtTime(0.001, at); gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
    osc.connect(gain).connect(this.master); osc.start(at); osc.stop(at + duration + 0.02);
  }

  event(name) {
    if (name === 'ring') [660, 880, 1320].forEach((f, i) => this.tone(f, i * 0.08, 0.35));
    if (name === 'touchdown') this.tone(63, 0, 0.32, 0.65, 'triangle');
    if (name === 'crash') [70, 49, 31].forEach((f, i) => this.tone(f, i * 0.12, 0.7, 0.6, 'sawtooth'));
    if (name === 'complete') [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.15, 0.7, 0.3));
  }

  update(flight) {
    if (!this.context) return;
    const c = this.context, t = c.currentTime;
    const active = flight.mode === 'play' && !this.muted;
    this.engine.frequency.setTargetAtTime(32 + flight.throttle * 65, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(150 + flight.throttle * 480, t, 0.1);
    this.engineGain.gain.setTargetAtTime(active ? 0.1 + flight.throttle * 0.22 : 0, t, 0.15);
    this.bass.frequency.setTargetAtTime(28 + flight.throttle * 35, t, 0.1);
    this.bassGain.gain.setTargetAtTime(active ? 0.2 : 0, t, 0.15);
    this.windGain.gain.setTargetAtTime(active ? flight.speed / 100 * 0.25 : 0, t, 0.2);
    if (active && flight.stall && t - this.lastStall > 0.8) { this.tone(790, 0, 0.2, 0.17, 'square'); this.lastStall = t; }
  }
}
