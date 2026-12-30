// Componer: encuesta, plan de la canción, instrucciones para una IA y taller para escribir a mano con conteo de sílabas.
import * as M from './musica.js';
import * as T from './teoria.js';
import * as L from './lecciones.js';
import { mide, rima } from './metrica.js';
const { esc } = M;

// ---------- Encuesta ----------
// Tipos: corto, largo, una (se elige una opción), varias.
const EMO = L.EMOCIONES.map(x => x[0]);
export const PASOS = [
  ['La idea', 'Lo que quieres decir. No tiene que sonar bonito todavía.', [
    ['idea', 'corto', 'Completa la frase: «Quiero decir que…»', 'extraño la casa donde crecí'],
    ['historia', 'largo', '¿Qué pasó? Cuéntalo como se lo contarías a un amigo', 'Volví al barrio después de diez años y ya no conocía a nadie…'],
    ['para', 'varias', '¿Para qué la escribes?', ['Desahogarme', 'Dedicarla', 'Contar una historia', 'Hacer bailar', 'Celebrar a alguien', 'Denunciar algo', 'Dar ánimo', 'Hacer reír']],
    ['quien', 'corto', '¿Es para alguien o para una ocasión?', 'para mi mamá, en su cumpleaños'],
    ['efecto', 'corto', '¿Qué quieres que haga o piense quien la escuche?', 'que llame a su casa']]],
  ['La escena', 'De aquí salen las imágenes. Mientras más concreto, mejor.', [
    ['lugar', 'corto', '¿Dónde y a qué hora ocurre?', 'la esquina de la tienda, a las seis de la tarde'],
    ['objetos', 'corto', '¿Qué objetos hay ahí? Anota tres', 'una silla roja, un radio viejo, un pocillo roto'],
    ['sentidos', 'corto', '¿Qué se oye, qué huele, qué se siente en la piel?', 'olor a arepa, lluvia en el zinc'],
    ['accion', 'corto', '¿Qué está haciendo la persona en ese momento?', 'se para frente a la puerta y no toca'],
    ['frase', 'corto', '¿Alguien dijo algo que no se te olvida?', '«Cierre bien cuando salga»']]],
  ['La emoción', 'Una canción que se mueve de un ánimo a otro atrapa más que una quieta.', [
    ['em1', 'una', '¿Cómo empieza?', EMO],
    ['em2', 'una', '¿Cómo termina?', EMO],
    ['contra', 'corto', '¿Qué cambia en el camino?', 'entiende que la casa era la gente'],
    ['final', 'una', '¿Cómo quieres cerrar la historia?', ['Se resuelve', 'Queda abierta', 'Vuelve al principio', 'Con una sorpresa']]]],
  ['La voz', 'Quién canta y cómo habla.', [
    ['narra', 'una', '¿Quién cuenta la historia?', ['Yo, que la viví', 'Alguien que la vio', 'La otra persona', 'Un nosotros', 'Dos voces']],
    ['trato', 'una', '¿A quién le habla?', ['A un «vos»', 'A un «tú»', 'A un «usted»', 'A un grupo', 'A nadie, solo cuenta']],
    ['tiempo', 'una', '¿En qué tiempo?', ['Pasado', 'Presente', 'Del pasado al presente', 'Futuro']],
    ['tono', 'varias', '¿Con qué tono?', ['Conversado', 'Poético', 'Directo', 'Con humor', 'Íntimo', 'Crudo', 'Solemne']],
    ['registro', 'una', '¿Dónde te queda cómoda la voz?', ['Grave', 'Media', 'Aguda', 'No sé']],
    ['propias', 'corto', 'Palabras o expresiones tuyas que deberían aparecer', 'parce, solar, trasnocho'],
    ['evitar', 'corto', 'Palabras o temas que no quieres', 'nada de «corazón»']]],
  ['La música', 'El género decide el tempo y cuánto cabe en cada verso.', [
    ['gen', 'una', '¿Qué género?', null],
    ['est', 'una', '¿Qué estilo?', null], // solo aparece si el género tiene variantes
    ['energia', 'una', '¿Con cuánta energía?', ['Suave', 'Media', 'Alta']],
    ['dura', 'una', '¿Qué tan larga?', ['Corta', 'Normal', 'Larga']],
    ['ref', 'corto', '¿A qué canciones o artistas se parece el ambiente?', 'solo como referencia, sin copiar'],
    ['ya', 'largo', '¿Ya tienes algo escrito, un coro o una melodía? Anótalo', 'Tengo el coro: …']]],
  ['La forma', 'Lo que no sepas, déjalo en «Recomiéndame».', [
    ['titulo', 'corto', 'Título o frase que se tiene que quedar pegada', 'La puerta sin llave'],
    ['coro', 'corto', '¿Qué dice el coro en una sola línea?', 'esa casa sigue abierta para mí'],
    ['giro', 'corto', '¿Qué se descubre al final, en el puente?', 'la llave siempre la tuve yo'],
    ['forma', 'una', '¿Qué estructura?', ['Recomiéndame', 'Verso y coro', 'Con precoro', 'Estrofas sin coro', 'AABA']],
    ['rima', 'una', '¿Qué rima?', ['Recomiéndame', 'Asonante', 'Consonante', 'Libre']]]]
];

