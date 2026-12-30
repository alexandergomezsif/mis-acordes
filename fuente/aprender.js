// Sección Aprender: teoría con ejemplos que suenan, análisis de tus canciones, entrenamiento de oído y armado de una canción nueva.
import * as M from './musica.js';
import * as T from './teoria.js';
import * as L from './lecciones.js';
import { ref, rasgueo } from './audio.js';
import { creaCompositor, nuevo } from './compositor.js';

const { esc } = M, GUARDADO = 'mis-acordes-aprender';
const TEMAS = [['componer', 'Componer'], ['circulo', 'Círculo de quintas'], ['triadas', 'Tríadas'], ['septimas', 'Séptimas'], ['arpegios', 'Arpegios'], ['modos', 'Modos griegos'], ['emociones', 'Emociones'], ['armonia', 'Armonía'], ['escalas', 'Escalas'], ['melodia', 'Melodía'], ['ritmo', 'Ritmo'], ['crear', 'Armar acordes'], ['analizar', 'Mis canciones'], ['oido', 'Oído'], ['glosario', 'Glosario']];
const SECC = ['Verso', 'Precoro', 'Coro', 'Puente'];
const OIDO = {
  acordes: ['Tipo de acorde', [['', 'Mayor'], ['m', 'Menor'], ['7', 'Séptima'], ['maj7', 'Séptima mayor'], ['dim', 'Disminuido'], ['sus4', 'sus4']]],
  intervalos: ['Intervalo', L.INTERVALOS.filter(x => [3, 4, 5, 7, 9, 12].includes(x[0])).map(x => [x[0], x[1]])],
  grados: ['Acorde de la tonalidad', ['ii', 'IV', 'V', 'vi'].map(g => [g, g])]
};

