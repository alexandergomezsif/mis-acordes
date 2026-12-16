// Cuerda de guitarra por modelo físico (Karplus-Strong extendido): una onda pulsada da vueltas por la cuerda
// y en cada vuelta pierde fuerza, primero en los agudos. Sin grabaciones: pesa poco y funciona sin internet.
export function cuerda(midi, sr, seg = 4) {
  const f0 = 440 * 2 ** ((midi - 69) / 12), o = new Float32Array(Math.ceil(sr * seg));
  let z = 7919 * (midi + 1) >>> 0;
  const azar = () => (z = Math.imul(z, 1664525) + 1013904223 >>> 0) / 2 ** 31 - 1;
  // La cuerda vibra en dos planos casi iguales; la suma da el batido leve de una cuerda real.
  for (const [cents, vol, dura] of [[0, .75, 1], [.8, .35, 1.7]]) {
    const f = f0 * 2 ** (cents / 1200), T = sr / f, T60 = dura * 6.5 * (110 / f0) ** .45, g = 10 ** (-3 / (f * T60));
    const k = Math.min(.25, .25 * (82 / f0) ** .55), s = (1 - Math.sqrt(1 - 4 * k)) / 2, w = 2 * Math.PI / T;
    const filtro = Math.atan2(s * Math.sin(w), 1 - s + s * Math.cos(w)) / w; // retardo del filtro en la fundamental
    let N = Math.floor(T - filtro - .3); const d = T - filtro - N, c = Math.sin((1 - d) * w / 2) / Math.sin((1 + d) * w / 2);
    const b = new Float32Array(N), H = Math.min(60, Math.floor(Math.min(9000, sr * .42) / f0));
    // Punto de pulsación cerca de la boca: define qué armónicos suenan.
    for (let h = 1; h <= H; h++) { const a = Math.sin(Math.PI * h * .17) / h ** .9 / (1 + (h * f0 / 3800) ** 2), p = azar() * .9; for (let i = 0; i < N; i++) b[i] += a * Math.sin(2 * Math.PI * h * i / N + p); }
    let x1 = 0, ax = 0, ay = 0;
    for (let i = 0, j = 0; i < o.length; i++) {
      const x = b[j], l = g * ((1 - s) * x + s * x1), y = c * l + ax - c * ay;
      x1 = x; ax = l; ay = y; b[j] = y; o[i] += vol * x; if (++j === N) j = 0;
    }
  }
  // Roce de la uña o la púa: un chasquido de pocos milisegundos.
  let r = 0; for (let i = 0, n = sr * .012; i < n; i++) { r += .35 * (azar() - r); o[i] += r * .5 * (1 - i / n) ** 2; }
  let m = 0; for (const v of o) m = Math.max(m, Math.abs(v));
  const sube = sr * .0012, baja = sr * .35;
  for (let i = 0; i < o.length; i++) o[i] *= Math.min(1, i / sube, (o.length - i) / baja) / m;
  return o;
}