// ---------- Géneros ----------
// Pies: cuántas casillas tiene un verso (l), en cuál cae el último acento (u), cada cuántas hay un tiempo fuerte (f), casillas por minuto a 1 bpm (v) y compases (c).
const PIE = {
  cuatro: { n: '4/4', l: 16, u: 8, f: 4, v: 2, c: 2 }, veloz: { n: '4/4', l: 16, u: 8, f: 4, v: 1, c: 4 }, tres: { n: '3/4', l: 12, u: 6, f: 3, v: 1, c: 4 }, seis: { n: '6/8', l: 12, u: 6, f: 3, v: 3, c: 2 }, rap: { n: '4/4', l: 16, u: 12, f: 4, v: 4, c: 1 }
};
// nombre: [bpm mínimo, bpm máximo, pie, versos por estrofa, versos del coro, sílabas del verso, sílabas del coro, forma, rima, instrumentos]
export const GEN = {
  'Balada': [62, 86, 'cuatro', 4, 4, 10, 8, 'Con precoro', 'Asonante', 'guitarra acústica o piano, bajo y batería que entra en el coro'],
  'Pop': [90, 122, 'cuatro', 4, 4, 9, 8, 'Con precoro', 'Asonante', 'guitarras limpias, sintetizador, bajo y batería'],
  'Rock': [100, 145, 'cuatro', 4, 4, 9, 7, 'Verso y coro', 'Asonante', 'guitarras eléctricas, bajo y batería'],
  'Bolero': [70, 100, 'cuatro', 4, 4, 11, 8, 'AABA', 'Consonante', 'requinto, guitarra, maracas y bongó'],
  'Bachata': [115, 138, 'cuatro', 4, 4, 9, 8, 'Con precoro', 'Asonante', 'requinto arpegiado, bajo, bongó y güira'],
  'Vallenato': [95, 122, 'cuatro', 8, 4, 10, 8, 'Verso y coro', 'Asonante', 'acordeón, caja, guacharaca y bajo'],
  'Cumbia': [82, 108, 'cuatro', 4, 4, 8, 8, 'Verso y coro', 'Asonante', 'gaita o acordeón, tambora, maracas y bajo'],
  'Salsa': [160, 205, 'veloz', 6, 2, 8, 8, 'Montuno', 'Asonante', 'piano en montuno, bajo tumbao, congas, timbal y metales'],
  'Reguetón': [86, 102, 'cuatro', 8, 4, 8, 7, 'Verso y coro', 'Asonante', 'patrón dembow, bajo profundo y sintetizador'],
  'Rap': [82, 98, 'rap', 8, 4, 13, 11, 'Verso y coro', 'Consonante', 'batería con bombo y caja marcados, bajo y una muestra melódica'],
  'Ranchera vals': [95, 140, 'tres', 4, 4, 8, 8, 'Verso y coro', 'Consonante', 'guitarras, guitarrón, violines y trompetas'],
  'Bambuco': [80, 108, 'seis', 4, 4, 8, 8, 'Verso y coro', 'Consonante', 'tiple, bandola y guitarra'],
  'Trova o canción de autor': [72, 112, 'cuatro', 4, 4, 8, 8, 'Estrofas sin coro', 'Consonante', 'voz y guitarra'],
  'Metal': [130, 180, 'veloz', 4, 4, 8, 7, 'Con precoro', 'Asonante', 'guitarras distorsionadas en quintas, bajo y doble bombo']
};
PASOS[4][2][0][3] = Object.keys(GEN);
// Variantes: los mismos datos del género y, al final, cómo suele escribirse la letra.
export const ESTILOS = {
  'Balada': {
    'Balada pop': [66, 88, 'cuatro', 4, 4, 10, 8, 'Con precoro', 'Asonante', 'piano, guitarra acústica, cuerdas suaves y batería que entra en el coro', 'Confesión directa, en primera persona, con un coro fácil de recordar.'],
    'Balada rock': [64, 84, 'cuatro', 4, 4, 9, 7, 'Con precoro', 'Asonante', 'guitarra limpia en el verso, guitarras distorsionadas en el coro, bajo, batería y solo de guitarra', 'Verso contenido y coro para cantar a todo pulmón, con vocales abiertas en las notas largas.'],
    'Balada romántica': [60, 78, 'cuatro', 4, 4, 11, 9, 'Verso y coro', 'Consonante', 'piano, cuerdas, bajo y batería suave', 'Frases largas y melódicas, trato cercano y una declaración clara en el coro.'],
    'Balada acústica': [62, 86, 'cuatro', 4, 4, 9, 8, 'Verso y coro', 'Asonante', 'voz y guitarra arpegiada', 'Íntima y conversada, con detalles pequeños y pocas palabras.'],
    'Balada en 6/8': [50, 70, 'seis', 4, 4, 10, 8, 'Con precoro', 'Asonante', 'piano o guitarra en arpegio de seis, bajo, batería y coros', 'Frases que se mecen, con la palabra importante al comienzo de cada grupo de tres.']
  },
  'Pop': {
    'Pop bailable': [116, 128, 'cuatro', 4, 4, 8, 7, 'Con precoro', 'Asonante', 'bombo en cada pulso, bajo sintetizado, palmas y sintetizadores', 'Frases cortas, repetición y un gancho que se entienda a la primera.'],
    'Pop rock': [104, 136, 'cuatro', 4, 4, 9, 8, 'Con precoro', 'Asonante', 'guitarras eléctricas con poca distorsión, bajo y batería', 'Historia clara en el verso y coro abierto y melódico.'],
    'Pop latino': [92, 112, 'cuatro', 4, 4, 9, 8, 'Con precoro', 'Asonante', 'guitarra acústica, percusión latina, bajo y teclados', 'Coqueta y cercana, con imágenes del cuerpo, la calle o el mar.'],
    'Synthpop': [100, 124, 'cuatro', 4, 4, 8, 7, 'Con precoro', 'Asonante', 'sintetizadores, caja de ritmos y bajo sintetizado', 'Imágenes nocturnas y urbanas, tono algo distante.'],
    'Indie pop': [88, 118, 'cuatro', 4, 4, 9, 8, 'Verso y coro', 'Asonante', 'guitarras con eco, bajo melódico, batería seca y teclado', 'Observaciones cotidianas, un poco de ironía y títulos inesperados.']
  },
  'Rock': {
    'Rock clásico': [108, 138, 'cuatro', 4, 4, 9, 7, 'Verso y coro', 'Asonante', 'dos guitarras eléctricas, bajo, batería y solo de guitarra', 'Actitud, carretera o noche. El coro responde al riff.'],
    'Rock and roll': [150, 185, 'veloz', 4, 4, 8, 8, 'Verso y coro', 'Consonante', 'guitarra, piano, contrabajo o bajo y batería con swing', 'Juguetona, con rima marcada y ganas de bailar.'],
    'Punk': [165, 205, 'veloz', 4, 4, 8, 6, 'Verso y coro', 'Consonante', 'guitarra distorsionada en quintas, bajo y batería rápida', 'Directa, frases cortas y coro para gritar en grupo.'],
    'Rock alternativo': [92, 128, 'cuatro', 4, 4, 9, 7, 'Con precoro', 'Libre', 'guitarras limpias y distorsionadas en contraste, bajo y batería', 'Imágenes sueltas y dudas sin explicar. Verso bajo y coro fuerte.'],
    'Grunge': [84, 122, 'cuatro', 4, 4, 8, 6, 'Verso y coro', 'Libre', 'guitarra muy distorsionada, bajo grueso y batería cruda', 'Desencanto, frases cortadas y un coro que repite pocas palabras.'],
    'Rock en español': [104, 136, 'cuatro', 4, 4, 9, 8, 'Con precoro', 'Asonante', 'guitarras eléctricas, bajo melódico, batería y teclado', 'Metáforas con calle, crítica o amor sin dulzura.'],
    'Folk rock': [88, 122, 'cuatro', 8, 4, 9, 8, 'Verso y coro', 'Asonante', 'guitarra acústica, armónica, bajo y batería ligera', 'Cuenta una historia con personajes y lugares.'],
    'Blues rock': [76, 116, 'seis', 4, 4, 9, 8, 'Estrofas sin coro', 'Consonante', 'guitarra con riffs, bajo caminante, batería en tresillos y órgano', 'Una queja con humor. El verso deja espacio para que la guitarra conteste.'],
    'Rock progresivo': [80, 130, 'cuatro', 8, 4, 11, 8, 'Con precoro', 'Libre', 'guitarras, teclados, bajo protagonista y batería con cambios', 'Relato largo o conceptual, con secciones que cambian de ánimo.']
  }
};
const datos = r => { const e = ESTILOS[r.gen]?.[r.est]; return e ? [r.est, e] : GEN[r.gen] ? [r.gen, GEN[r.gen]] : ['Balada', GEN.Balada]; };

