// Teoría musical pura: grados, funciones, escalas, análisis de canciones y armado de una canción nueva.
// Sin acceso a la página, para poder probarla aparte. Los textos de la sección están en lecciones.js.
import { mod, pc, SH, FL, CH, KEYS, chord, chordsOf, secs, minor, root, esMenor, intervalos, shiftKey } from './musica.js';

// Grado -> [semitonos desde la casa, tipo de acorde, función, número de letra]. Función: 0 casa, 1 salida, 2 tensión.
export const MAYOR = { I: [0, '', 0, 0], ii: [2, 'm', 1, 1], iii: [4, 'm', 0, 2], IV: [5, '', 1, 3], V: [7, '', 2, 4], vi: [9, 'm', 0, 5], 'vii°': [11, '°', 2, 6], iv: [5, 'm', 1, 3], '♭III': [3, '', 0, 2], '♭VI': [8, '', 1, 5], '♭VII': [10, '', 1, 6], II: [2, '', 2, 1], III: [4, '', 2, 2], VI: [9, '', 2, 5] };
export const MENOR = { i: [0, 'm', 0, 0], 'ii°': [2, '°', 1, 1], III: [3, '', 0, 2], iv: [5, 'm', 1, 3], v: [7, 'm', 2, 4], V: [7, '', 2, 4], VI: [8, '', 1, 5], VII: [10, '', 2, 6], '♭II': [1, '', 1, 1], IV: [5, '', 1, 3], I: [0, '', 0, 0] };
export const FUNCION = ['casa', 'salida', 'tensión'];
const tabla = k => minor(k) ? MENOR : MAYOR, LETRAS = 'CDEFGAB';

// Escribe una nota con la letra que le corresponde en la tonalidad: en Do, el ♭VI es Ab y no G#.
export function nota(k, semi, letra) {
  const r = root(k), p = mod(pc(r) + semi), l = LETRAS[(LETRAS.indexOf(r[0]) + letra) % 7], d = mod(p - pc(l) + 6) - 6;
  return d === 0 ? l : d === 1 ? l + '#' : d === -1 ? l + 'b' : SH[p];
}
export function acorde(g, k) { const d = tabla(k)[g]; if (!d) throw new Error('Grado desconocido: ' + g); return nota(k, d[0], d[3]) + d[1]; }
export const funcion = (g, k) => tabla(k)[g][2];
export const acordes = (txt, k) => txt.split(' ').map(g => ({ g, c: acorde(g, k), f: funcion(g, k) }));
// Tonalidad que comparte las mismas notas. Se devuelve con un nombre que la app reconoce.
export const relativa = k => shiftKey(minor(k) ? root(k) : root(k) + 'm', minor(k) ? 3 : -3);
export const enModo = (k, menor) => minor(k) === !!menor ? k : relativa(k);

// Escalas: semitonos y número de letra de cada nota.
export const ESCALAS = {
  mayor: ['Mayor', [0, 2, 4, 5, 7, 9, 11], [0, 1, 2, 3, 4, 5, 6], 'Clara y abierta. Base de casi todo el pop.'],
  menor: ['Menor natural', [0, 2, 3, 5, 7, 8, 10], [0, 1, 2, 3, 4, 5, 6], 'Triste o seria. Las mismas notas que su relativa mayor.'],
  armonica: ['Menor armónica', [0, 2, 3, 5, 7, 8, 11], [0, 1, 2, 3, 4, 5, 6], 'Sube la 7.ª para que el V empuje con fuerza. Bolero, tango, metal.'],
  melodica: ['Menor melódica', [0, 2, 3, 5, 7, 9, 11], [0, 1, 2, 3, 4, 5, 6], 'Suaviza el salto de la armónica. En la tradición clásica se usa al subir y se baja con la natural.'],
  penta: ['Pentatónica mayor', [0, 2, 4, 7, 9], [0, 1, 2, 4, 5], 'Cinco notas sin roces. La más fácil para inventar melodías.'],
  pentam: ['Pentatónica menor', [0, 3, 5, 7, 10], [0, 2, 3, 4, 6], 'La escala de los solos de rock y blues.'],
  blues: ['Blues', [0, 3, 5, 6, 7, 10], [0, 2, 3, 4, 4, 6], 'Pentatónica menor más la nota azul, la 5.ª disminuida. Úsala de paso.'],
  dorico: ['Dórica', [0, 2, 3, 5, 7, 9, 10], [0, 1, 2, 3, 4, 5, 6], 'Menor con 6.ª mayor: melancolía con movimiento.'],
  frigio: ['Frigia', [0, 1, 3, 5, 7, 8, 10], [0, 1, 2, 3, 4, 5, 6], 'Menor con 2.ª menor: flamenco y metal.'],
  lidio: ['Lidia', [0, 2, 4, 6, 7, 9, 11], [0, 1, 2, 3, 4, 5, 6], 'Mayor con 4.ª aumentada: flota, asombra.'],
  mixolidio: ['Mixolidia', [0, 2, 4, 5, 7, 9, 10], [0, 1, 2, 3, 4, 5, 6], 'Mayor con 7.ª menor: rock, fiesta.'],
  locrio: ['Locria', [0, 1, 3, 5, 6, 8, 10], [0, 1, 2, 3, 4, 5, 6], 'Su acorde de casa es disminuido. Sirve para riffs, rara vez para una canción entera.']
};
export const escala = (id, r) => ESCALAS[id][1].map((s, i) => nota(r, s, ESCALAS[id][2][i]));