export function creaAprender({ $, ajustes, cancion, canciones, elige, guarda, agrega, aviso }) {
  let E = { k: 'C', tema: 'circulo', esc: 'mayor', emo: 0, oido: 'acordes', gira: 0, tr: { p: 0, q: 0, s: 0 }, se: { p: 0, q: 0 }, ar: { i: 0, c: 1 }, mg: 1, mm: 1, pts: {}, sec: 0, t: '', bpm: 90, br: SECC.map(n => ({ n, m: 0, a: [], t: '' })), co: nuevo() };
  try { const g = JSON.parse(localStorage.getItem(GUARDADO)); if (g && M.KEYS.includes(g.k) && g.br?.length === 4) E = { ...E, ...g, co: { ...nuevo(), ...g.co } }; } catch { }
  const anota = () => { try { localStorage.setItem(GUARDADO, JSON.stringify(E)); } catch { } };
  const caja = $('apC'), modo = () => ajustes().nota === 'es' ? 'es' : 'en';
  // El nombre conserva la escritura propia de la tonalidad: Ab en Do, no G#.
  const nom = c => { const m = M.CH.exec(c); return m ? (modo() === 'es' ? M.es(m[1]) : m[1]) + m[2] + (m[3] ? '/' + (modo() === 'es' ? M.es(m[3]) : m[3]) : '') : c; };
  const nomK = k => M.keyName(k, modo()) + (modo() === 'es' || M.minor(k) ? '' : ''), largo = k => M.es(M.root(k)) + (M.minor(k) ? ' menor' : ' mayor');
  const pos = c => M.elegida(M.canon(c), ajustes().dig), toca = c => { const p = pos(c); if (p) rasgueo(M.suena(p)); };

  // ---------- Reproductor ----------
  let P = null, reloj, idx = 0, vistas = null; // P: { l: acordes, bpm, t: título, id }
  const suena = () => { const a = P.l[idx]; toca(a.c); marca(); reloj = setTimeout(() => { idx = (idx + 1) % P.l.length; suena(); }, 120000 / P.bpm); };
  function para() { CO.calla(); clearTimeout(reloj); clearInterval(reloj); reloj = null; P = null; marca(); }
  function pon(id, t, l, bpm) { const igual = P?.id === id; para(); if (igual || !l.length) return; P = { id, t, l, bpm }; vistas = { l, t }; idx = 0; suena(); }
  function marca() {
    $('apP').hidden = !P; caja.querySelectorAll('[data-ej]').forEach(b => { const v = P?.id === b.dataset.ej; b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); [...b.querySelectorAll('i')].forEach((x, i) => x.classList.toggle('va', v && i === idx)); });
    if (P?.l) { $('apN').textContent = P.l[idx]?.c ? nom(P.l[idx].c) : ''; $('apT').textContent = P.t; }
    if (E.tema === 'circulo') rueda();
  }
  // Un ejemplo que suena: sus acordes en la tonalidad elegida, con los grados debajo.
  const lista = ([mi, p], k) => T.acordes(p, k || T.enModo(E.k, mi));
  const ejemplo = (t, e, k) => e ? `<button class="ej" data-ej="${esc(t + e[1])}" data-t="${esc(t)}" data-m="${e[0]}" data-g="${esc(e[1])}" data-b="${e[2]}"${k ? ` data-k="${esc(k)}"` : ''} aria-label="Escuchar ${esc(t)}: ${esc(lista(e, k).map(x => nom(x.c)).join(', '))}"><span>${lista(e, k).map(x => `<i class="f${x.f}">${esc(nom(x.c))}<small>${esc(x.g)}</small></i>`).join('')}</span></button>` : '';
  const ficha = ([t, e, x]) => `<div class="fi"><h3>${esc(t)}</h3><p>${esc(x)}</p>${ejemplo(t, e)}</div>`;
  const textos = a => `<div class="fis">${a.map(([t, x]) => `<div class="fi"><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join('')}</div>`;

  // ---------- Círculo de quintas ----------
  let libre = null;
  function rueda() {
    if (!$('apR')) return;
    const casa = Array.from({ length: 12 }, (_, i) => M.mod(i * 7)).indexOf(M.pc(M.root(E.k))), v = P || vistas || { l: lista(L.INICIO[0][1]), t: L.INICIO[0][0] }, ac = libre ? { c: libre } : v.l[P ? idx : 0];
    const clave = c => { const m = M.CH.exec(c); return M.pc(m[1]) + m[2]; }, fam = new Map(T.acordes('I ii iii IV V vi vii°', E.k).map(x => [clave(x.c), x])), usa = new Map(v.l.map(x => [clave(x.c), x])), ya = clave(ac.c);
    const xy = (r, g) => { const a = (g - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)].map(n => n.toFixed(1)).join(' '); };
    let h = '', o = '';
    [[205, 292, 32, '', 0], [142, 205, 22, 'm', 9], [92, 142, 16, '°', 11]].forEach(([a, b, tam, q, mas]) => { for (let i = 0; i < 12; i++) {
      const p = M.mod(i * 7 + mas), g = (i - (E.gira ? casa : 0)) * 30, x = usa.get(p + q) || fam.get(p + q), nota = x?.c || (q === 'm' ? M.shiftKey('Cm', p) : (M.flat(M.shiftKey('C', p)) ? M.FL : M.SH)[p] + q), [cx, cy] = xy((a + b) / 2, g).split(' '), d = `M${xy(b, g - 15)}A${b} ${b} 0 0 1 ${xy(b, g + 15)}L${xy(a, g + 15)}A${a} ${a} 0 0 0 ${xy(a, g - 15)}Z`;
      h += `<path d="${d}" class="${x ? 'f' + x.f : 'no'}" data-rueda="${esc(nota)}"/>`;
      if (ya === p + q || (usa.has(p + q) && !fam.has(p + q))) o += `<path d="${d}" class="${ya === p + q ? 'ya' : 'pre'}"/>`;
      o += `<text x="${cx}" y="${cy}" font-size="${modo() === 'es' ? tam * .8 : tam}" class="${x ? 't' + x.f : 'tno'}">${esc(nom(nota))}</text>`;
    } });
    const menor = v.l[0] && /^(i|iv|v|VI|VII|III|♭II)$/.test(v.l[0].g) && M.pc(v.l[0].c) === M.pc(M.root(T.relativa(E.k))) || v.l.some(x => x.g === 'i'), k = menor ? T.relativa(E.k) : E.k;
    $('apR').innerHTML = h + o + `<text y="-10" font-size="34" class="tno ce">${esc(M.es(M.root(k)))}</text><text y="22" font-size="19" class="tno">${casa < 0 ? '' : M.minor(k) ? 'menor' : 'mayor'}</text>`;
    const s = usa.get(ya) || fam.get(ya); $('apD').innerHTML = M.dia(M.canon(ac.c), nom(ac.c), ajustes().dig); $('apF').textContent = s ? `${s.g}, ${['casa: aquí se descansa', 'salida: se aleja de casa', 'tensión: pide volver'][s.f]}` : 'Fuera de la familia de esta tonalidad';
  }

  // ---------- Diapasón ----------
  const CU = [64, 59, 55, 50, 45, 40];
  const nn = x => (modo() === 'es' ? M.es(x[0]) : x[0]) + x.slice(1); // nota suelta, también con doble alteración
  function mastil(n, car, gr) { // gr: grado de cada nota; con él, los colores son los de las tríadas
    const GC = { 1: 'n0', 3: 'n1', 5: 'n2', 7: 'n3' };
    const por = new Map(n.map(x => [T.tono(x), x])), X = f => f ? 34 + (f - .5) * 46 : 14; let g = '';
    for (let f = 0; f <= 12; f++) g += `<path d="M${34 + f * 46} 16V146" stroke-width="${f ? 1 : 4}"/>`;
    for (const f of [3, 5, 7, 9, 12]) g += `<text x="${X(f)}" y="168" class="nu">${f}</text>`;
    CU.forEach((m, i) => { const y = 16 + i * 26; g += `<path d="M34 ${y}H586"/>`; for (let f = 0; f <= 12; f++) { const x = por.get(M.mod(m + f)); if (x) g += `<circle cx="${X(f)}" cy="${y}" r="11" class="${gr ? GC[gr[n.indexOf(x)]] || 'no' : x === n[0] ? 'ra' : x === n[car] ? 'car' : 'no'}"/><text x="${X(f)}" y="${y + 4}" class="${gr ? GC[gr[n.indexOf(x)]] ? 'tc' : '' : x === n[0] ? 'tr' : x === n[car] ? 'tc' : ''}">${esc(nn(x))}</text>`; } });
    return `<div class="mas"><svg viewBox="0 0 592 176" role="img" aria-label="Notas de la escala en los primeros 12 trastes">${g}</svg></div>`;
  }

  // ---------- Tríadas ----------
  function triadas() {
    const { p, q, s } = E.tr, [, iv, su, tx] = T.TRIADAS[q], n = T.triadaDe(p, q), suyas = iv.map(d => M.mod(p + d)), C = T.GRUPOS[s][1], fl = M.flat(E.k) ? M.FL : M.SH;
    const xy = x => { const a = (M.mod(x * 7) * 30 - 90) * Math.PI / 180; return [(150 * Math.cos(a)).toFixed(1), (150 * Math.sin(a)).toFixed(1)]; };
    const rueda3 = `<circle r="150" class="aro"/><path d="M${suyas.map(x => xy(x).join(' ')).join('L')}Z" class="tri"/>` + Array.from({ length: 12 }, (_, x) => { const j = suyas.indexOf(x), [a, b] = xy(x); return `<g data-tri="${x}" data-rueda=""><circle cx="${a}" cy="${b}" r="${j < 0 ? 25 : 31}" class="${j < 0 ? 'nt' : 'n' + j}"/><text x="${a}" y="${b}" class="${j < 0 ? '' : 'x'}">${esc(nn(j < 0 ? fl[x] : n[j]))}</text></g>`; }).join('') + `<text class="gran">${esc(nn(n[0]) + su)}</text>`;
    const pos3 = T.posiciones(p, q, C).map(({ inv, g, f }) => { const b = Math.max(...f) > 4 ? Math.min(...f.filter(x => x)) : 1; let d = ''; for (let i = 0; i < 3; i++) d += `<path d="M${36 + i * 28} 26V136"/>`; for (let i = 0; i < 6; i++) d += `<path d="M36 ${26 + i * 22}H92" stroke-width="${!i && b === 1 ? 5 : 1.500}"/>`; f.forEach((x, i) => { const y = x ? 26 + (x - b) * 22 + 11 : 13; d += `<circle cx="${36 + i * 28}" cy="${y}" r="10.500" class="n${g[i]}"/><text x="${36 + i * 28}" y="${y}" class="x">${[1, 3, 5][g[i]]}</text>`; }); if (b > 1) d += `<text x="17" y="37">${b}</text>`;
      return `<button data-f3="${f.join()}" aria-label="${['Raíz', 'Tercera', 'Quinta'][inv]} en el bajo, trastes ${f.join(', ')}"><svg viewBox="0 0 112 142" aria-hidden="true">${d}</svg>${['Raíz', 'Tercera', 'Quinta'][inv]} en el bajo</button>`; }).join('');
    const fam = T.acordes('I ii iii IV V vi vii°', E.k);
    return `<p class="lead">Una tríada son tres notas: la raíz (1), la tercera (3) y la quinta (5). En el círculo forman un triángulo que no cambia de forma, solo gira. Toca una nota para ponerla de raíz.</p>
