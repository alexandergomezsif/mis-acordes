// Textos de la ayuda. Cada paso usa una imagen de la carpeta ayuda/ (se regeneran con pruebas/imagenes_ayuda.py).
// Los números de la lista son los mismos que van marcados en la imagen.
// en: 'pc' o 'movil' cuando el paso solo aplica a ese tipo de equipo. bm: muestra el botón real para arrastrarlo.
export const GUIA = [
  { i: 'buscar', t: 'Busca la canción', l: ['En <b>Canciones</b>, escribe el título. Si puedes, agrega el autor.', 'Toca <b>Buscar</b>.'], n: 'Si ya la tienes guardada, aparece de una vez en la lista.', ve: ['canciones', 'find'] },
  { i: 'paginas', t: 'Abre una página de acordes', l: ['Baja hasta <b>En internet</b> y toca <b>Todas las páginas</b>.', 'Toca el resultado que más se parezca a tu canción. Se abre en otra pestaña.'], n: 'Cifra Club es la que mejor se copia. La app no trae canciones guardadas: las buscas tú y las guardas en tu lista.', ve: ['canciones', 'find'] },
  { i: 'boton', en: 'pc', bm: true, t: 'Pon el botón “Enviar a Mis Acordes”', l: ['Muestra la barra de marcadores: oprime <b>Ctrl + Mayús + B</b>. En Mac, <b>Cmd + Mayús + B</b>.', 'Arrastra este botón, sin soltarlo, hasta esa barra:'], n: 'Esto se hace <b>una sola vez</b> en cada navegador. Es lo que te ahorra copiar y pegar.' },
  { i: 'clic', en: 'pc', t: 'Trae la canción con un clic', l: ['En la página de la canción, toca <b>Enviar a Mis Acordes</b> en tu barra de marcadores.', 'La app se abre con los acordes y la letra ya puestos. Si la página tiene video, también llega.'], n: 'Si en alguna página llega incompleta, selecciona primero los acordes con la letra y vuelve a tocar el botón.', ve: ['canciones', 'find'] },
  { i: 'copiar', en: 'movil', t: 'Copia los acordes con la letra', l: ['En la página, mantén el dedo sobre el primer acorde y extiende la selección hasta el final de la letra.', 'Toca <b>Copiar</b>.'], n: 'En el PC esto se hace con un solo clic, con el botón <b>Enviar a Mis Acordes</b>.', ve: ['canciones', 'find'] },
  { i: 'pegar', en: 'movil', t: 'Pégala y guárdala', l: ['Vuelve a la app, entra a <b>Agregar</b> y toca <b>Pegar</b>.', 'Escribe el título y el autor.', 'Toca <b>Guardar y tocar</b>.'], n: 'Si el navegador pide permiso para pegar, acéptalo.', ve: ['agregar', 'paste'] },
  { i: 'guardar', en: 'pc', t: 'Revisa y guarda', l: ['Revisa que el título y el autor estén bien.', 'Toca <b>Guardar y tocar</b>. Ya queda en tu lista.'], n: 'Si no usaste el botón, aquí también puedes pegar el texto copiado.', ve: ['agregar', 'save'] },
  { i: 'acordes', t: 'Mira cómo se hace cada acorde', l: ['Toca cualquier acorde de la canción.', 'Elige la posición que te quede mejor. La app la recuerda.'], n: 'También funciona cuando tocas en vivo.', ve: ['tocar', 'sheet'] },
  { i: 'tono', t: 'Ponla en tu tono', l: ['Con <b>−</b> y <b>+</b> bajas o subes el tono. Los acordes cambian solos.', 'En <b>Tono y cejilla</b> encuentras posiciones más fáciles y el tono para tu voz.'], n: 'Si la canción ya se toca con cejilla, indícalo en <b>Corregir</b>. Así los acordes no cambian.', ve: ['tocar', 'up'] },
  { i: 'video', t: 'Escucha el video mientras tocas', l: ['Toca <b>YouTube</b>. El video se abre en una ventana pequeña.', 'Muévela, hazla transparente o ciérrala con los botones de arriba.'], n: 'Si la canción no trajo video y no tienes cuenta, la app te pide el enlace: cópialo de YouTube y toca <b>Pegar enlace</b>.', ve: ['tocar', 'byt'] },
  { i: 'repertorio', t: 'Arma tu repertorio y toca en vivo', l: ['En <b>Canciones</b>, toca <b>Añadir</b> en las que vas a tocar.', 'Toca <b>Tocar en vivo</b>: letra grande y una canción tras otra.'], n: 'En vivo, <b>Desplazar</b> baja la letra sola mientras tienes las manos en la guitarra.', ve: ['canciones', 'goLive'] },
  { i: 'perfil', t: 'No pierdas tus canciones', l: ['En <b>Perfil</b> ves dónde están guardadas.', 'Si tienes usuario, toca <b>Entrar</b> y las verás en todos tus equipos.'], n: 'Sin usuario la app también funciona, pero las canciones quedan solo en este navegador. Guarda de vez en cuando una copia en un archivo, también desde Perfil.', ve: ['equipos', 'nuC'] }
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
  ['¿Cómo aprendo teoría o compongo una canción?', 'Entra a <b>Aprender</b>. Tiene círculo de quintas, tríadas, séptimas, arpegios y modos griegos, y todo suena en la tonalidad que elijas. En <b>Componer</b> respondes unas preguntas y sale el plan de tu canción: la escribes tú con conteo de sílabas, o llevas las instrucciones a una IA. En <b>Armar acordes</b> pruebas progresiones; en <b>Mis canciones</b> ves qué función cumple cada acorde.'],
  ['¿Cómo le comparto la app o mis canciones a alguien?', 'En <b>Perfil</b>, abre <b>Compartir con otra persona</b>. Puede usarla sin cuenta.'],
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
