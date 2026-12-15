// Conexión directa entre equipos (WebRTC). El servicio de PeerJS solo los presenta; los datos viajan cifrados entre ellos.
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const codigo = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => LETRAS[b % LETRAS.length]).join('');
export const normaliza = c => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
// PeerJS viene incluido en la página (ver construir.mjs).
const lib = async () => { if (!window.Peer) throw new Error('No se pudo cargar la conexión.'); };
const opts = () => window.MIS_ACORDES?.peer || {};
const ERR = { 'peer-unavailable': 'No encontré ese código. Revisa que el otro equipo siga con la pantalla abierta.', 'browser-incompatible': 'Este navegador no permite la conexión directa.', network: 'Sin conexión con el servicio de enlace. Revisa internet.', 'unavailable-id': 'Ese código ya está en uso.' };
const msg = e => ERR[e.type] || 'No se pudo conectar. Prueben en la misma red wifi.';

// on: { abierto, dato(d, con), gente(n), error(texto), estado(texto) }
export class Anfitrion {
  constructor(tipo, code, on) { Object.assign(this, { tipo, code, on, cs: new Set(), vivo: true }); }
  async abrir() {
    await lib();
    if (!this.vivo) return;
    const p = this.p = new Peer(`misacordes-${this.tipo}-${this.code}`, opts());
    p.on('open', () => this.on.abierto?.());
    p.on('connection', c => {
      if (this.cs.size >= 20) return c.close();
      c.on('open', () => { this.cs.add(c); this.on.gente?.(this.cs.size); this.on.entra?.(c); });
      c.on('data', d => this.on.dato?.(d, c));
      const sale = () => { if (this.cs.delete(c)) this.on.gente?.(this.cs.size); };
      c.on('close', sale); c.on('error', sale);
    });
    p.on('disconnected', () => { if (this.vivo) setTimeout(() => this.vivo && !p.destroyed && p.reconnect(), 2500); });
    p.on('error', e => {
      this.on.error?.(msg(e));
      if (this.vivo && p.destroyed) setTimeout(() => this.vivo && this.abrir(), 4000);
    });
    clearInterval(this.lat);
    this.lat = setInterval(() => this.enviar({ k: 'vivo' }), 4000);
  }
  enviar(d) { for (const c of this.cs) if (c.open) c.send(d); }
  cerrar() { this.vivo = false; clearInterval(this.lat); this.enviar({ k: 'fin' }); setTimeout(() => this.p?.destroy(), 300); }
}
export class Invitado {
  constructor(tipo, code, on, insistir = true) { Object.assign(this, { tipo, code, on, insistir, vivo: true }); }
  async abrir() {
    await lib();
    if (!this.vivo) return;
    this.p?.destroy(); clearInterval(this.ojo);
    const p = this.p = new Peer(opts()); let visto = Date.now(), hecho = false;
    const otra = () => { if (hecho || !this.vivo || this.p !== p) return; hecho = true; clearInterval(this.ojo); p.destroy(); if (this.insistir) { this.on.estado?.('Reconectando'); this.re = setTimeout(() => this.vivo && this.abrir(), 2500); } };
    p.on('open', () => {
      const c = this.c = p.connect(`misacordes-${this.tipo}-${this.code}`, { reliable: true });
      c.on('open', () => { visto = Date.now(); this.on.estado?.('Conectado'); this.on.abierto?.(c); });
      c.on('data', d => { visto = Date.now(); if (d?.k === 'fin') { this.on.fin?.(); this.cerrar(); } else if (d?.k !== 'vivo') this.on.dato?.(d, c); });
      c.on('close', otra);
    });
    p.on('error', e => { if (hecho) return; this.on.error?.(msg(e)); otra(); });
    this.ojo = setInterval(() => Date.now() - visto > 13000 && otra(), 1500);
  }
  enviar(d) { if (this.c?.open) this.c.send(d); }
  cerrar() { this.vivo = false; clearInterval(this.ojo); clearTimeout(this.re); const p = this.p; setTimeout(() => p?.destroy(), 300); }
}