<div class="ci"><svg id="ap3" viewBox="-190 -190 380 380" role="group" aria-label="Círculo de tríadas">${rueda3}</svg><div class="cid3"><div class="chips env" role="group" aria-label="Tipo de tríada">${T.TRIADAS.map((x, i) => `<button data-q3="${i}" class="${i === q ? 'on' : ''}" aria-pressed="${i === q}">${x[0]}</button>`).join('')}</div><div class="ntr">${n.map((x, i) => `<span class="n${i}"><b>${esc(nn(x))}</b>${['Raíz', 'Tercera', 'Quinta'][i]}</span>`).join('')}</div><p>${tx}</p><button id="ap3o" class="main">Escuchar</button></div></div>
<h2>En la guitarra</h2><p>La misma tríada se toca en tres posiciones, según la nota que quede en el bajo. Aprende las tres en un grupo de cuerdas y la tendrás por todo el diapasón.</p><label class="corto">Grupo de cuerdas<select id="ap3c">${T.GRUPOS.map((x, i) => `<option value="${i}"${i === s ? ' selected' : ''}>Cuerdas ${x[0]}</option>`).join('')}</select></label><div class="po3">${pos3}</div><p class="note">El número dentro del punto dice qué nota es: 1 raíz, 3 tercera, 5 quinta. El de al lado es el traste. Un punto arriba de la primera línea es cuerda al aire. Están en afinación estándar.</p>
<h2>Las siete tríadas de ${esc(largo(E.k))}</h2><p>Salen de tomar una nota sí y otra no dentro de la escala.</p><div class="fila2">${fam.map(x => { const m = M.CH.exec(x.c), y = m[2] === 'm' ? 1 : m[2] === '°' ? 2 : 0, r = M.pc(m[1]); return `<button class="gd f${x.f}${r === p && y === q ? ' sel' : ''}" data-tri="${r}" data-q3="${y}" aria-pressed="${r === p && y === q}">${esc(nom(x.c))}<small>${esc(x.g)}</small></button>`; }).join('')}</div>`;
  }
  // ---------- Séptimas ----------
  const GR7 = ['Raíz', 'Tercera', 'Quinta', 'Séptima'], cla7 = '<p class="cla3"><span class="n0">1 raíz</span><span class="n1">3 tercera</span><span class="n2">5 quinta</span><span class="n3">7 séptima</span></p>';
  function septimas() {
    const { p, q } = E.se, [, iv, su, tx] = T.SEPTIMAS[q], n = T.septimaDe(p, q), nt = nn(n[0]) + su, base = nn(n[0]) + ['', 'm', '°'][[0, 0, 1, 2, 2][q]];
    const pos = T.posiciones7(p, q).map(({ inv, g, f }) => { const b = Math.max(...f) > 4 ? Math.min(...f.filter(x => x)) : 1; let d = ''; for (let i = 0; i < 4; i++) d += `<path d="M${30 + i * 24} 26V136"/>`; for (let i = 0; i < 6; i++) d += `<path d="M30 ${26 + i * 22}H102" stroke-width="${!i && b === 1 ? 5 : 1.500}"/>`; f.forEach((x, i) => { const y = x ? 26 + (x - b) * 22 + 11 : 13; d += `<circle cx="${30 + i * 24}" cy="${y}" r="10.500" class="n${g[i]}"/><text x="${30 + i * 24}" y="${y}" class="x">${[1, 3, 5, 7][g[i]]}</text>`; }); if (b > 1) d += `<text x="11" y="37">${b}</text>`;
      return `<button data-f7="${f.join()}" aria-label="${GR7[inv]} en el bajo, trastes ${f.join(', ')}"><svg viewBox="0 0 116 142" aria-hidden="true">${d}</svg>${GR7[inv]} en el bajo</button>`; }).join('');
    return `<p class="lead">Una séptima es una tríada con una nota más: la que queda otra tercera arriba. ${esc(nt)} es ${esc(base)} más ${esc(nn(n[3]))}.</p>
<div class="chips env" role="group" aria-label="Tipo de séptima">${T.SEPTIMAS.map((x, i) => `<button data-q7="${i}" class="${i === q ? 'on' : ''}" aria-pressed="${i === q}">${x[0]}</button>`).join('')}</div>
<div class="chips env not" role="group" aria-label="Raíz">${Array.from({ length: 12 }, (_, x) => `<button data-r7="${x}" class="${x === p ? 'on' : ''}" aria-pressed="${x === p}">${esc(nn(x === p ? n[0] : (M.flat(E.k) ? M.FL : M.SH)[x]))}</button>`).join('')}</div>
<h2>${esc(nt)}</h2><div class="ntr">${n.map((x, i) => `<span class="n${i}"><b>${esc(nn(x))}</b>${GR7[i]}</span>`).join('')}</div><p>${tx}</p>
<div class="row"><button class="main" id="ap7o">Escuchar</button><button id="ap7c">Comparar con ${esc(base)}</button></div>
<h2>En la guitarra</h2><p>Cuatro posiciones en las cuerdas 4, 3, 2 y 1. No toques la 6 ni la 5.</p><div class="po3 po4">${pos}</div><p class="note">El número dentro del punto dice qué nota es: 1 raíz, 3 tercera, 5 quinta, 7 séptima. El de al lado es el traste. Están en afinación estándar.</p>
<h2>Las siete séptimas de ${esc(largo(E.k))}</h2><p>Cada grado de la escala trae la suya. Solo el V es dominante; por eso empuja hacia la casa.</p><div class="fila2">${T.familia7(M.root(E.k)).map((x, i) => { const r = T.tono(x.n), y = r === p && x.q === q; return `<button class="gd f${[0, 1, 0, 1, 2, 0, 2][i]}${y ? ' sel' : ''}" data-r7="${r}" data-q7="${x.q}" aria-pressed="${y}">${esc(nn(x.n) + T.SEPTIMAS[x.q][2])}<small>${x.g}</small></button>`; }).join('')}</div>`;
  }

  // ---------- Arpegios ----------
  // Un acorde de la tonalidad y cuánto se le agrega: tríada (1 3 5), séptima (1 3 5 7) o el modo completo.
  const CAPAS = [['Tríada', [0, 2, 4]], ['Séptima', [0, 2, 4, 6]], ['Modo', [0, 1, 2, 3, 4, 5, 6]]];
  const arpegio = () => { const { i, c } = E.ar, { s, n } = T.modoDe(i, M.root(E.k), true), l = CAPAS[c][1]; return { i, c, s: l.map(x => s[x]), n: l.map(x => n[x]), g: l.map(x => x + 1) }; };
  function arpegios() {
    const { i, c, n, g } = arpegio(), fam = T.familia7(M.root(E.k)), x7 = fam[i], cor = x => nn(x.n) + (c ? T.SEPTIMAS[x.q][2] : ['', '', 'm', '°'][x.q]), md = `${nn(n[0])} ${T.MODOS[i][1].toLowerCase()}`;
    return `<p class="lead">Un arpegio es un acorde tocado nota por nota. Elige un acorde de ${esc(largo(E.k))} y mira cómo crece: tríada, séptima y modo son las mismas notas, cada vez con más.</p>