// ---------- Análisis de una canción ----------
const triada = q => { const { t } = intervalos(q); return t.includes(3) && !t.includes(4) ? t.includes(6) && !t.includes(7) ? '°' : 'm' : t.includes(4) && !t.includes(3) ? t.includes(8) && !t.includes(7) ? '+' : '' : null; };
const PROPIOS = { 0: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], 1: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] };
// Explica un acorde dentro de la tonalidad. `sig` es el acorde que viene después.
export function explica(c, k, sig) {
  const m = CH.exec(c), mi = minor(k), T = tabla(k), s = mod(pc(m[1]) - pc(root(k))), q = triada(m[2]), g = chord(c, 0, k, 'deg');
  const busca = l => l.find(x => T[x][0] === s && T[x][1] === q), propio = busca(PROPIOS[+mi]);
  const n = sig && CH.exec(sig), caeEn = n && mod(pc(n[1]) - pc(m[1])) === 5;
  // I7 que cae en IV: la séptima menor no es de la escala y convierte la casa en dominante.
  if (propio && q === '' && caeEn && !(mi ? s === 10 : s === 7) && intervalos(m[2]).t.includes(10)) return { g, f: 2, propio: false, por: `Dominante secundaria: prepara la llegada a ${sig}.` };
  if (propio) return { g, f: T[propio][2], propio: true };
  if (q === null) { const x = PROPIOS[+mi].find(y => T[y][0] === s); return x ? { g, f: T[x][2], propio: true } : { g, f: null, propio: false, por: 'Acorde sin tercera sobre una nota fuera de la escala.' }; }
  if (mi && s === 7 && q === '') return { g, f: 2, propio: false, por: 'V mayor, de la escala menor armónica. Contiene la sensible y empuja hacia la casa.' };
  if (q === '' && caeEn && s !== 0) return { g, f: 2, propio: false, por: `Dominante secundaria: prepara la llegada a ${sig}.` };
  if (q === '°' && n && mod(pc(n[1]) - pc(m[1])) === 1) return { g, f: 2, propio: false, por: `Acorde de paso que sube medio tono hasta ${sig}.` };
  if (!mi && busca(['iv', '♭III', '♭VI', '♭VII'])) return { g, f: T[busca(['iv', '♭III', '♭VI', '♭VII'])][2], propio: false, por: 'Prestado de la tonalidad menor. Oscurece o da un giro nostálgico.' };
  if (!mi && s === 0 && q === 'm') return { g, f: 0, propio: false, por: 'La casa cambia a menor por un momento.' };
  if (!mi && s === 7 && q === 'm') return { g, f: 2, propio: false, por: 'V menor: quita la sensible y suena más modal.' };
  if (mi && s === 5 && q === '') return { g, f: 1, propio: false, por: 'IV mayor, color dórico: aclara la tonalidad menor.' };
  if (mi && s === 0 && q === '') return { g, f: 0, propio: false, por: 'Casa en mayor (tercera de picardía): termina con luz.' };
  if (s === 1 && q === '') return { g, f: 1, propio: false, por: '♭II, color frigio: oscuro, cae medio tono sobre la casa.' };
  return { g, f: null, propio: false, por: 'No pertenece a la tonalidad. Puede ser un acorde de paso, un cambio de tonalidad o un error al copiar.' };
}
export const CONOCIDAS = [[0, 'I V vi IV', 'La más usada del pop'], [0, 'I vi IV V', 'Balada de los años cincuenta'], [0, 'I IV V', 'Los tres acordes de siempre'], [0, 'ii V I', 'Cadencia de jazz'], [0, 'I ♭VII IV', 'Giro mixolidio del rock'], [0, 'I V vi iii IV', 'Descenso tipo canon'], [1, 'i VI III VII', 'La del pop, vista desde el menor'], [1, 'i VII VI V', 'Cadencia andaluza'], [1, 'i VII VI', 'Descenso de rock menor'], [1, 'i iv V', 'Menor clásico: bolero, tango'], [1, 'i iv v', 'Menor natural']];
const gira = (a, n) => [...a.slice(n), ...a.slice(0, n)];
export function analiza(s) {
  const k = shiftKey(s.key, s.n || 0), suena = x => chordsOf(x).map(c => chord(c, s.n || 0, s.key, 'en')), base = c => { const m = CH.exec(c); return pc(m[1]) + (triada(m[2]) || ''); };
  const partes = secs(s.x).map(z => ({ n: z.n, a: suena(z.l.join('\n')).filter((c, i, l) => c !== l[i - 1]) })).filter(z => z.a.length);
  const todos = partes.flatMap(z => z.a), cuenta = new Map(), fuera = new Map();
  let f = [0, 0, 0], nf = 0;
  for (const z of partes) z.d = z.a.map((c, i) => { const e = explica(c, k, z.a[i + 1]); cuenta.set(c, (cuenta.get(c) || 0) + 1); if (e.f != null) { f[e.f]++; nf++; } if (!e.propio && !fuera.has(c)) fuera.set(c, e); return { c, ...e }; });
  // Una progresión cuenta si suena completa y seguida, empezando en cualquiera de sus acordes.
  const halla = CONOCIDAS.map(([mi, p, t]) => {
    const kk = enModo(k, mi), w = p.split(' ').map(g => base(acorde(g, kk))), en = partes.filter(z => { const b = z.a.map(base); return w.some((_, r) => (r === 0 || w.length > 3) && gira(w, r).every((_, j, l) => j < l.length) && b.some((_, i) => gira(w, r).every((x, j) => b[i + j] === x))); });
    return en.length && { p, t, c: acordes(p, kk).map(x => x.c), mi: +mi, en: [...new Set(en.map(z => z.n))] };
  }).filter(Boolean);
  // Dos lecturas del mismo giro (mayor y relativa menor): se deja la que coincide con la tonalidad de la canción.
  const l = halla.filter(x => !(x.p === 'i VI III VII' && halla.some(y => y.p === 'I V vi IV') && !minor(k)) && !(x.p === 'I V vi IV' && minor(k) && halla.some(y => y.p === 'i VI III VII')));
  return { k, partes, distintos: cuenta.size, total: todos.length, f: f.map(x => nf ? Math.round(x / nf * 100) : 0), fuera: [...fuera].map(([c, e]) => ({ c, ...e })), conocidas: l, cierra: todos.length ? explica(todos.at(-1), k).f : null };
}

// ---------- Canción nueva ----------
const limpio = t => String(t).replace(/[[\]{}]/g, '').replace(/^\s*#+/, '').trim();
// Reparte los acordes sobre la letra: dos por línea, al comienzo y en la mitad. Sin letra, quedan en una sola línea.
export function escribe(partes, k) {
  return partes.filter(p => p.a.length || p.t.trim()).map(p => {
    const c = p.a.length ? acordes(p.a.join(' '), enModo(k, p.m)).map(x => `[${x.c}]`) : [], l = p.t.split('\n').map(limpio).filter(Boolean);
    let i = 0; const sig = () => c.length ? c[i++ % c.length] : '';
    const cu = l.map(v => { const w = v.split(/\s+/), h = Math.ceil(w.length / 2), a = sig(); return a + w.slice(0, h).join(' ') + (w.length > 1 && c.length > 1 ? ' ' + sig() : w.length > 1 ? ' ' : '') + w.slice(h).join(' '); });
    // Si la letra no alcanza para toda la vuelta, los acordes que faltan quedan al final.
    if (l.length && i < c.length) cu.push(c.slice(i).join(' '));
    return `#${limpio(p.n)}\n` + (l.length ? cu.join('\n') : c.join(' '));
  }).join('\n');
}
