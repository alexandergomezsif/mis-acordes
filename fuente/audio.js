// Sonido: metrónomo, base guía, afinador y reproductor con cambio de tono.
import { SoundTouch, SimpleFilter, WebAudioBufferSource, getWebAudioNode } from './vendor/soundtouch.js';
import { cuerda } from './guitarra.js';
import { notes, midiName } from './musica.js';
let ac;
export const ctx = () => { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); return ac; };
const hz = m => 440 * 2 ** ((m - 69) / 12);
function tone(f, t, d, v, type = 'triangle') {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
}
// Caja de la guitarra: resonancias del cuerpo y un limitador para que seis cuerdas juntas no saturen.
let caja; const hechas = new Map(); let sonando = [];
function cuerpo() {
  if (caja) return caja;
  caja = ac.createGain(); caja.gain.value = .34; let x = caja;
  for (const [type, f, q, g] of [['highpass', 65, .7, 0], ['peaking', 105, 2.2, 4], ['peaking', 205, 2.5, 3.5], ['peaking', 420, 1.6, -2], ['peaking', 2600, 1, 2.5], ['lowpass', 7500, .6, 0]]) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; x.connect(b); x = b; }
  const c = ac.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 8; c.attack.value = .002; c.release.value = .2;
  x.connect(c).connect(ac.destination); return caja;
}
function pulsada(m) {
  if (!hechas.has(m)) { const d = cuerda(m, ac.sampleRate), b = ac.createBuffer(1, d.length, ac.sampleRate); b.getChannelData(0).set(d); hechas.set(m, b); }
  return hechas.get(m);
}
// Toca las cuerdas de grave a aguda. Al volver a tocar, la mano apaga lo que venía sonando.
function toca(l, t, paso, v = 1) {
  const dest = cuerpo(), bs = l.map(pulsada); t ??= ac.currentTime + .03;
  for (const g of sonando) { g.gain.setValueAtTime(g.vol, t); g.gain.linearRampToValueAtTime(0, t + .06); }
  sonando = bs.map((b, i) => {
    const s = ac.createBufferSource(), g = ac.createGain(), k = g.vol = v * (1 - i * .035);
    s.buffer = b; g.gain.value = k; s.connect(g).connect(dest); s.start(t + i * paso); s.onended = () => g.disconnect(); return g;
  });
}
export const rasgueo = l => { ctx(); toca(l, null, .032); };
export const ref = m => { ctx(); toca([m], null, 0, 1.6); };

// Motor de ritmo. get() entrega { bpm, n, seq } en cada pulso, así los cambios se oyen al instante.
export class Motor {
  constructor(get, onBeat, onState) { Object.assign(this, { get, onBeat, onState, base: false, click: false, on: false, beat: 0 }); }
  set(k, v) {
    this[k] = v;
    const want = this.base || this.click;
    if (want && !this.on) { ctx(); this.on = true; this.beat = 0; this.next = ac.currentTime + .1; this.t = setInterval(() => this.tick(), 25); }
    if (k === 'base' && v) { const { cp, cuenta } = this.get(); this.beat = cuenta ? -cp : 0; }
    if (!want && this.on) { this.on = false; clearInterval(this.t); }
    if (k === 'base' && !v) toca([], null, 0);
    this.onState();
  }
  tick() {
    if (this.next < ac.currentTime - .3) this.next = ac.currentTime + .05;
    while (this.next < ac.currentTime + .12) {
      const { bpm, n, seq, voz, cp = 4, pa = cp } = this.get(), b = this.beat++, t = this.next;
      let el = null;
      // Los pulsos negativos son la cuenta de entrada.
      const pos = ((b % cp) + cp) % cp;
      if (this.click || b < 0) tone(!pos ? 1400 : cp === 6 && pos === 3 ? 1100 : 900, t, .05, .2, 'square');
      if (this.base && b >= 0 && b % pa === 0 && seq.length) {
        el = seq[(b / pa) % seq.length];
        const c = notes(el.dataset.c, n), l = voz?.(el.dataset.c);
        if (l?.length || c) toca(l?.length ? l : [c.bass, ...c.notes], t, .022, .85);
      }
      setTimeout(() => this.on && this.onBeat(pos, el), Math.max(0, (t - ac.currentTime) * 1000));
      this.next += 60 / bpm;
    }
  }
}