const FORMAS = { 'Verso y coro': 'V1 C V2 C P C', 'Con precoro': 'V1 R C V2 R C P C', 'Estrofas sin coro': 'V1 V2 V3', 'AABA': 'V1 V2 P V3', 'Montuno': 'V1 V2 C S C S C' };
const NOMBRE = { V1: 'Verso 1', V2: 'Verso 2', V3: 'Verso 3', R: 'Precoro', C: 'Coro', P: 'Puente', S: 'Soneo' };
const RIMAS = { Consonante: { 2: 'AA', 4: 'ABAB', 6: 'ABABCC', 8: 'ABABCDCD' }, Asonante: { 2: 'AA', 4: 'ABCB', 6: 'ABCBDB', 8: 'ABCBDEFE' }, Rap: { 2: 'AA', 4: 'AABB', 6: 'AABBCC', 8: 'AABBCCDD', 16: 'AABBCCDDEEFFGGHH' } };

// Todo lo que se deduce de las respuestas. n: cambios de sílabas hechos por el usuario; va: cuál de las dos vueltas de acordes.
export function plan(r, k = 'C', n = {}, va = {}) {
  const [gen, g] = datos(r), pie = PIE[g[2]], bpm = Math.round(g[0] + (g[1] - g[0]) * ({ Suave: .15, Alta: .85 }[r.energia] ?? .5));
  const forma = !r.forma || r.forma === 'Recomiéndame' ? g[7] : r.forma, tipo = !r.rima || r.rima === 'Recomiéndame' ? g[8] : r.rima;
  let orden = FORMAS[forma].split(' ');
  if (r.dura === 'Corta') orden = { 'Verso y coro': 'V1 C V2 C', 'Con precoro': 'V1 R C V2 C', 'Estrofas sin coro': 'V1 V2', 'AABA': 'V1 P V2', 'Montuno': 'V1 C S C' }[forma].split(' ');
  if (r.dura === 'Larga') orden = { 'Verso y coro': 'V1 C V2 C V3 C P C', 'Con precoro': 'V1 R C V2 R C V3 C P C', 'Estrofas sin coro': 'V1 V2 P V3', 'AABA': 'V1 V2 P V3 P V3', 'Montuno': 'V1 V2 V3 C S C S C' }[forma].split(' ');
  const e1 = Math.max(0, EMO.indexOf(r.em1 || r.em2 || 'Nostalgia')), e2 = r.em2 ? EMO.indexOf(r.em2) : e1, alt = e1 === e2 ? 1 : 0, vu = (e, i) => L.EMOCIONES[e][1][i % 2];
  const seg = 60 / (bpm * pie.v), cuantos = (t, e) => t === 'V' ? e : t === 'C' ? g[4] : t === 'S' ? 4 : 2 + (t === 'P' && g[3] > 2 ? 2 : 0), largoDe = e => orden.reduce((s, x) => s + cuantos(x[0], e), 0) * pie.l * seg / 60;
  // Si la letra queda muy corta para lo pedido, las estrofas crecen.
  const meta = { Corta: 1, Larga: 2.75 }[r.dura] || 1.8; let est = g[3]; if (largoDe(est) < meta && est < 8) est = 8; if (largoDe(est) < meta && gen === 'Rap') est = 16;
  const partes = {};
  for (const id of ['V1', 'V2', 'V3', 'R', 'C', 'S', 'P'].filter(x => orden.includes(x))) {
    const t = id[0], ver = cuantos(t, est), base = { V: g[5], C: g[6], S: g[5], R: Math.max(6, g[6] - 1), P: g[5] }[t], sil = n[t] || base;
    const [mi, gr] = t === 'V' ? vu(e1, va.V || 0) : t === 'C' || t === 'S' ? vu(e2, (va.C || 0) + alt) : L.EMOCIONES[t === 'R' ? e1 : e2][1][0][0] ? [1, t === 'R' ? 'iv VI iv V' : 'VI VII iv V'] : [0, t === 'R' ? 'ii IV ii V' : 'vi IV ii V'];
    const esq = tipo === 'Libre' ? 'X'.repeat(ver) : (gen === 'Rap' ? RIMAS.Rap : RIMAS[tipo])[ver];
    partes[id] = { id, t, nombre: NOMBRE[id], ver, sil, esq, mi, gr, ac: T.acordes(gr, T.enModo(k, mi)).map(x => x.c) };
  }
  return { gen, g, pie, bpm, forma, tipo, orden, partes, e1: EMO[e1], e2: EMO[e2], seg, min: Math.max(1, Math.round(largoDe(est) * 4)) / 4, mi: (partes.C || partes.V1).mi };
}
// El molde de un verso: en qué sílabas cae el tiempo fuerte, contando hacia atrás desde el último acento.
export const fuertes = (n, pie) => Array.from({ length: n }, (_, i) => (n - 2 - i) % pie.f === 0);
const molde = (n, pie) => fuertes(n, pie).map(x => x ? 'TA' : 'ta').join('-');
const duracion = m => { const a = Math.floor(m), b = Math.round((m - a) * 60); return `${a} min${b ? ` ${b} s` : ''}`; };