<div class="fila2">${fam.map((x, j) => `<button class="gd f${[0, 1, 0, 1, 2, 0, 2][j]}${j === i ? ' sel' : ''}" data-ai="${j}" aria-pressed="${j === i}">${esc(cor(x))}<small>${['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'][j]}</small></button>`).join('')}</div>
<div class="tabs dos tres" role="group" aria-label="Cuántas notas">${CAPAS.map((x, j) => `<button data-ac="${j}" class="${j === c ? 'on' : ''}" aria-pressed="${j === c}">${x[0]}</button>`).join('')}</div>
<h2>${esc(c === 2 ? md : 'Arpegio de ' + cor(x7))}</h2><div class="ntr">${n.map((x, j) => `<span class="${{ 1: 'n0', 3: 'n1', 5: 'n2', 7: 'n3' }[g[j]] || 'n9'}"><b>${esc(nn(x))}</b>${g[j]}</span>`).join('')}</div>
<p>${['Las tres notas del acorde. Nunca suenan mal encima de él.', 'La séptima le da color al arpegio sin salirse del acorde.', `Las notas de color son el arpegio; las grises (2, 4 y 6) son de paso. Juntas forman ${esc(md)}.`][c]}</p>
<div class="row"><button class="main" id="apAr">Escuchar subiendo y bajando</button></div>
${mastil(n, -1, g)}${c ? cla7 : cla7.replace(/<span class="n3">.*?<\/span>/, '')}<p class="note">Empieza en una raíz, sube hasta la siguiente y baja, un dedo por traste. En pantallas angostas, desliza el diapasón.</p>
<h2>Practica cambiando de arpegio</h2><p>Pon la vuelta y toca el arpegio de cada acorde cuando suene. Empieza lento, con la tríada.</p>${ejemplo('Vuelta para arpegios', [0, 'I vi ii V', 66])}<p>Para saber qué ánimo da cada modo, ve a <button class="lk" data-tema="modos">Modos griegos</button>.</p>`;
  }
  // Notas sueltas, una tras otra, y al final el acorde si se pide.
  const melodia = (m, ac, ms = 300) => { para(); clearTimeout(relO); let i = 0; const va = () => { if (i < m.length) { ref(m[i++]); relO = setTimeout(va, ms); } else if (ac) rasgueo(ac); }; va(); };
  const oye3 = m => { para(); clearTimeout(relO); let i = 0; const va = () => { if (i < 3) { ref(m[i++]); relO = setTimeout(va, 420); } else rasgueo(m); }; va(); };

  // ---------- Modos griegos ----------
  // De más claro a más oscuro, cuando todos parten de la misma nota.
  const LUZ = [3, 0, 4, 1, 5, 2, 6];
  function modos() {
    const r = M.root(E.k), misma = !!E.mm, i = E.mg, [id, nb, car] = T.MODOS[i], { s, n } = T.modoDe(i, r, misma), [ej, ca, di, us] = L.MODOS[i], mn = [1, 2, 5, 6].includes(i), dist = [...s, 12].slice(1).map((x, j) => x - s[j] === 2 ? 'T' : 's');
    return `<p class="lead">Son siete formas de usar las mismas siete notas. Lo que cambia es cuál es la casa, y con ella el ánimo.</p>
<div class="tabs dos" role="group" aria-label="Cómo comparar"><button data-mm="1" class="${misma ? 'on' : ''}" aria-pressed="${misma}">Mismas notas</button><button data-mm="0" class="${misma ? '' : 'on'}" aria-pressed="${!misma}">Misma casa</button></div>
<p>${misma ? `Todos usan las notas de ${esc(largo(E.k))}; cada uno empieza en un grado distinto.` : `Todos empiezan en ${esc(M.es(r))}. Van del más claro al más oscuro: cada uno baja una sola nota frente al anterior.`}</p>
<div class="mog" role="group" aria-label="Modo">${(misma ? [0, 1, 2, 3, 4, 5, 6] : LUZ).map(j => { const y = T.modoDe(j, r, misma).n, c = T.MODOS[j][2]; return `<button data-mg="${j}" class="${j === i ? 'on' : ''}" aria-pressed="${j === i}"><b>${esc(nn(y[0]))} ${T.MODOS[j][1].toLowerCase()}</b><span>${y.map((x, t) => `<i class="${t ? t === c ? 'car' : '' : 'ra'}">${esc(nn(x))}</i>`).join('')}</span></button>`; }).join('')}</div>
<h2>${esc(nn(n[0]))} ${nb.toLowerCase()}: ${ca.toLowerCase()}</h2><p>${di}</p><p>${us}</p><p class="gr">${dist.join(' – ')}</p><p class="note">T es un tono (dos trastes) y s, un semitono (un traste).</p>
<div class="row"><button class="main" id="apMo">Escuchar el modo</button></div>${ej ? `<h3>Una vuelta para improvisar encima</h3>${ejemplo(nb, ej, n[0] + (mn ? 'm' : ''))}` : '<p>Su acorde de casa es disminuido, así que no hay una vuelta que descanse en él.</p>'}
${mastil(n, car)}<p class="cla3"><span class="ra">Casa</span><span class="car">Nota que le da el color</span></p><p class="note">Déjale la vuelta sonando y toca estas notas encima. Termina las frases en la casa e insiste en la nota de color. En pantallas angostas, desliza el diapasón.</p>`;
  }

  // ---------- Análisis ----------
  function analisis() {
    const s = cancion(); if (!s) return '<p>Agrega primero una canción.</p>';
    const r = T.analiza(s), sel = `<label class="corto">Canción<select id="apS">${canciones().map(x => `<option value="${esc(x.id)}"${x.id === s.id ? ' selected' : ''}>${esc(x.t)}${x.a ? ', ' + esc(x.a) : ''}</option>`).join('')}</select></label>`;
    if (!r.total) return sel + '<p>Esta canción no tiene acordes para analizar.</p>';
    const em = r.conocidas.map(x => { const e = L.EMOCIONES.filter(y => y[1].some(z => z[0] === x.mi && z[1] === x.p)).map(y => y[0].toLowerCase()); return `<div class="fi"><h3>${esc(x.t)}</h3><p>En ${esc(x.en.join(', '))}.${e.length ? ` También aparece en las recetas de ${esc(e.join(' y '))}.` : ''}</p>${`<p class="gr">${esc(x.p.split(' ').join(' – '))}</p>`}</div>`; }).join('');
    return `${sel}<p class="lead">Está en <b>${esc(largo(r.k))}</b> y usa ${r.distintos} ${r.distintos === 1 ? 'acorde distinto' : 'acordes distintos'}. ${r.cierra === 0 ? 'Termina en casa: el final suena cerrado.' : r.cierra === 2 ? 'Termina en tensión: el final queda abierto.' : r.cierra === 1 ? 'Termina lejos de casa: el final queda suspendido.' : ''}</p>
