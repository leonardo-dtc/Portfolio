// Everything you hear is made here, and nothing plays until sound is turned on.
export class Sound {
  on = false;
  toggle(v) { this.on = v; if (v && !this.c) this.build(); if (this.c) { v ? this.c.resume() : 0; this.out.gain.setTargetAtTime(v ? .8 : 0, this.c.currentTime, .06); } }
  build() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(); this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination);
    const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.hum = c.createGain(); this.hum.gain.value = 0; this.hum.connect(this.out); for (const [f, g] of [[60, .05], [120, .03], [180, .008], [7800, .0012]]) { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = f; a.gain.value = g; o.connect(a).connect(this.hum); o.start(); }
    const w = c.createBufferSource(), f = this.airF = c.createBiquadFilter(); w.buffer = n; w.loop = true; f.type = 'lowpass'; f.frequency.value = 500; this.air = c.createGain(); this.air.gain.value = 0; w.connect(f).connect(this.air).connect(this.out); w.start();
  }
  get live() { return this.on && this.c; }
  burst(f, q, len, g, type = 'bandpass') { if (!this.live) return; const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(), t = c.currentTime; s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(a).connect(this.out); s.start(t, Math.random() * 1.5, len + .05); }
  tone(f, to, len, g, type = 'sine', wait = 0) { if (!this.live) return; const c = this.c, o = c.createOscillator(), a = c.createGain(), t = c.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + Math.min(.02, len * .2)); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(a).connect(this.out); o.start(t); o.stop(t + len + .05); }
  down() { this.burst(2600, 2, .03, .5); this.tone(190, 90, .06, .25); } up() { this.burst(3800, 3, .02, .2); }
  tick() { this.tone(1300, 1200, .03, .06, 'square'); } bad() { this.tone(150, 110, .2, .16, 'square'); }
  lid(open) { this.burst(open ? 900 : 500, 1, .12, .7); this.tone(open ? 120 : 90, 60, .16, .4); }
  tubeOn(v) { if (this.c) this.hum.gain.setTargetAtTime(v ? 1 : 0, this.c.currentTime, .4); }
  swell() { [110, 164.8, 220, 329.6].forEach((f, i) => this.tone(f * .98, f, 3.2 - i * .3, .09, 'triangle', i * .16)); for (let i = 0; i < 9; i++) this.tone(900 + i * 130, 880 + i * 130, .5, .025, 'sine', .3 + i * .09); }
  shut() { this.tone(330, 80, 1, .12, 'triangle'); } pass() { this.burst(500, .6, 1.2, .5, 'lowpass'); this.tone(220, 440, 1.1, .1, 'triangle'); }
  place(gain = 0, freq = 500) { if (!this.c) return; this.air.gain.setTargetAtTime(gain, this.c.currentTime, .5); this.airF.frequency.setTargetAtTime(freq, this.c.currentTime, .5); }
  cut(h = .5) { this.burst(1800, 1.2, .16, .5); this.tone(260 + h * 520, 90, .34, .16, 'sawtooth'); }
  wake() { [523, 659, 784].forEach((f, i) => this.tone(f, f, .5, .05, 'triangle', i * .11)); }
  snap() { this.burst(2200, 1.5, .5, .5); this.tone(420, 60, 1.1, .14, 'sawtooth'); } creak(k) { this.tone(110 + k * 40, 150 + k * 60, .3, .05, 'sawtooth'); }
  burn() { this.burst(900, .4, 1.8, .9, 'lowpass'); this.tone(900, 30, 1.4, .2, 'sawtooth'); if (this.c) this.hum.gain.setTargetAtTime(0, this.c.currentTime, .05); }
  bloom(v = 1) { [73.4, 110, 146.8, 220, 277.2, 329.6, 440].forEach((f, i) => this.tone(f * .995, f, 9 - i * .6, (.075 - i * .006) * v, i < 3 ? 'triangle' : 'sine', i * .42)); for (let i = 0; i < 16; i++) this.tone(880 * [1, 1.125, 1.25, 1.5][i * 7 % 4], 880, 1.1, .012 * v, 'sine', 1.4 + i * .28); }
  boom(g = .7) { this.burst(120, .5, 2.6, g, 'lowpass'); this.tone(60, 28, 1.8, g * .7); }
}