// ---------- Qué va en cada verso ----------
const cita = x => x ? `: «${x.trim().replace(/[«»]/g, '')}»` : '';
function tareas(p, r) {
  const A = {
    V1: [`Ubica: lugar y hora${cita(r.lugar)}.`, `Muestra un objeto${cita(r.objetos)}.`, `Alguien hace algo${cita(r.accion)}.`, 'Deja una pregunta que el coro va a contestar.', `Lo que se oye, huele o se siente${cita(r.sentidos)}.`, `Lo que alguien dijo${cita(r.frase)}.`, 'Qué hiciste o qué callaste.', 'Acércate al coro sin decir su frase.'],
    V2: ['Otro momento u otro lugar. No repitas el primer verso.', 'El mismo objeto, ahora distinto.', `Lo que cambió en ti${cita(r.contra)}.`, 'Una línea que haga sonar diferente el mismo coro.', 'Un dato nuevo de la historia.', 'La consecuencia.', 'Lo que no dijiste antes.', 'Vuelve a apuntar hacia el coro.'],
    V3: ['Mira todo desde hoy.', `Vuelve a la escena del comienzo${cita(r.lugar)}.`, 'Di qué quedó.', `Cierra${{ 'Queda abierta': ' con una pregunta', 'Vuelve al principio': ' con la imagen del primer verso', 'Con una sorpresa': ' con lo que nadie espera' }[r.final] || ' la historia'}.`, 'Un detalle que solo tú sabes.', 'Lo que harías distinto.', 'Lo que ya no pesa.', 'Última imagen.'],
    R: ['Sube la tensión con frases cortas.', 'Quédate a punto de decirlo.'],
    C: [`El título o la frase central${cita(r.titulo || r.coro || r.idea)}.`, `Por qué importa${r.titulo && r.coro ? cita(r.coro) : ''}.`, 'Lo mismo, dicho desde el otro lado.', 'Remata con el título o con la idea que se queda.'],
    P: [`Otro punto de vista${cita(r.giro)}.`, 'Di lo que no habías dicho en toda la canción.', 'Baja la voz: frase corta.', 'Prepara el regreso.'],
    S: ['Responde al coro como si conversaras.', 'Exagera, bromea o aconseja.', 'Nombra un detalle de la historia.', 'Entrega otra vez al coro.']
  }[p.id];
  return Array.from({ length: p.ver }, (_, i) => A[i % A.length]);
}
const FUNC = { V1: 'Cuenta el hecho con imágenes.', V2: 'Avanza la historia; no repite el primero.', V3: 'Mira todo desde hoy.', R: 'Sube la tensión y evita descansar.', C: 'La idea central. La letra no cambia y lleva el título.', P: 'El giro: dice algo nuevo.', S: 'Respuestas del cantante al coro. Cambian cada vez.' };
const FINAL = p => p.t === 'C' || p.t === 'P' ? 'En los versos pares, terminar en aguda suena a cierre firme.' : 'Si el verso 1 termina en llana, el mismo verso en el 2 también.';

