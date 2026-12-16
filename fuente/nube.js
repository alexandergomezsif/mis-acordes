// Cuenta de Google: guarda la biblioteca en un archivo del Drive de la persona.
// El permiso "drive.file" solo deja ver los archivos que esta app crea. La llave dura una hora y no hay contraseñas aquí.
const ARCHIVO = 'Mis Acordes.json', API = 'https://www.googleapis.com/', K = 'mis-acordes-cuenta';
const lee = (a, k) => { try { return JSON.parse(a.getItem(k)) || {}; } catch { return {}; } };
const pon = (a, k, v) => { try { v ? a.setItem(k, JSON.stringify(v)) : a.removeItem(k); } catch { } };
const orden = l => [...l].sort((x, y) => x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
// Texto igual para dos bibliotecas iguales, sin importar el orden en que se guardaron.
export const canon = b => JSON.stringify([orden(b.songs), orden(b.sets), Object.entries(b.del).sort((x, y) => x[0] < y[0] ? -1 : 1)]);

export class Nube {
  // datos: { id, bib(), aplica(b), limpia(b), une(a, b), ocupado(), estado(clave, texto) }
  constructor(d) { this.d = d; this.c = lee(localStorage, K); this.ver = null; this.ult = null; }
  get hay() { return !!this.d.id; }
  get dentro() { return !!this.c.si; }
  get vale() { return !!this.c.t && this.c.exp > Date.now() + 60000; }
  guarda(x) { this.c = { ...this.c, ...x }; pon(localStorage, K, this.c); }
  url() { return location.origin + location.pathname.replace(/index\.html$/, ''); }

  entra(callado = false) {
    const st = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
    pon(sessionStorage, K, { st, h: location.hash, callado });
    const q = new URLSearchParams({ client_id: this.d.id, redirect_uri: this.url(), response_type: 'token', scope: 'https://www.googleapis.com/auth/drive.file', state: st });
    if (callado) q.set('prompt', 'none'); else if (!this.c.mail) q.set('prompt', 'select_account');
    if (this.c.mail) q.set('login_hint', this.c.mail);
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + q);
  }
  // Recoge la respuesta de Google en la dirección y la borra de ahí antes de que la app la lea.
  vuelta() {
    const q = new URLSearchParams(location.hash.slice(1)), st = q.get('state');
    if (!st || !(q.get('access_token') || q.get('error'))) return null;
    const p = lee(sessionStorage, K); pon(sessionStorage, K, null);
    history.replaceState(null, '', location.pathname + location.search + (p.h || '#canciones'));
    if (p.st !== st) return 'otro';
    if (q.get('error')) return p.callado ? 'callado' : 'no';
    if (!(q.get('scope') || '').includes('drive.file')) return 'permiso';
    this.guarda({ si: 1, t: q.get('access_token'), exp: Date.now() + (+q.get('expires_in') || 3600) * 1000 });
    return 'si';
  }
  // Al abrir con la llave vencida se pide otra sin preguntar; una sola vez cada diez minutos para no dar vueltas.
  renueva() {
    if (!this.hay || !this.dentro || this.vale || !navigator.onLine || navigator.standalone || Date.now() - (this.c.int || 0) < 600000) return false;
    this.guarda({ int: Date.now() }); this.entra(true); return true;
  }
  async pide(u, o = {}) {
    const r = await fetch(API + u, { ...o, cache: 'no-store', headers: { Authorization: 'Bearer ' + this.c.t, ...o.headers } });
    if (r.status === 401) { this.guarda({ t: null, exp: 0 }); throw new Error('llave'); }
    if (!r.ok) throw new Error('Google ' + r.status);
    return r;
  }
  toca() { if (!this.hay || !this.dentro) return; clearTimeout(this.t); this.t = setTimeout(() => this.sincroniza(), 2500); }
  async sincroniza(fuerza = false) {
    if (!this.hay || !this.dentro) return false;
    if (this.va) { this.otra = true; return this.va; }
    if (!navigator.onLine) { this.d.estado('sin'); return false; }
    if (!this.vale) { this.d.estado('vence'); return false; }
    if (this.d.ocupado()) { this.toca(); return false; }
    this.d.estado('va');
    this.va = this.vuelve(fuerza).then(() => { this.guarda({ cuando: Date.now() }); this.d.estado('ok'); return true; }, e => { this.d.estado(e.message === 'llave' ? 'vence' : navigator.onLine ? 'mal' : 'sin', e.message); return false; });
    const r = await this.va; this.va = null;
    if (this.otra) { this.otra = false; this.toca(); }
    return r;
  }
  async vuelve(fuerza) {
    if (!this.c.mail) { const u = (await (await this.pide('drive/v3/about?fields=user(emailAddress)')).json()).user; this.guarda({ mail: u?.emailAddress || '' }); }
    const q = encodeURIComponent(`name='${ARCHIVO}' and trashed=false`), l = (await (await this.pide(`drive/v3/files?q=${q}&orderBy=createdTime&fields=files(id,version)&spaces=drive`)).json()).files || [];
    const marca = l.map(f => f.id + f.version).join(), mio = canon(this.d.bib());
    if (!fuerza && marca && marca === this.ver && mio === this.ult) return;
    let nube = null, roto = false;
    for (const f of l) { const b = this.d.limpia(await (await this.pide(`drive/v3/files/${f.id}?alt=media`)).json().catch(() => null)); if (!b) { roto = true; continue; } nube = nube ? this.d.une(nube, b) : b; }
    const antes = this.d.limpia(this.d.bib()), todo = nube ? this.d.une(nube, antes) : antes, txt = canon(todo);
    if (txt !== canon(antes)) this.d.aplica(todo);
    if (!nube || roto || l.length > 1 || txt !== canon(nube)) {
      const cuerpo = JSON.stringify({ app: 'mis-acordes', ...todo });
      if (l.length) await this.pide(`upload/drive/v3/files/${l[0].id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: cuerpo });
      else {
        const s = 'acordes' + Date.now();
        await this.pide('upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + s }, body: `--${s}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: ARCHIVO, mimeType: 'application/json', description: 'Canciones de Mis Acordes. No lo borres.' })}\r\n--${s}\r\nContent-Type: application/json\r\n\r\n${cuerpo}\r\n--${s}--` });
      }
      this.ver = null; // la versión cambió al escribir; se relee en la próxima vuelta
    } else this.ver = marca;
    this.ult = txt;
  }
  sale() { const t = this.vale && this.c.t; clearTimeout(this.t); this.c = {}; pon(localStorage, K, null); this.ver = this.ult = null; if (t) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST', mode: 'no-cors' }).catch(() => { }); }
}
