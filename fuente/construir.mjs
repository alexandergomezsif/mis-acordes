// Une página, estilos, fuentes y programa en un solo index.html.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const css = (await build({ entryPoints: ['estilo.css'], bundle: true, minify: true, write: false, loader: { '.woff2': 'dataurl' } })).outputFiles[0].text;
const js = (await build({ entryPoints: ['app.js'], bundle: true, minify: true, write: false, format: 'iife', target: ['safari16', 'chrome110'], charset: 'utf8' })).outputFiles[0].text;
const seguro = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const guiones = [readFileSync('vendor/peerjs.min.js', 'utf8'), js].map(seguro);
const hash = guiones.map(g => `'sha256-${createHash('sha256').update(g).digest('base64')}'`).join(' ');
let h = readFileSync('plantilla.html', 'utf8');
for (const [k, v] of [['HASH', hash], ['ESTILO', `<style>${css}</style>`], ['GUIONES', `<script src="config.js"></script><script>${guiones.join('</script><script>')}</script>`]]) { if (!h.includes(`<!--${k}-->`)) throw new Error('Falta ' + k); h = h.replace(`<!--${k}-->`, () => v); }
writeFileSync('../index.html', h);
console.log('index.html', Math.round(h.length / 1024) + ' KB');
