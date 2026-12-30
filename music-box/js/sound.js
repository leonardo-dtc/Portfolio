// Everything is made in the browser: three voices and one small wooden room.
let ac, out, wet, bus, on = true; const live = new Set();
export const now = () => ac ? ac.currentTime : 0, ready = () => !!ac;
export function wake() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); bus = ac.createGain(); out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 3; bus.connect(out).connect(ac.destination); bus.gain.value = on ? .9 : 0;
  const n = ac.sampleRate * 2.4 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate; l += (Math.random() * 2 - 1 - l) * (.75 * Math.exp(-t * 1.6) + .06); d[i] = l * Math.exp(-t * 2.7) * (t < .012 ? t / .012 : 1); } }
  const v = ac.createConvolver(); v.buffer = b; wet = ac.createGain(); wet.gain.value = .55; wet.connect(v).connect(bus);
}
export function mute(m) { on = !m; if (bus) bus.gain.setTargetAtTime(on ? .9 : 0, ac.currentTime, .03); }
// each partial: [times the note, loudness, seconds to die away]
const V = { box: { p: [[1, .5, 2.2], [2, .1, 1.1], [3.01, .085, .7], [5.42, .05, .28], [8.9, .02, .12]], a: .002, up: 12, g: .62, wet: .5 },
  piano: { p: [[1, .62, 2.8], [2, .17, 1.5], [3, .06, .9], [4.02, .025, .5]], a: .011, up: 0, g: .72, wet: .75, felt: 1 },
  glass: { p: [[1, .5, 1.5], [2.76, .13, .8], [5.4, .06, .35]], a: .003, up: 12, g: .6, wet: .85 } };
export function pluck(m, voice, at = 0, loud = 1) {
  if (!ac || live.size > 90) return; const v = V[voice], t = Math.max(at, ac.currentTime), up = v.up && m < 84 ? v.up : 0, f = 440 * 2 ** ((m + up - 69) / 12), g = ac.createGain(), pan = ac.createStereoPanner(), low = Math.min(1.5, Math.max(.7, 1.25 - (m - 48) / 90)); pan.pan.value = Math.max(-.6, Math.min(.6, (m - 66) / 38)); g.gain.value = v.g * loud * low * .42; g.connect(pan); pan.connect(bus); const w = ac.createGain(); w.gain.value = v.wet; pan.connect(w).connect(wet);
  let last; for (const [k, a, d] of v.p) { if (f * k > 16000) continue; const o = ac.createOscillator(), q = ac.createGain(), D = d * Math.min(1.6, Math.max(.45, 520 / f + .35)); o.frequency.value = f * k; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(a, t + v.a); q.gain.setTargetAtTime(0, t + v.a, D / 4.2); o.connect(q).connect(g); o.start(t); o.stop(t + D * 1.7); if (!last || D > last[1]) last = [o, D]; }
  if (v.felt) { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .05); q.gain.setValueAtTime(.09, t); q.gain.exponentialRampToValueAtTime(.0005, t + .07); o.connect(q).connect(g); o.start(t); o.stop(t + .09); }
  const key = {}; live.add(key); last[0].onended = () => { live.delete(key); pan.disconnect(); w.disconnect(); };
}
// the dial's own click: a tooth passing
export function click(k = 1) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(2100 * k, t); o.frequency.exponentialRampToValueAtTime(700 * k, t + .02); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0004, t + .03); o.connect(g).connect(bus); o.start(t); o.stop(t + .04); }