// ---------- Instrucciones para la IA ----------
export const ENTREGA = [['letra', 'Letra completa'], ['acordes', 'Acordes sobre la letra'], ['conteo', 'Conteo de sílabas'], ['notas', 'Consejos para cantarla'], ['titulos', 'Cinco títulos'], ['estilo', 'Texto de estilo para generar la música']];
export function instrucciones(r, pl, ent = ['letra', 'acordes'], nom = c => c, tono = '') {
  const l = (t, v) => { v = Array.isArray(v) ? v.join(', ') : v?.trim(); return v ? `- ${t}: ${v}` : ''; }, bloque = (t, a) => { a = a.filter(Boolean); return a.length ? `## ${t}\n${a.join('\n')}` : ''; };
  const pr = pl.partes, seccion = p => `- [${p.nombre}] ${p.ver} versos de ${p.sil} sílabas métricas. ${pl.tipo === 'Libre' ? 'Sin rima obligatoria' : `Rima ${pl.tipo.toLowerCase()}, esquema ${p.esq}`}. Acordes: ${p.ac.map(nom).join(' – ')}. ${FUNC[p.id]}`;
  return [
    'Eres un letrista con mucho oficio en canción en español. Vas a escribir conmigo una letra original. La canción es mía: usa mis datos, mis palabras y mi manera de hablar.',
    'Si te falta un dato que cambiaría la canción, hazme primero máximo tres preguntas y espera mi respuesta. Si no, empieza.',
    bloque('La idea', [l('Quiero decir que', r.idea), l('Lo que pasó', r.historia), l('Para qué la escribo', r.para), l('Para quién u ocasión', r.quien), l('Lo que quiero provocar', r.efecto)]),
    bloque('La escena', [l('Lugar y hora', r.lugar), l('Objetos', r.objetos), l('Sonidos, olores, sensaciones', r.sentidos), l('Lo que está pasando', r.accion), l('Una frase real', r.frase)]),
    bloque('La emoción', [`- Empieza en ${pl.e1.toLowerCase()} y termina en ${pl.e2.toLowerCase()}.`, l('Lo que cambia', r.contra), l('Final', r.final)]),
    bloque('La voz', [l('Quién cuenta', r.narra), l('A quién le habla', r.trato), l('Tiempo', r.tiempo), l('Tono', r.tono), l('Registro de voz', r.registro === 'No sé' ? '' : r.registro), l('Expresiones que deben aparecer', r.propias), l('Lo que no debe aparecer', r.evitar)]),
    bloque('La música', [`- Género: ${pl.gen}. Compás ${pl.pie.n}, cerca de ${pl.bpm} bpm.`, tono ? `- Tonalidad: ${tono}.` : '', `- Instrumentos: ${pl.g[9]}.`, pl.g[10] ? `- Manera de escribir del estilo: ${pl.g[10]}` : '', l('Referencias de ambiente, no para imitar ni citar', r.ref), l('Lo que ya tengo, consérvalo', r.ya)]),
    bloque('Estructura', [`- Orden: ${pl.orden.map(x => pr[x].nombre).join(', ')}.`, ...Object.values(pr).map(seccion), l('Título o gancho', r.titulo), l('Lo que dice el coro', r.coro), l('El giro del puente', r.giro)]),
    bloque('Reglas de oficio', [
      '- Cuenta sílabas métricas: une vocales entre palabras (sinalefa), suma una si el verso termina en aguda y resta una si termina en esdrújula. Se acepta una de diferencia.',
      `- El último acento de cada verso cae en el tiempo fuerte. Molde del verso: ${molde(pr.V1.sil, pl.pie)}.${pr.C ? ` Molde del coro: ${molde(pr.C.sil, pl.pie)}.` : ''} Las sílabas TA piden palabras con acento, no artículos ni preposiciones.`,
      '- Los versos que ocupan el mismo lugar en cada estrofa miden lo mismo y terminan igual (los dos en llana o los dos en aguda).',
      '- Muestra con objetos, lugares y acciones. No nombres la emoción si la puedes mostrar.',
      '- Orden natural de las palabras. No tuerzas una frase para que rime.',
      '- Evita rimas gastadas (corazón/razón, amor/dolor, vida/herida), rimas de verbos iguales (-ando, -aba) y frases hechas.',
      '- No uses en el verso las palabras clave del coro. El verso prepara y el coro resuelve.',
      '- Todo debe ser original. No copies ni parafrasees canciones existentes ni imites a un artista.']),
    bloque('Qué me entregas', [
      ent.includes('letra') || ent.includes('acordes') ? '- La letra completa, con el nombre de cada parte entre corchetes, por ejemplo [Verso 1], y sin comentarios en medio.' : '',
      ent.includes('acordes') ? '- Los acordes en una línea aparte, encima de la letra, justo sobre la sílaba donde cambian. Usa cifrado americano (C, Am, F#m).' : '',
      ent.includes('conteo') ? '- Aparte, una tabla con cada verso, sus sílabas métricas y si termina en aguda, llana o esdrújula.' : '',
      ent.includes('notas') ? '- Aparte, dónde respirar, qué palabra subrayar y dónde ir suave o a plena voz.' : '',
      ent.includes('titulos') ? '- Cinco títulos posibles, de siete sílabas o menos.' : '',
      ent.includes('estilo') ? '- Un texto de estilo en inglés, de máximo 200 caracteres, para un generador de música: género, tempo, voz e instrumentos. Sin nombres de artistas.' : '',
      '- Al final, el verso que te parece más débil y dos alternativas.'])
  ].filter(Boolean).join('\n\n');
}

