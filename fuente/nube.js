// Cuenta propia: un script en el Google de la persona guarda la biblioteca en su Drive (ver servidor/Codigo.gs).
// La clave solo viaja al entrar; después el navegador usa una llave que se puede anular.
const K = 'mis-acordes-cuenta';
const orden = l => [...l].sort((x, y) => x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
// Texto igual para dos bibliotecas iguales, sin importar el orden en que se guardaron.
export const canon = b => JSON.stringify([orden(b.songs), orden(b.sets), Object.entries(b.del).sort((x, y) => x[0] < y[0] ? -1 : 1), b.perfil || null, b.aj || null]);

export class Nube {
  // datos: { url, bib(), aplica(b), limpia(b), une(a, b), ocupado(), estado(clave, texto) }
  constructor(d) { this.d = d; this.ver = 0; this.ult = null; try { this.c = JSON.parse(localStorage.getItem(K)) || {}; } catch { this.c = {}; } }
  get hay() { return !!this.d.url; }
  get dentro() { return !!this.c.u; }
  guarda(x) { this.c = x ? { ...this.c, ...x } : {}; try { x ? localStorage.setItem(K, JSON.stringify(this.c)) : localStorage.removeItem(K); } catch { } }

  async pide(o) {
    const s = new AbortController(), t = setTimeout(() => s.abort(), 45000);
    try {
      // Texto simple: así el navegador no hace una consulta previa, que Apps Script no sabe contestar.
      const r = await fetch(this.d.url, { method: 'POST', body: JSON.stringify(o), signal: s.signal, cache: 'no-store' }), j = await r.json().catch(() => null);
      if (!j) throw new Error('el script no respondió bien');
      if (j.e === 'llave') { this.guarda({ k: null }); throw new Error('llave'); }
      return j;
    } finally { clearTimeout(t); }
  }
  creada() { return this.pide({ a: 'estado' }).then(r => !!r.creada); }
  async entra(u, p, crea) {
    const r = await this.pide({ a: crea ? 'crea' : 'entra', u, p });
    if (!r.ok) return r;
    this.ver = 0; this.ult = null; this.guarda({ u: u.trim(), k: r.k }); this.sincroniza(); return r;
  }
  video(t, ar) { return this.pide({ a: 'video', k: this.c.k, t, ar }); }
  toca() { if (!this.hay || !this.dentro) return; clearTimeout(this.t); this.t = setTimeout(() => this.sincroniza(), 2500); }
  async sincroniza() {
    if (!this.hay || !this.dentro) return false;
    if (this.va) { this.otra = true; return this.va; }
    if (!this.c.k) { this.d.estado('vence'); return false; }
    if (!navigator.onLine) { this.d.estado('sin'); return false; }
    if (this.d.ocupado()) { this.toca(); return false; }
    if (canon(this.d.bib()) !== this.ult) this.d.estado('va');
    this.va = this.vuelve().then(() => { this.guarda({ cuando: Date.now() }); this.d.estado('ok'); return true; }, e => { this.d.estado(e.message === 'llave' ? 'vence' : navigator.onLine ? 'mal' : 'sin', e.name === 'AbortError' ? 'tardó demasiado' : e.message); return false; });
    const r = await this.va; this.va = null;
    if (this.otra) { this.otra = false; this.toca(); }
    return r;
  }
  async vuelve() {
    // Si quedó en la reserva porque Drive estaba lleno, se vuelve a ofrecer a Drive al abrir la app y con “Guardar ahora”.
    const empuja = this.c.d === 'script' && this.fuerza !== false; this.fuerza = false;
    for (let i = 0; i < 4; i++) {
      const r = await this.pide({ a: 'lee', k: this.c.k, v: this.ver });
      if (!r.ok) throw new Error('el script está ocupado');
      const antes = this.d.limpia(this.d.bib());
      if (r.igual && canon(antes) === this.ult && !empuja) return;
      const nube = r.igual ? null : this.d.limpia(r.b), todo = nube ? this.d.une(nube, antes) : antes, txt = canon(todo);
      if (txt !== canon(antes)) this.d.aplica(todo);
      if (r.d) this.guarda({ d: r.d });
      if (nube && txt === canon(nube) && !empuja) { this.ver = r.v; this.ult = txt; return; }
      const w = await this.pide({ a: 'guarda', k: this.c.k, v: r.v, b: todo });
      if (w.ok) { this.guarda({ d: w.d || 'drive' }); this.ver = w.v; this.ult = txt; return; }
      if (w.e !== 'cambio') throw new Error(w.m || 'el servicio no aceptó los datos');
      this.ver = 0; // otro equipo guardó primero: se lee, se une y se intenta de nuevo
    }
    throw new Error('hay otro equipo guardando a la vez');
  }
  sale(todos) { const k = this.c.k; clearTimeout(this.t); this.guarda(null); this.ver = 0; this.ult = null; return k ? this.pide({ a: 'sale', k, todos }).catch(() => { }) : Promise.resolve(); }
}