<div class="bal" role="img" aria-label="Casa ${r.f[0]} %, salida ${r.f[1]} %, tensión ${r.f[2]} %">${r.f.map((v, i) => v ? `<div class="f${i}" style="flex:${v}"><b>${v} %</b><span>${T.FUNCION[i]}</span></div>` : '').join('')}</div>
${r.partes.map((z, i) => `<h3 class="pz">${esc(z.n)} <button data-parte="${i}" class="${P?.id === 'p' + i ? 'on' : ''}">Escuchar</button></h3><div class="fila2">${z.d.slice(0, 48).map(x => `<button data-dia="${esc(M.canon(x.c))}" class="gd ${x.f == null ? 'fx' : 'f' + x.f}${x.propio ? '' : ' ex'}">${esc(nom(x.c))}<small>${esc(x.g)}</small></button>`).join('')}${z.d.length > 48 ? '<span class="note">Y siguen más acordes.</span>' : ''}</div>`).join('')}
${r.fuera.length ? `<h2>Acordes que le dan color</h2><p>No son de la familia de ${esc(largo(r.k))}.</p><div class="fis">${r.fuera.map(x => `<div class="fi"><h3>${esc(nom(x.c))}</h3><p>${esc(x.por.replace(/(hasta|llegada a) (\S+)\.$/, (q, a, c) => `${a} ${nom(c)}.`))}</p></div>`).join('')}</div>` : `<h2>Todo queda en familia</h2><p>No usa acordes de otra tonalidad. Para darle un giro, prueba uno de los recursos de <button class="lk" data-tema="armonia">Armonía</button>.</p>`}
${em ? `<h2>Progresiones conocidas</h2><div class="fis">${em}</div>` : ''}
<p class="note">El análisis es automático y depende de que los acordes y el tono guardados estén bien. Si algo no te cuadra, revísalo con el oído.</p>`;
  }

  // ---------- Crear ----------
  let atras = [];
  const cambia = f => { atras.push(JSON.stringify(E.br.map(x => ({ m: x.m, a: x.a })))); atras = atras.slice(-40); f(); anota(); pinta(); };
  function crear() {
    const b = E.br[E.sec], k = T.enModo(E.k, b.m), g = Object.keys(b.m ? T.MENOR : T.MAYOR);
    return `<p class="lead">Arma cada parte, escribe la letra y guárdala en tus canciones. Allí puedes cambiarle el tono, ensayarla y tocarla en vivo.</p>
<div class="two"><label>Título<input id="apTi" maxlength="120" autocomplete="off" value="${esc(E.t)}"></label><label>Tempo<input id="apBp" type="number" min="40" max="220" inputmode="numeric" value="${E.bpm}"></label></div>
<div class="tabs" role="group" aria-label="Parte de la canción">${SECC.map((n, i) => `<button data-sec="${i}" class="${i === E.sec ? 'on' : ''}" aria-pressed="${i === E.sec}">${n}</button>`).join('')}</div>
<div class="tabs dos" role="group" aria-label="Dónde descansa">${[0, 1].map(m => `<button data-mo="${m}" class="${b.m === m ? 'on' : ''}" aria-pressed="${b.m === m}">${esc(largo(T.enModo(E.k, m)))}</button>`).join('')}</div>
<h3>Toca un acorde para agregarlo</h3><div class="fila2">${g.map(x => `<button class="gd f${T.funcion(x, k)}" data-ag="${esc(x)}">${esc(nom(T.acorde(x, k)))}<small>${esc(x)}</small></button>`).join('')}</div>
<h3>${SECC[E.sec]}</h3><div class="fila2 lin">${b.a.map((x, i) => `<button data-qu="${i}" aria-label="Quitar ${esc(nom(T.acorde(x, k)))}">${esc(nom(T.acorde(x, k)))} <span aria-hidden="true">×</span></button>`).join('') || '<p class="note">Todavía no hay acordes en esta parte.</p>'}</div>
<label>Letra<textarea id="apLe" rows="5" placeholder="Una frase por línea">${esc(b.t)}</textarea></label>
<div class="row"><button class="main" id="apGu">Guardar en mis canciones</button><button id="apOi">Escuchar parte</button><button id="apTo">Escuchar toda</button><button id="apDe"${atras.length ? '' : ' disabled'}>Deshacer</button><button id="apVa">Empezar de nuevo</button></div>
<p class="note">Al guardar quedan dos acordes por línea. Si alguno debe ir sobre otra palabra, muévelo con Corregir. El borrador se conserva en este navegador.</p>`;
  }
  const acs = b => b.a.length ? T.acordes(b.a.join(' '), T.enModo(E.k, b.m)) : [];

  // ---------- Oído ----------
  let q = null, relO;
  function pregunta() { const o = OIDO[E.oido][1]; q = { r: o[Math.floor(Math.random() * o.length)][0], b: 48 + Math.floor(Math.random() * 12), k: E.k, ok: null, e: null }; repite(); pinta(); }
  function repite() {
    clearTimeout(relO); if (!q) return;
    if (E.oido === 'acordes') toca(M.SH[M.mod(q.b)] + q.r);
    else if (E.oido === 'intervalos') { ref(q.b); relO = setTimeout(() => ref(q.b + q.r), 750); }
    else { toca(T.acorde('I', q.k)); relO = setTimeout(() => toca(T.acorde(q.r, q.k)), 1100); }
  }
  function oido() {
    const o = OIDO[E.oido], p = E.pts[E.oido] || [0, 0], es = { acordes: 'Escucha el acorde. ¿De qué tipo es?', intervalos: 'Escucha dos notas. ¿Qué distancia hay entre ellas?', grados: 'Primero suena la casa y luego otro acorde. ¿Cuál es?' }[E.oido];
    return `<div class="tabs tres3" role="group" aria-label="Ejercicio">${Object.entries(OIDO).map(([i, x]) => `<button data-oi="${i}" class="${i === E.oido ? 'on' : ''}" aria-pressed="${i === E.oido}">${x[0]}</button>`).join('')}</div><p class="lead">${es}</p>
