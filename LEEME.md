# Mis Acordes

Cancionero web para guitarra y voz. Funciona en iPhone, iPad, PC y Android, y abre sin internet después de la primera visita.

## Abrir en el PC

Descomprime el archivo y abre `index.html` con doble clic en Brave. Todo funciona, salvo el botón de importación y posiblemente YouTube y el buscador de Google, que pueden exigir una dirección web.

Ese uso local guarda las canciones aparte. Cuando publiques la app, pásalas con Perfil, Guardar una copia en un archivo.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub, por ejemplo `mis-acordes`. Con la cuenta gratuita debe ser público. El repositorio contiene solo la app, nunca tus canciones.
2. Descomprime el archivo y sube todo el contenido de la carpeta a la raíz del repositorio.
3. Entra a Settings, Pages. En Source elige "Deploy from a branch", rama `main`, carpeta `/ (root)`, y guarda.
4. Abre en Brave la dirección `https://TU-USUARIO.github.io/mis-acordes/`.

## Primeros pasos en cada equipo

1. Abre la dirección y entra a Perfil, Abrir la app como un icono. Espera el mensaje que confirma que la app quedó guardada.
2. iPhone y iPad: Compartir, Agregar a inicio. Android y PC: menú de Brave, Instalar.
3. Para pasar tus canciones de un equipo a otro, entra con tu usuario en cada uno (o usa Perfil, Opciones avanzadas, en ambos).

La app instalada en iPhone o iPad puede guardar sus datos aparte de los del navegador. Elige una de las dos y úsala siempre.

## Barra de la canción

| Botón | Qué hace |
|---|---|
| Tono y cejilla | Subir o bajar el tono, elegir cejilla y encontrar el tono para tu voz. |
| Tempo | Pulsos, compás, metrónomo, duración de cada acorde y desplazamiento según el tempo. |
| Digitación | Variantes de cada acorde con los dedos numerados, y diccionario por nota, tipo y bajo. También se abre al tocar un acorde en la canción. |
| Afinación | De estándar a 2 tonos abajo. Se puede conservar la posición o conservar el tono. Incluye el afinador. |
| Columnas | Ajustar a la pantalla, dividir, o dividir en pantalla completa, con altura y ancho. |
| YouTube | Guarda el video con la canción y lo reproduce en una ventana que se mueve, se fija, se achica, repite un fragmento y cambia de velocidad. Acepta el enlace o el código copiado con F12. |
| Corregir | Toca una línea para cambiar sus acordes o su letra, en el tono que estás viendo. |
| Imprimir | Imprime o guarda en PDF, en una o dos columnas, con o sin diagramas. |

## Aprender

Teoría con ejemplos que suenan en la tonalidad elegida: círculo de quintas, emociones, armonía, escalas en el diapasón, melodía, ritmo, composición, entrenamiento de oído y glosario. Funciona sin internet.

- **Mis canciones** analiza la canción abierta: grados, funciones, acordes de otra tonalidad y progresiones conocidas. También se abre desde Tocar, Ajustes, Canción, Analizar los acordes.
- **Crear canción** arma verso, precoro, coro y puente, y guarda el resultado como una canción normal. El borrador vive solo en el navegador.

Los textos están en `fuente/lecciones.js`, la lógica en `fuente/teoria.js` y la pantalla en `fuente/aprender.js`.

## Guardado en Google Drive

`servidor/Codigo.gs` es un Google Apps Script que vive en la cuenta del dueño y guarda la biblioteca en la carpeta "Mis Acordes" de su Drive. La app entra con usuario y clave, que se crean la primera vez. Para cambiar la dirección: `GUARDA` en `fuente/app.js`. Si olvidas la clave, ejecuta `olvideMiClave` en el editor del script. Si cambias el código, publica una versión nueva de la misma implementación para conservar la dirección.

## Teclado y pedal

Espacio inicia o detiene el desplazamiento. Flechas y Av Pág/Re Pág pasan página. La tecla / abre la búsqueda.

## Qué depende de internet

| Función | Sin internet |
|---|---|
| Biblioteca, tono, cejilla, diagramas, metrónomo, base, afinador, audio propio y En vivo | Sí |
| Sesión grupal y sincronización | No |
| YouTube y búsqueda en la web | No |

Las sesiones y la sincronización conectan los equipos de forma directa. El servicio público de PeerJS solo los presenta. Si una red bloquea la conexión, usen el mismo wifi o el punto de acceso de un celular. Para usar un servidor propio, edita `config.js`.

## Menú de resultados por página

La app ya trae activado un buscador de Google (constante `CX` en `fuente/app.js`). Si lo quieres reemplazar, hay dos vías. Para desactivarlo, borra el identificador en Perfil, Opciones avanzadas, y toca Activar.

### Google (gratis, con anuncios de Google, sin tarjeta ni servidor)

1. Entra a https://programmablesearchengine.google.com/controlpanel/create con tu cuenta de Google.
2. En los sitios donde buscar, agrega uno por uno los que muestra la app en Perfil, Opciones avanzadas. Deben ir como dominio completo, por ejemplo `*.lacuerda.net/*`.
3. Crea el buscador y copia el código que entrega.
4. En la app: Perfil, Opciones avanzadas, pega el código y toca Activar. Repite este paso en cada equipo.

### Brave Search API (sin anuncios, con tarjeta)

1. Crea una clave en Brave Search API, plan Search. Revisa el precio vigente y carga solo el crédito que quieras gastar.
2. Crea un Worker en Cloudflare y pega `buscador/worker.js`.
3. Agrega los secretos `BRAVE_KEY` y `CLAVE`, y la variable `ORIGEN` con `https://TU-USUARIO.github.io`.
4. En la app: Perfil, Opciones avanzadas, Usar Brave Search API.

Cada búsqueda gasta entre una y tres consultas. Ambas vías entregan enlaces; no copian las canciones.

## Cambiar la app

`index.html` se genera; no lo edites a mano. El código está en `fuente/`.

```
cd fuente
npm install
npm run construir
npm test
```

Sube también el número de `VERSION` en `sw.js`. Sin eso, los equipos seguirán usando la versión guardada.

Librerías incluidas: SoundTouchJS (LGPL-2.1), PeerJS (MIT), qrcode-generator (MIT). Fuentes Familjen Grotesk y Hanken Grotesk (OFL).
