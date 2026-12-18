// Textos de la ayuda. Cada paso usa una imagen de la carpeta ayuda/ (se regeneran con pruebas/imagenes_ayuda.py).
// Los números de la lista son los mismos que van marcados en la imagen.
export const GUIA = [
  { t: 'Busca una canción', l: ['Escribe el título o el autor.', 'Toca <b>Buscar</b>.', 'Abre una de las páginas de acordes que aparecen abajo.'], n: 'Si ya la tienes guardada, sale de una vez en la lista.', ve: ['canciones', 'find'] },
  { t: 'Tráela a la app', l: ['En la página, copia los acordes con la letra. Ven a <b>Agregar</b> y toca <b>Pegar</b>.', 'Revisa el título y el autor.', 'Toca <b>Guardar y tocar</b>.'], n: 'En el PC es más fácil: pones una vez el botón <b>Enviar a Mis Acordes</b> en tu barra de marcadores y la canción llega con un clic.', ve: ['agregar', 'paste'], pc: true },
  { t: 'Mira cómo se hace cada acorde', l: ['Toca cualquier acorde de la canción.', 'Elige la posición que te quede mejor. La app la recuerda.'], n: 'También funciona cuando tocas en vivo.', ve: ['tocar', 'sheet'] },
  { t: 'Ponla en tu tono', l: ['Con <b>−</b> y <b>+</b> bajas o subes el tono. Los acordes cambian solos.', 'En <b>Tono y cejilla</b> encuentras posiciones más fáciles y el tono para tu voz.'], n: 'Si la canción ya se toca con cejilla, indícalo en <b>Corregir</b>. Así los acordes no cambian.', ve: ['tocar', 'up'] },
  { t: 'Escucha el video mientras tocas', l: ['Toca <b>YouTube</b>. El video se abre en una ventana pequeña.', 'Muévela, hazla transparente o ciérrala con los botones de arriba.'], n: 'Si entraste a tu cuenta, la app busca el video sola. Si no, pega tú el enlace.', ve: ['tocar', 'byt'] },
  { t: 'Arma tu repertorio y toca en vivo', l: ['En <b>Canciones</b>, toca <b>Añadir</b> en las que vas a tocar.', 'Toca <b>Tocar en vivo</b>: letra grande y una canción tras otra.'], n: 'En vivo, <b>Desplazar</b> baja la letra sola mientras tienes las manos en la guitarra.', ve: ['canciones', 'goLive'] },
  { t: 'No pierdas tus canciones', l: ['En <b>Perfil</b> ves dónde están guardadas.', 'Si tienes usuario, toca <b>Entrar</b> y las verás en todos tus equipos.'], n: 'Sin usuario la app también funciona, pero las canciones quedan solo en este navegador. Guarda de vez en cuando una copia en un archivo, también desde Perfil.', ve: ['equipos', 'nuC'] }
];
export const BOTONES = [
  ['liv', 'En vivo', 'Pantalla completa con letra grande, para tocar sin distracciones.'],
  ['tr', 'Tono y cejilla', 'Cambia el tono, busca posiciones más fáciles y encuentra el tono para tu voz.'],
  ['bte', 'Tempo', 'Metrónomo y velocidad de la canción.'],
  ['byt', 'YouTube', 'Abre el video de la canción en una ventana que puedes mover.'],
  ['bdg', 'Digitación', 'Todas las posiciones de los acordes de la canción.'],
  ['baf', 'Afinación', 'Afina la guitarra o cambia la afinación.'],
  ['bco', 'Columnas', 'Reparte la letra en dos columnas para ver más sin bajar.'],
  ['bas', 'Oír base', 'La app toca los acordes con sonido de guitarra para que practiques encima.'],
  ['bed', 'Corregir', 'Arregla un acorde, una línea o indica que la canción lleva cejilla.'],
  ['bju', 'Tocar juntos', 'Un equipo dirige y los demás lo siguen en su pantalla.'],
  ['bim', 'Imprimir', 'Imprime la canción o la guarda en PDF.'],
  ['scr', 'Desplazar', 'La letra baja sola. Con − y + cambias la velocidad.']
];
export const DUDAS = [
  ['No veo mis canciones en otro equipo', 'Entra con el mismo usuario en los dos. En <b>Perfil</b>, los dos puntos deben estar en verde.'],
  ['¿Cómo borro una canción?', 'En <b>Canciones</b>, toca la caneca que está a su derecha. Tienes 20 segundos para <b>Deshacer</b>.'],
  ['El video no es el de la canción', 'En la ventana del video abre los ajustes (último botón) y toca <b>Otro video</b>.'],
  ['El video se oye pero casi no se ve', 'Está transparente. Toca el círculo mitad blanco y mitad negro de la ventana del video.'],
  ['Los acordes están bien, pero suena en otro tono que el video', 'Seguramente lleva cejilla. Toca <b>Corregir</b> y elige el traste en <b>Cejilla de esta canción</b>.'],
  ['Un acorde o una palabra está mal', 'Toca <b>Corregir</b> y luego la línea. Puedes deshacer los cambios.'],
  ['¿Funciona sin internet?', 'Sí, después de abrirla una vez con internet. Solo el video, la búsqueda en páginas y el guardado en la cuenta necesitan conexión.'],
  ['¿Cómo la dejo como un icono en mi pantalla?', 'En <b>Perfil</b>, abre <b>Abrir la app como un icono</b> y sigue los pasos de tu equipo.'],
  ['Tengo dos equipos. ¿Para qué sirve Tocar juntos?', 'Pones uno en el atril y con el otro cambias de canción o de parte. También sirve para que un grupo vea lo mismo.']
];