<div class="row"><button class="main" id="apNu">${q ? q.ok == null ? 'Otra' : 'Siguiente' : 'Empezar'}</button><button id="apRe"${q ? '' : ' disabled'}>Repetir</button></div>
<div class="ops res">${o[1].map(([v, t]) => `<button data-re="${esc(v)}"${q && q.ok == null ? '' : ' disabled'} class="${q && q.ok != null && String(q.r) === String(v) ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>
<p role="status" class="lead">${!q || q.ok == null ? '' : q.ok ? 'Correcto.' : `Era ${esc(o[1].find(x => x[0] === q.r)[1])}. Repítelo y compáralo con el que elegiste.`}</p><p class="note">${p[1] ? `Llevas ${p[0]} de ${p[1]} (${Math.round(p[0] / p[1] * 100)} %).` : 'Cinco minutos al día rinden más que una hora a la semana.'}</p>`;
  }

  // ---------- Componer ----------
  const CO = creaCompositor({ $, C: () => E.co, anota, pinta: sube => { pinta(); if (sube) $('v-aprender').scrollTop = 0; }, nom, largo, clave: () => E.k, toca, nota: ref, para: () => para(), aviso, guarda, agrega,
    metodo: () => `<h3>De la idea a la canción</h3><ol class="pasos">${L.METODO.map(([b, x]) => `<li><b>${b}</b> ${x}</li>`).join('')}</ol><h3>La canción como un mapa de energía</h3><p>Las alturas son una guía. Lo que importa es que haya contraste.</p><div class="mapa">${L.MAPA.map(([t, h, f]) => `<div class="f${f}" style="height:${h}%"><span>${t}</span></div>`).join('')}</div>${textos(L.PARTES)}<h3>Letra</h3>${textos(L.LETRA)}` });

  // ---------- Temas ----------
  const VER = {
    circulo: () => `<div class="ci"><svg id="apR" viewBox="-300 -300 600 600" role="group" aria-label="Círculo de quintas"></svg><div class="cid"><div id="apD"></div><p id="apF"></p><p class="cla"><span class="f0">Casa</span><span class="f1">Salida</span><span class="f2">Tensión</span></p><button id="apGi" class="${E.gira ? 'on' : ''}" aria-pressed="${!!E.gira}">Tonalidad arriba</button><p class="note">Los acordes de color son los que caben en la tonalidad: la casa, un vecino a cada lado y los que quedan debajo. Con la tonalidad arriba, siempre forman el mismo bloque. Toca uno para oírlo. Los vecinos comparten casi todas sus notas; por eso suenan bien juntos.</p></div></div><h2>Los mismos acordes, otro ánimo</h2><div class="fis">${L.INICIO.map(ficha).join('')}</div><p>Una tonalidad mayor y su relativa menor tienen las mismas notas. Lo que decide si suena alegre o triste es dónde descansan la melodía y el final de la frase.</p>`,
    emociones: () => { const e = L.EMOCIONES[E.emo] || L.EMOCIONES[0]; return `<div class="chips env" role="group" aria-label="Emoción">${L.EMOCIONES.map((x, i) => `<button data-emo="${i}" class="${x === e ? 'on' : ''}" aria-pressed="${x === e}">${x[0]}</button>`).join('')}</div><div class="rec"><div><h2>${e[0]}</h2>${e[1].map(x => ejemplo(e[0], x)).join('')}<button id="apUs">Usar en Armar acordes</button></div><dl>${['Tempo', 'Modo', 'Melodía', 'Ritmo', 'Voz y letra'].map((t, i) => `<dt>${t}</dt><dd>${e[i + 2]}</dd>`).join('')}</dl></div><h2>Qué dicen los estudios</h2><p>${L.EVIDENCIA}</p><p class="note">Las recetas son práctica común y puntos de partida, no resultados de esos estudios.</p>`; },
    armonia: () => `<h2>La familia de siete acordes</h2><p>Cada nota de la escala genera un acorde. Pensar en grados te deja cambiar de tonalidad sin reaprender la canción.</p>${[0, 1].map(m => { const k = T.enModo(E.k, m); return `<h3>${esc(largo(k))}</h3><div class="fila2">${T.acordes(m ? 'i ii° III iv v VI VII' : 'I ii iii IV V vi vii°', k).map(x => `<button class="gd f${x.f}" data-to="${esc(x.c)}">${esc(nom(x.c))}<small>${esc(x.g)}</small></button>`).join('')}</div>`; }).join('')}<p class="note">En un análisis de 100 canciones de rock, el acorde más usado después del I fue el IV, sobre todo justo antes de volver a casa.</p><h2>Cadencias: la puntuación de la frase</h2><div class="fis">${L.CADENCIAS.map(ficha).join('')}</div><h2>Recursos para sorprender</h2><div class="fis">${L.RECURSOS.map(ficha).join('')}</div><h2>Tipos de acorde y su color</h2><div class="ints">${L.TIPOS_AC.map(([x, t, d]) => { const c = M.root(E.k) + x; return `<button data-to="${esc(c)}"><b>${esc(nom(c))}</b><span>${t}</span><small>${d}</small></button>`; }).join('')}</div>`,
    escalas: () => { const mn = /^(menor|armonica|melodica|pentam|blues|dorico|frigio|locrio)$/.test(E.esc), r = M.root(mn ? T.relativa(E.k) : E.k), n = T.escala(E.esc, r); return `<label class="corto">Escala<select id="apE">${Object.entries(T.ESCALAS).map(([i, x]) => `<option value="${i}"${i === E.esc ? ' selected' : ''}>${x[0]}</option>`).join('')}</select></label><h2>${esc(M.es(r))}, ${T.ESCALAS[E.esc][0].toLowerCase()}</h2><p>${T.ESCALAS[E.esc][3]}</p><p class="gr">${n.map(x => esc(modo() === 'es' ? M.es(x) : x)).join(' – ')}</p><button id="apEs">Escuchar escala</button>${mastil(n)}<p class="note">La nota resaltada es la casa. En pantallas angostas, desliza el diapasón.</p><p>Las escalas dórica, frigia, lidia, mixolidia y locria son <button class="lk" data-tema="modos">modos griegos</button>. Allí ves de dónde sale cada una.</p>`; },
    melodia: () => `<h2>Unas notas descansan y otras piden moverse</h2><p>Toca cada grado para oírlo sobre la casa. Cuanto más alta la barra, más tensión.</p><div class="deg">${[...T.escala('mayor', M.root(E.k)), M.root(E.k)].map((x, i) => `<button data-de="${i}" class="${[0, 2, 4, 7].includes(i) ? 'f0' : 'f1'}" style="height:${54 + L.TENSION[i]}px" aria-label="Grado ${i + 1}, ${esc(M.es(x))}">${i + 1}<small>${esc(modo() === 'es' ? M.es(x) : x)}</small></button>`).join('')}</div>${textos(L.MELODIA)}<h2>Intervalos y su carácter</h2><p>El carácter es una convención útil, no una regla.</p><div class="ints">${L.INTERVALOS.map(([n, t, d]) => `<button data-in="${n}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>`,
    ritmo: () => `<h2>Rasgueos</h2><p>↓ abajo, ↑ arriba, × apagado. Los más grandes van acentuados.</p><div class="fis">${L.RASGUEOS.map(([t, p, b, x], i) => `<div class="fi"><h3>${t}</h3><p>${x}</p><button class="ej" data-ej="r${i}" data-ra="${i}" aria-label="Escuchar rasgueo ${t}"><span class="ras">${[...p].map(c => `<i class="${/[BA]/.test(c) ? 'ac' : ''}">${{ b: '↓', a: '↑', x: '×', '.': '·' }[c.toLowerCase()]}</i>`).join('')}</span></button></div>`).join('')}</div><h2>Géneros</h2><p>El género vive más en el ritmo, el bajo y los instrumentos que en los acordes. Tempos y progresiones son aproximados.</p><div class="fis">${L.GENEROS.map(ficha).join('')}</div>`,
    componer: () => CO.vista(),
    triadas, septimas, arpegios, modos, crear, analizar: analisis, oido,
    glosario: () => `<dl class="glo">${L.GLOSARIO.map(([t, x]) => `<dt>${t}</dt><dd>${x}</dd>`).join('')}</dl><h2>Fuentes</h2><ul class="fue">${L.FUENTES.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a></li>`).join('')}</ul><p class="note">Los tempos por género, las recetas y los consejos de composición son práctica común, no resultados de esos estudios.</p>`
  };
  function pinta() {
    $('apTe').innerHTML = TEMAS.map(([i, t]) => `<button data-tema="${i}" class="${i === E.tema ? 'on' : ''}" aria-pressed="${i === E.tema}">${t}</button>`).join('');
    $('apK').innerHTML = M.KEYS.slice(0, 12).map(k => `<option value="${k}"${k === E.k ? ' selected' : ''}>${esc(nomK(k))} / ${esc(nomK(T.relativa(k)))}</option>`).join('');
    $('apKL').hidden = ['analizar', 'glosario'].includes(E.tema) || (E.tema === 'componer' && !CO.conTono());
    caja.innerHTML = VER[E.tema](); marca();
  }
  function tema(t, sube = true) { if (!VER[t]) return; para(); clearTimeout(relO); q = null; libre = null; E.tema = t; anota(); pinta(); if (sube) $('v-aprender').scrollTop = 0; const b = $('apTe').querySelector('.on'); $('apTe').scrollLeft = b.offsetLeft - $('apTe').offsetLeft - 40; }

  $('v-aprender').addEventListener('click', e => {
    const b = e.target.closest('button,[data-rueda]'); if (!b) return; const d = b.dataset;
    if (d.tema) return tema(d.tema);
    if (d.co) return CO.clic(d);
    if (d.tri != null || d.q3 != null) { if (d.tri != null) E.tr.p = +d.tri; if (d.q3 != null) E.tr.q = +d.q3; anota(); pinta(); const r = 48 + E.tr.p; return oye3(T.TRIADAS[E.tr.q][1].map(x => r + x)); }
    if (d.r7 != null || d.q7 != null) { if (d.r7 != null) E.se.p = +d.r7; if (d.q7 != null) E.se.q = +d.q7; anota(); pinta(); const m = T.SEPTIMAS[E.se.q][1].map(x => 48 + E.se.p + x); return melodia(m, m, 380); }
    if (d.f7) { const m = d.f7.split(',').map((x, i) => T.CUATRO[i] + +x); return melodia(m, m, 380); }
    if (d.ai || d.ac) { para(); clearTimeout(relO); if (d.ai) E.ar.i = +d.ai; else E.ar.c = +d.ac; anota(); return pinta(); }
    if (d.f3) return oye3(d.f3.split(',').map((x, i) => T.GRUPOS[E.tr.s][1][i] + +x));
    if (d.mg || d.mm) { para(); clearTimeout(relO); if (d.mg) E.mg = +d.mg; else E.mm = +d.mm; anota(); return pinta(); }
    if (d.rueda) { para(); libre = d.rueda; toca(libre); return rueda(); }
    if (d.g) { libre = null; return pon(d.ej, d.t, lista([+d.m, d.g], d.k), +d.b); }
    if (d.ra) { const r = L.RASGUEOS[d.ra], igual = P?.id === d.ej; para(); if (igual) return; P = { id: d.ej, t: r[0], l: [...r[1]].map(() => ({})), bpm: r[2] }; const s = M.suena(pos(T.acorde('I', E.k))); let i = 0;
      const va = () => { idx = i; const c = r[1][i], arriba = /a/i.test(c), n = arriba ? s.slice(-4).reverse() : /b/.test(c) ? s.slice(-5) : s; if (/x/i.test(c)) rasgueo([]); else if (c !== '.') rasgueo(n); marca(); $('apN').textContent = nom(T.acorde('I', E.k)); i = (i + 1) % r[1].length; }; va(); reloj = setInterval(va, 30000 / r[2]); return; }
    if (d.to) { para(); return toca(d.to); }
    if (d.emo) { para(); E.emo = +d.emo; anota(); return pinta(); }
    if (d.de) { para(); const r = 48 + M.pc(M.root(E.k)); rasgueo([r, r + 4, r + 7, r + 12 + [0, 2, 4, 5, 7, 9, 11, 12][d.de]]); return; }
    if (d.in) { para(); clearTimeout(relO); ref(55); relO = setTimeout(() => { ref(55 + +d.in); relO = setTimeout(() => rasgueo([55, 55 + +d.in]), 750); }, 750); return; }
    if (d.parte) { const s = cancion(), z = T.analiza(s).partes[d.parte]; pon('p' + d.parte, z.n, z.d, s.bpm); return caja.querySelectorAll('[data-parte]').forEach(x => x.classList.toggle('on', P?.id === 'p' + x.dataset.parte)); }
    if (d.sec) { para(); E.sec = +d.sec; anota(); return pinta(); }
    if (d.mo) { const x = E.br[E.sec], de = x.m ? T.MENOR : T.MAYOR, a = x.m ? T.MAYOR : T.MENOR; if (x.m === +d.mo) return; para(); const mas = x.m ? 9 : 3; // mismo acorde, visto desde la otra casa
      return cambia(() => { x.a = x.a.map(g => Object.keys(a).find(y => a[y][1] === de[g][1] && a[y][0] === M.mod(de[g][0] + mas))).filter(Boolean); x.m = +d.mo; }); }
    if (d.ag) { para(); const x = E.br[E.sec]; toca(T.acorde(d.ag, T.enModo(E.k, x.m))); return cambia(() => { if (x.a.length < 32) x.a.push(d.ag); }); }
    if (d.qu) { para(); return cambia(() => E.br[E.sec].a.splice(+d.qu, 1)); }
    if (d.oi) { E.oido = d.oi; q = null; clearTimeout(relO); anota(); return pinta(); }
    if (d.re != null && q && q.ok == null) { q.ok = String(q.r) === d.re; const p = E.pts[E.oido] || [0, 0]; E.pts[E.oido] = [p[0] + q.ok, p[1] + 1]; anota(); return pinta(); }
    const HACE = {
      apGi: () => { E.gira = E.gira ? 0 : 1; anota(); $('apGi').classList.toggle('on', !!E.gira); $('apGi').setAttribute('aria-pressed', !!E.gira); rueda(); },
      ap3o: () => oye3(T.TRIADAS[E.tr.q][1].map(x => 48 + E.tr.p + x)),
      ap7o: () => { const m = T.SEPTIMAS[E.se.q][1].map(x => 48 + E.se.p + x); melodia(m, m, 380); },
      ap7c: () => { const m = T.SEPTIMAS[E.se.q][1].map(x => 48 + E.se.p + x); para(); clearTimeout(relO); rasgueo(m.slice(0, 3)); relO = setTimeout(() => rasgueo(m), 1300); },
      apAr: () => { const { s, n } = arpegio(), r = 48 + T.tono(n[0]), u = [...s, ...s.map(x => x + 12), 24].map(x => r + x); melodia([...u, ...u.slice(0, -1).reverse()], null, 260); },
      apMo: () => { para(); clearTimeout(relO); const { s, n } = T.modoDe(E.mg, M.root(E.k), !!E.mm), r = 48 + T.tono(n[0]), l = [...s, 12]; let i = 0; rasgueo([r, r + s[2], r + s[4]]); const va = () => { ref(r + 12 + l[i]); if (++i < l.length) relO = setTimeout(va, 330); else relO = setTimeout(() => rasgueo([r, r + s[2], r + s[4]]), 450); }; relO = setTimeout(va, 700); },
      apX: para, apNu: pregunta, apRe: repite,
      apEs: () => { para(); clearTimeout(relO); const n = T.escala(E.esc, M.root(/^(menor|armonica|melodica|pentam|blues|dorico|frigio|locrio)$/.test(E.esc) ? T.relativa(E.k) : E.k)), r = 48 + M.pc(n[0]), l = [...T.ESCALAS[E.esc][1], 12]; let i = 0; const va = () => { ref(r + l[i]); if (++i < l.length) relO = setTimeout(va, 330); }; va(); },
      apUs: () => { const x = L.EMOCIONES[E.emo]; tema('crear'); cambia(() => { [[0, 1], [2, 0]].forEach(([s, j]) => { E.br[s].m = x[1][j][0]; E.br[s].a = x[1][j][1].split(' '); }); E.bpm = x[1][0][2]; E.sec = 2; }); aviso(`Puse la receta de ${x[0].toLowerCase()} en el verso y el coro. Deshacer recupera tus acordes.`); },
      apOi: () => { const l = acs(E.br[E.sec]); if (l.length) pon('sec', SECC[E.sec], l, E.bpm); else aviso('Agrega al menos un acorde.'); },
      apTo: () => { const l = [0, 1, 2, 3, 2].flatMap(i => acs(E.br[i])); if (l.length) pon('toda', E.t || 'Tu canción', l, E.bpm); else aviso('Agrega al menos un acorde.'); },
      apDe: () => { if (!atras.length) return; JSON.parse(atras.pop()).forEach((x, i) => Object.assign(E.br[i], x)); anota(); pinta(); },
      apVa: () => { if (!confirm('¿Borrar este borrador? Las canciones guardadas no cambian.')) return; para(); atras = []; E.t = ''; E.br = SECC.map(n => ({ n, m: 0, a: [], t: '' })); E.sec = 0; anota(); pinta(); },
      apGu: () => { if (!E.br.some(x => x.a.length)) return aviso('Agrega al menos un acorde antes de guardar.'); para(); const eje = E.br[2].a.length ? E.br[2] : E.br.find(x => x.a.length); guarda({ t: E.t.trim() || 'Mi canción nueva', x: T.escribe(E.br, E.k), key: T.enModo(E.k, eje.m), bpm: E.bpm }); }
    };
    HACE[b.id]?.();
  });
  $('v-aprender').addEventListener('input', e => { if (e.target.tagName !== 'SELECT' && CO.teclea(e.target)) return; const i = e.target.id, v = e.target.value; if (i === 'apTi') E.t = v; else if (i === 'apLe') E.br[E.sec].t = v.slice(0, 5000); else if (i === 'apBp') { if (+v >= 40 && +v <= 220) E.bpm = Math.round(+v); } else return; anota(); });
  $('v-aprender').addEventListener('change', e => { if (e.target.id === 'coN') return CO.teclea(e.target); const i = e.target.id, v = e.target.value; if (i === 'apK') { para(); clearTimeout(relO); E.k = v; E.tr = { ...E.tr, p: M.pc(M.root(v)), q: 0 }; E.se = { p: M.pc(M.root(v)), q: 0 }; vistas = null; libre = null; q = null; } else if (i === 'apE') E.esc = v; else if (i === 'ap3c') E.tr.s = +v; else if (i === 'apS') { para(); elige(v); } else if (i === 'apBp') { e.target.value = E.bpm; return; } else return; anota(); pinta(); });
  return { pinta, para: () => { if (P) para(); CO.calla(); clearTimeout(relO); }, tema };
}