// Detección de altura (método YIN). Devuelve Hz, o null si no hay una nota clara.
export function detect(x, sr) {
  const W = Math.min(2048, x.length >> 1), max = Math.min(W, Math.floor(sr / 60)), min = Math.floor(sr / 1000);
  let e = 0;
  for (let i = 0; i < W; i++) e += x[i] * x[i];
  if (Math.sqrt(e / W) < .006) return null;
  const d = new Float32Array(max + 1);
  let sum = 0; d[0] = 1;
  for (let t = 1; t <= max; t++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const k = x[i] - x[i + t]; s += k * k; }
    sum += s; d[t] = s * t / (sum || 1);
  }
  for (let t = min; t < max; t++) if (d[t] < .15) {
    while (t + 1 < max && d[t + 1] < d[t]) t++;
    const a = d[t - 1], b = d[t], c = d[t + 1], q = a + c - 2 * b;
    return sr / (t + (q ? (a - c) / (2 * q) : 0));
  }
  return null;
}
export class Afinador {
  constructor(cb) { this.cb = cb; }
  async start() {
    ctx();
    this.st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    this.src = ac.createMediaStreamSource(this.st); this.an = ac.createAnalyser(); this.an.fftSize = 4096; this.src.connect(this.an);
    const b = new Float32Array(4096), h = [];
    this.t = setInterval(() => {
      this.an.getFloatTimeDomainData(b);
      const f = detect(b, ac.sampleRate);
      if (!f) { h.length = 0; return this.cb(null); }
      h.push(f); if (h.length > 5) h.shift();
      const m = 69 + 12 * Math.log2([...h].sort((a, b) => a - b)[h.length >> 1] / 440), r = Math.round(m);
      this.cb({ midi: r, name: midiName(r), cents: Math.round((m - r) * 100) });
    }, 90);
  }
  stop() { clearInterval(this.t); this.st?.getTracks().forEach(t => t.stop()); this.src?.disconnect(); this.st = null; }
  get on() { return !!this.st; }
}

// Reproductor de archivos propios: tono y velocidad por separado, con repetición A-B.
export class Pista {
  constructor(onTime) { this.onTime = onTime; this.semi = 0; this.vel = 1; this.a = this.b = null; this.playing = false; this.dur = 0; }
  async load(blob) {
    this.stop(); this.dur = 0; this.a = this.b = null;
    const buf = await ctx().decodeAudioData(await blob.arrayBuffer());
    this.st = new SoundTouch(); this.f = new SimpleFilter(new WebAudioBufferSource(buf), this.st, () => this.end());
    this.dur = buf.duration; this.len = buf.length; this.sr = buf.sampleRate; this.apply();
  }
  apply() { if (this.st) { this.st.tempo = this.vel; this.st.pitchSemitones = this.semi; } }
  get time() { return this.f ? this.f.sourcePosition / this.sr : 0; }
  seek(s) { if (this.f) { this.f.sourcePosition = Math.max(0, Math.min(this.len - 1, Math.round(s * this.sr))); this.onTime(); } }
  end() { if (this.a != null && this.b == null) this.seek(this.a); else { this.stop(); this.seek(0); } }
  play() {
    if (!this.f || this.playing) return;
    ctx(); this.playing = true;
    this.node = getWebAudioNode(ac, this.f, () => { if (this.b != null && this.time >= this.b) this.f.sourcePosition = Math.round(this.a * this.sr); }, 4096);
    this.node.connect(ac.destination); this.t = setInterval(this.onTime, 200); this.onTime();
  }
  stop() { if (this.playing) { this.playing = false; this.node.disconnect(); this.node.onaudioprocess = null; clearInterval(this.t); } this.onTime(); }
  clear() { this.stop(); this.f = this.st = null; this.dur = 0; this.a = this.b = null; this.onTime(); }
}
