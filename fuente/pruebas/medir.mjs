// Mide afinación, caída y brillo de una cuerda sintetizada.
const amp = (x, sr, f, i0, n) => { let c = 0, s = 0; for (let i = 0; i < n; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * f * i / sr; c += w * x[i0 + i] * Math.cos(p); s += w * x[i0 + i] * Math.sin(p); } return Math.hypot(c, s) / n; };
export function mezcla(x, sr, f) {
  const n = Math.floor(sr * .8), i0 = Math.floor(sr * .1); let mejor = 0, cents = 0;
  for (let c = -30; c <= 30; c += .5) { const v = amp(x, sr, f * 2 ** (c / 1200), i0, n); if (v > mejor) { mejor = v; cents = c; } }
  const arm = t => [1, 2, 3, 4, 5, 6, 8, 10].filter(h => h * f < sr * .4).map(h => amp(x, sr, h * f * 2 ** (cents / 1200), Math.floor(sr * t), Math.floor(sr * .2)));
  const br = v => v.slice(2).reduce((p, q) => p + q * q, 0) / v.reduce((p, q) => p + q * q, 0), rms = t => { let s = 0; const k = Math.floor(sr * t), l = Math.floor(sr * .2); for (let i = 0; i < l; i++) s += x[k + i] ** 2; return Math.sqrt(s / l); };
  let pico = 0; for (const v of x) pico = Math.max(pico, Math.abs(v));
  return { cents, pico, e0: rms(.05), e1: rms(1), e2: rms(2), brillo0: br(arm(.02)), brillo2: br(arm(1.5)) };
}