// ---------- Lo escrito, con los acordes en su sílaba ----------
export function conAcordes(v, p, i, pie) {
  const por = pie.c === 1 ? 1 : 2, c = Array.from({ length: por }, (_, j) => p.ac[(i * por + j) % p.ac.length]), t = v.replace(/[\[\]#]/g, '').trim(); if (!t) return c.map(x => `[${x}]`).join(' ');
  const m = mide(t), b = por === 2 && m.ult > 0 ? m.s[m.ult].i : 0;
  return b ? `[${c[0]}]${t.slice(0, b)}[${c[1]}]${t.slice(b)}` : `[${c[0]}]${t}${por === 2 ? ` [${c[1]}]` : ''}`;
}
export const cancionEscrita = (pl, le) => pl.orden.map(id => { const p = pl.partes[id]; return `#${p.nombre}\n` + Array.from({ length: p.ver }, (_, i) => conAcordes(le[id]?.[i] || '', p, i, pl.pie)).join('\n'); }).join('\n');

// ---------- Pantallas ----------
export function creaCompositor({ $, C, anota, pinta, nom, largo, clave, toca, nota, para, aviso, guarda, agrega, metodo }) {
  const c = () => C(), pl = () => plan(c().r, clave(), c().n, c().va), lleno = id => { const v = c().r[id]; return Array.isArray(v) ? v.length : !!v?.trim?.(); };
  const cuantas = () => PASOS.flatMap(p => p[2]).filter(x => x[0] !== 'est' && lleno(x[0])).length, TOTAL = PASOS.flatMap(p => p[2]).length - 1;
  let rel;
  const calla = () => { clearTimeout(rel); document.querySelectorAll('#v-aprender .sil .va').forEach(x => x.classList.remove('va')); };

  const chips = (id, ops, v, tipo) => `<div class="chips env" role="group">${ops.map(o => { const on = tipo === 'varias' ? (v || []).includes(o) : v === o; return `<button data-co="op" data-id="${id}" data-v="${esc(o)}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(o)}</button>`; }).join('')}</div>`;
  const campo = ([id, tipo, q, x]) => { const v = c().r[id]; if (id === 'est') { x = Object.keys(ESTILOS[c().r.gen] || {}); if (!x.length) return ''; q = `¿Qué estilo de ${c().r.gen.toLowerCase()}?`; } return tipo === 'una' || tipo === 'varias' ? `<fieldset><legend>${esc(q)}${tipo === 'varias' ? ' <small>Puedes elegir varias</small>' : ''}</legend>${chips(id, x, v, tipo)}</fieldset>` : `<label class="preg">${esc(q)}${tipo === 'largo' ? `<textarea rows="4" maxlength="3000" data-cor="${id}" placeholder="${esc(x)}">${esc(v || '')}</textarea>` : `<input maxlength="300" autocomplete="off" data-cor="${id}" placeholder="${esc(x)}" value="${esc(v || '')}">`}</label>`; };

  const inicio = () => `<h2>Componer una canción</h2><p class="lead">Responde lo que sepas y la app te arma el plan: estructura, sílabas, rima, tempo y acordes. Después eliges si la escribes tú o si llevas las instrucciones a una IA.</p>
<div class="row"><button class="main" data-co="ir" data-v="0">${cuantas() ? 'Seguir con las preguntas' : 'Empezar'}</button>${cuantas() ? '<button data-co="ver" data-v="plan">Ver mi plan</button><button data-co="nueva">Empezar otra</button>' : ''}</div><p class="note">Son ${PASOS.length} pasos y ninguna pregunta es obligatoria. Lo que respondas se queda en este navegador.</p>
<details class="caja que"><summary><span><b>Cómo se compone, paso a paso</b><small>El método, las partes y consejos de letra</small></span></summary><div class="pila">${metodo()}</div></details>`;

  const pregunta = () => { const i = c().p, [t, x, q] = PASOS[i]; return `<div class="pasos6" role="group" aria-label="Pasos">${PASOS.map((p, j) => `<button data-co="ir" data-v="${j}" class="${j === i ? 'on' : ''}" aria-current="${j === i ? 'step' : 'false'}"><span>${j + 1}</span>${p[0]}</button>`).join('')}</div>
<h2>${t}</h2><p class="lead">${x}</p><div class="encu">${q.map(campo).join('')}</div>
<div class="row sep">${i ? `<button data-co="ir" data-v="${i - 1}">Atrás</button>` : '<button data-co="ver" data-v="inicio">Atrás</button>'}${i < PASOS.length - 1 ? `<button class="main" data-co="ir" data-v="${i + 1}">Siguiente</button><button data-co="ver" data-v="plan">Ir al plan</button>` : '<button class="main" data-co="ver" data-v="plan">Ver mi plan</button>'}</div>`; };

  const tono = p => largo(T.enModo(clave(), p.mi));
  const verPlan = () => { const p = pl(); return `<h2>${esc(c().r.titulo?.trim() || 'Tu plan')}</h2><p class="lead">${esc(p.gen)}, ${p.bpm} bpm en ${p.pie.n}, ${esc(tono(p))}. Va de ${p.e1.toLowerCase()} a ${p.e2.toLowerCase()}. La letra cantada de corrido dura cerca de ${duracion(p.min)}, sin introducción ni solos.${p.g[10] ? ` ${p.g[10]}` : ''}</p>
${cuantas() < 6 ? `<p class="hint">Respondiste ${cuantas()} de ${TOTAL}. El plan ya sirve, pero con la idea, la escena y las emociones queda mucho más tuyo.</p>` : ''}
<div class="duo"><div class="caja"><h2>Sacar el lápiz</h2><p>Escribes tú, verso por verso. La app te dice qué va en cada uno, cuenta las sílabas y revisa la rima.</p><button class="main" data-co="ver" data-v="lapiz">Escribir yo</button></div><div class="caja"><h2>Con ayuda de una IA</h2><p>Copias unas instrucciones hechas con tus respuestas y las pegas en la IA que uses.</p><button class="main" data-co="ver" data-v="ia">Ver instrucciones</button></div></div>
<h2>Estructura</h2><ol class="orden">${p.orden.map(x => `<li class="o${x[0]}">${p.partes[x].nombre}</li>`).join('')}</ol>
<div class="fis">${Object.values(p.partes).map(x => `<div class="fi"><h3>${x.nombre}</h3><p>${FUNC[x.id]}</p><p>${x.ver} versos de ${x.sil} sílabas. ${p.tipo === 'Libre' ? 'Sin rima obligatoria.' : `Rima ${p.tipo.toLowerCase()} ${x.esq}.`}</p><div class="row"><button data-co="oye" data-v="${x.id}">Escuchar</button><b class="acs">${esc(x.ac.map(nom).join('  '))}</b></div></div>`).join('')}</div>
<div class="row sep"><button data-co="ir" data-v="0">Cambiar respuestas</button></div><p class="note">Las medidas y los tempos son puntos de partida según el género, no reglas. La tonalidad se cambia arriba.</p>`; };

  const texto = () => instrucciones(c().r, pl(), c().ent, x => x, tono(pl()));
  const ia = () => `<h2>Instrucciones para la IA</h2><p class="lead">Copia el texto y pégalo en un chat nuevo. Puedes cambiarlo antes de copiar.</p><fieldset><legend>¿Qué quieres que te entregue?</legend><div class="chips env" role="group">${ENTREGA.map(([i, t]) => `<button data-co="ent" data-v="${i}" class="${c().ent.includes(i) ? 'on' : ''}" aria-pressed="${c().ent.includes(i)}">${t}</button>`).join('')}</div></fieldset>
<label>Instrucciones<textarea id="coTx" rows="16" spellcheck="false">${esc(texto())}</textarea></label>
<div class="row"><button class="main" data-co="copia">Copiar instrucciones</button>${navigator.share ? '<button data-co="manda">Compartir</button>' : ''}<a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Abrir Claude</a><a class="btn" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Abrir ChatGPT</a><a class="btn" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer">Abrir Gemini</a></div>
<h2>Cuando tengas la letra</h2><p>Cópiala con sus acordes y pégala en la app para ensayarla. La IA puede equivocarse contando sílabas: cántala antes de darla por buena.</p><div class="row"><button data-co="trae">Pegar la letra en Mis Acordes</button><button data-co="ver" data-v="plan">Volver al plan</button></div>
<p class="note">Tus respuestas van en ese texto. Quita lo que sea muy personal antes de pegarlo en otra página.</p>`;

  // ---------- Taller ----------
  const deLetra = p => ['C', 'V1', 'V2', 'V3', 'R', 'S', 'P'].filter(x => p.partes[x]);
  function pistas(p, i) {
    const l = c().le[p.id] || [], t = l[i] || '', m = mide(t), pi = pl().pie, dif = m.n - p.sil;
    const fu = fuertes(p.sil, pi), cas = t.trim() && m.n ? m.s.map((x, j) => { const f = (m.ult - j) % pi.f === 0 && j <= m.ult; return `<i class="${f ? 'f' : ''}${x.ton ? ' t' : ''}">${esc(x.t)}</i>`; }) : fu.map(f => `<i class="g${f ? ' f' : ''}">${f ? 'TA' : 'ta'}</i>`);
    let s = '', cl = '', n = [];
    if (t.trim() && m.n) {
      cl = !dif ? 'bien' : Math.abs(dif) === 1 ? 'casi' : 'mal'; s = `${m.n} de ${p.sil} sílabas`;
      if (dif < 0) n.push(m.uniones >= -dif ? `Faltan ${-dif}, o canta separada una unión (‿).` : `Falta${dif < -1 ? 'n' : ''} ${-dif}.`); if (dif > 0) n.push(dif === 1 ? 'Sobra 1. Puede entrar como nota de más si la cantas corta.' : `Sobran ${dif}.`);
      if (Math.abs(dif) <= 1) { const x = m.s.find((y, j) => j < m.ult && (m.ult - j) % pi.f === 0 && !y.ton); if (x) n.push(`El tiempo fuerte cae en «${x.t}», que no lleva acento. Cántalo; si suena raro, mueve la palabra.`); }
      const le = p.esq[i], j = le === 'X' ? -1 : [...p.esq].findIndex((y, q) => y === le && q < i && l[q]?.trim());
      if (j >= 0) { const r = rima(mide(l[j]).ultima, m.ultima); n.push(r.r === 'misma' ? `Termina con la misma palabra que el verso ${j + 1}.` : !r.r ? `Todavía no rima con el verso ${j + 1} («${esc(mide(l[j]).ultima)}»).` : `Rima ${r.r} con el verso ${j + 1}${r.floja ? `, pero es ${r.floja}` : ''}.`); }
      const par = p.id === 'V2' || p.id === 'V3' ? mide(c().le.V1?.[i] || '') : null; if (par?.n && par.fin !== m.fin) n.push(`En el verso 1 esta línea termina en ${par.fin} y aquí en ${m.fin}.`);
    }
    return `<div class="sil">${cas.join('')}</div><p class="pis"><b class="${cl}">${s || `${p.sil} sílabas`}</b>${t.trim() && m.n ? ` Termina en ${m.fin}. ` : ' '}${n.join(' ')}</p>`;
  }
  const lapiz = () => {
    const p = pl(), ids = deLetra(p), id = ids.includes(c().s) ? c().s : ids[0], x = p.partes[id], ta = tareas(x, c().r), l = c().le[id] || [], sig = ids[ids.indexOf(id) + 1], hechos = y => (c().le[y] || []).slice(0, p.partes[y].ver).filter(z => z?.trim()).length;
    return `<div class="chips env" role="group" aria-label="Parte">${ids.map(y => `<button data-co="sec" data-v="${y}" class="${y === id ? 'on' : ''}" aria-pressed="${y === id}">${p.partes[y].nombre} ${hechos(y)}/${p.partes[y].ver}</button>`).join('')}</div>
<h2>${x.nombre}</h2><p class="lead">${FUNC[id]}</p>
<details class="caja que"><summary><span><b>Cómo leer el molde</b><small>Sílabas, acentos y rima</small></span></summary><div class="pila"><p>Cada cuadro es una sílaba. Los de color caen en el tiempo fuerte: pon ahí la parte fuerte de una palabra. Lo que ya va acentuado se ve en negrita.</p><p>Las vocales vecinas de dos palabras se cantan juntas: «vino‿a» son dos sílabas. Si el verso termina en aguda (<i>canción</i>) se suma una; en esdrújula (<i>lágrima</i>) se resta una. La app ya hace esa cuenta.</p><p>${FINAL(x)}</p></div></details>
<div class="row"><label class="corto2">Sílabas por verso<select id="coN">${Array.from({ length: 11 }, (_, i) => i + 5).map(n => `<option${n === x.sil ? ' selected' : ''}>${n}</option>`).join('')}</select></label><button data-co="oye" data-v="${id}">Escuchar la parte</button>${x.t === 'V' || x.t === 'C' ? `<button data-co="otra" data-v="${x.t}">Cambiar acordes</button>` : ''}</div>
<div class="versos">${ta.map((q, i) => `<div class="ver"><label for="coV${i}"><b>${i + 1}</b> ${esc(q)}${x.esq[i] !== 'X' && [...x.esq].filter(y => y === x.esq[i]).length > 1 && x.esq.indexOf(x.esq[i]) < i ? ` <small>Rima con el ${x.esq.indexOf(x.esq[i]) + 1}</small>` : ''}</label><div class="vin"><input id="coV${i}" data-cov="${i}" data-sec="${id}" maxlength="160" autocomplete="off" value="${esc(l[i] || '')}"><button data-co="verso" data-v="${i}" aria-label="Escuchar el molde del verso ${i + 1}">Oír</button></div><small class="acs">${esc(acsDe(x, i, p.pie).map(nom).join('  '))}</small><div id="coP${i}">${pistas(x, i)}</div></div>`).join('')}</div>
<div class="row sep">${sig ? `<button class="main" data-co="sec" data-v="${sig}">Seguir con ${p.partes[sig].nombre.toLowerCase()}</button>` : ''}<button class="${sig ? '' : 'main'}" data-co="guarda">Guardar en mis canciones</button><button data-co="ver" data-v="plan">Volver al plan</button></div>
<p class="note">Empieza por el coro: es más fácil escribir versos que lleguen a él. El conteo es automático y puede fallar en palabras raras; al cantar mandas tú.</p>`;
  };
  const acsDe = (p, i, pie) => { const por = pie.c === 1 ? 1 : 2; return Array.from({ length: por }, (_, j) => p.ac[(i * por + j) % p.ac.length]); };

  // Suena el molde: los acordes en su compás y una nota por sílaba, más aguda en el tiempo fuerte.
  function suena(id, versos) {
    para(); calla(); const p = pl(), x = p.partes[id], { l, u, f, c: co } = p.pie, ev = [];
    versos.forEach((i, q) => {
      const t = c().v === 'lapiz' ? c().le[id]?.[i] || '' : '', m = mide(t), hay = t.trim() && m.n, n = hay ? m.s.length : x.sil, ul = hay ? m.ult : x.sil - 2, ac = acsDe(x, i, p.pie), de = q * l + l / 2;
      ac.forEach((a, j) => ev.push([de + j * l / ac.length, () => toca(a)]));
      const r = 60 + M.pc(M.CH.exec(ac[0])[1]) % 12;
      for (let s = 0; s < n; s++) ev.push([de + u - ul + s, () => { nota((ul - s) % f === 0 && s <= ul ? r + 7 : r); const e = document.querySelectorAll(`#coP${i} .sil i`); e.forEach((z, j) => z.classList.toggle('va', j === s && n === e.length)); }]);
    });
    ev.sort((a, b) => a[0] - b[0]); const t0 = ev[0][0]; let k = 0; const ini = performance.now();
    const va = () => { const ya = (performance.now() - ini) / 1000 / p.seg + t0; while (k < ev.length && ev[k][0] <= ya + .05) ev[k++][1](); if (k < ev.length) rel = setTimeout(va, Math.max(5, (ev[k][0] - ya) * p.seg * 1000)); else rel = setTimeout(calla, 500); };
    va();
  }

  const VER = { inicio, preg: pregunta, plan: verPlan, ia, lapiz };
  const HAZ = {
    ir: v => { c().v = 'preg'; c().p = +v; return 1; }, ver: v => { c().v = v; return 1; }, sec: v => { c().s = v; return 1; },
    op: (v, id) => { const r = c().r, p = PASOS.flatMap(x => x[2]).find(x => x[0] === id); if (p[1] === 'varias') { const a = r[id] || []; r[id] = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; } else r[id] = r[id] === v ? '' : v; if (id === 'gen') r.est = ''; if (id === 'gen' || id === 'est') c().n = {}; },
    ent: v => { const e = c().ent; c().ent = e.includes(v) ? e.filter(x => x !== v) : [...e, v]; }, otra: v => { c().va[v] = ((c().va[v] || 0) + 1) % 2; },
    nueva: () => { if (!confirm('¿Borrar las respuestas y los versos de este borrador? Las canciones guardadas no cambian.')) return; Object.assign(c(), nuevo()); return 1; }
  };
  return {
    calla, vista: () => (VER[c().v] || inicio)(), conTono: () => c().v !== 'inicio' && c().v !== 'preg',
    async clic(d) {
      const { co, v } = d;
      if (HAZ[co]) { para(); calla(); const arriba = HAZ[co](v, d.id); anota(); return pinta(arriba); }
      if (co === 'oye') return suena(v, Array.from({ length: pl().partes[v].ver }, (_, i) => i));
      if (co === 'verso') return suena(deLetra(pl()).includes(c().s) ? c().s : deLetra(pl())[0], [+v]);
      if (co === 'copia') { const t = $('coTx'); try { await navigator.clipboard.writeText(t.value); aviso('Instrucciones copiadas. Pégalas en un chat nuevo.'); } catch { t.focus(); t.select(); aviso('No pude copiarlas. El texto quedó seleccionado: cópialo tú.'); } return; }
      if (co === 'manda') { try { await navigator.share({ text: $('coTx').value }); } catch { } return; }
      if (co === 'trae') { para(); return agrega(c().r.titulo?.trim() || ''); }
      if (co === 'guarda') { const p = pl(); if (!Object.keys(p.partes).some(x => (c().le[x] || []).some(z => z?.trim()))) return aviso('Escribe al menos un verso antes de guardar.'); para(); calla(); guarda({ t: c().r.titulo?.trim() || 'Mi canción nueva', x: cancionEscrita(p, c().le), key: T.enModo(clave(), p.mi), bpm: p.bpm }); }
    },
    teclea(e) {
      const d = e.dataset;
      if (d.cor) { c().r[d.cor] = e.value; anota(); return true; }
      if (d.cov) { (c().le[d.sec] ||= [])[+d.cov] = e.value; anota(); const p = pl().partes[d.sec]; for (let i = 0; i < p.ver; i++) $('coP' + i).innerHTML = pistas(p, i); return true; }
      if (e.id === 'coN') { c().n[(deLetra(pl()).includes(c().s) ? c().s : deLetra(pl())[0])[0]] = +e.value; anota(); pinta(); return true; }
    }
  };
}
export const nuevo = () => ({ v: 'inicio', p: 0, s: 'C', r: {}, le: {}, n: {}, va: {}, ent: ['letra', 'acordes'] });
