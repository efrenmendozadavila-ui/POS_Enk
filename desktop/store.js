'use strict';
// Almacén local en SQLite: un documento JSON por registro, con marca de actualización
// y borrado lógico para que las bajas también viajen en los paquetes de sincronización.
const Database = require('better-sqlite3');
const crypto = require('crypto');
const zlib = require('zlib');

// Quién es dueño de cada colección (ver docs/sincronizacion.md)
const MATRIZ = ['productos', 'precios', 'sucursales', 'usuarios', 'perfiles', 'config'];
const SUCURSAL = ['inventario', 'ventas', 'abonos', 'movimientos', 'entradas', 'cierres', 'turnos', 'devoluciones', 'apartados', 'cotizaciones', 'clientes'];
const COMPARTIDA = ['traspasos'];
const LOCAL = ['sync'];
const RANGO = { solicitado: 1, en_transito: 2, recibido: 3, cancelado: 3, rechazado: 3 };

class Store {
  constructor(file) {
    this.db = new Database(file);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS docs(
        col TEXT NOT NULL, id TEXT NOT NULL, data TEXT, suc TEXT,
        upd INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY(col, id));
      CREATE INDEX IF NOT EXISTS ix_docs_ts ON docs(col, json_extract(data, '$.ts'));
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);`);
    this.q = {
      get: this.db.prepare('SELECT data FROM docs WHERE col=? AND id=? AND deleted=0'),
      row: this.db.prepare('SELECT col,id,data,suc,upd,deleted FROM docs WHERE col=? AND id=?'),
      put: this.db.prepare(`INSERT INTO docs(col,id,data,suc,upd,deleted) VALUES(@col,@id,@data,@suc,@upd,@deleted)
        ON CONFLICT(col,id) DO UPDATE SET data=excluded.data,suc=excluded.suc,upd=excluded.upd,deleted=excluded.deleted`),
      meta: this.db.prepare('SELECT v FROM meta WHERE k=?'),
      setMeta: this.db.prepare('INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v'),
    };
    this.lastUpd = 0;
  }
  stamp() { const t = Math.max(Date.now(), this.lastUpd + 1); this.lastUpd = t; return t; }
  meta(k, d = null) { const r = this.q.meta.get(k); return r ? JSON.parse(r.v) : d; }
  setMeta(k, v) { this.q.setMeta.run(k, JSON.stringify(v)); }

  get(col, id) { const r = this.q.get.get(col, id); return r ? JSON.parse(r.data) : null; }
  set(col, id, data) {
    this.q.put.run({ col, id, data: JSON.stringify(data), suc: data && data.suc != null ? String(data.suc) : null, upd: this.stamp(), deleted: 0 });
  }
  del(col, id) {
    const prev = this.q.row.get(col, id);
    this.q.put.run({ col, id, data: null, suc: prev ? prev.suc : null, upd: this.stamp(), deleted: 1 });
  }
  query(col, opt = {}) {
    let sql = 'SELECT id,data FROM docs WHERE col=? AND deleted=0';
    const args = [col];
    const ops = { '==': '=', '>=': '>=', '<=': '<=', '<': '<', '>': '>', '!=': '!=' };
    for (const [f, op, v] of opt.where || []) {
      if (!/^[A-Za-z0-9_]+$/.test(f) || !ops[op]) throw new Error('Consulta no válida');
      sql += ` AND json_extract(data,'$.${f}') ${ops[op]} ?`; args.push(v);
    }
    if (opt.order) {
      const [f, d] = opt.order;
      if (!/^[A-Za-z0-9_]+$/.test(f)) throw new Error('Orden no válido');
      sql += ` ORDER BY json_extract(data,'$.${f}') ${d === 'desc' ? 'DESC' : 'ASC'}`;
    }
    if (opt.limit) { sql += ' LIMIT ?'; args.push(Math.max(1, Math.min(100000, opt.limit | 0))); }
    return this.db.prepare(sql).all(...args).map(r => ({ id: r.id, data: JSON.parse(r.data) }));
  }

  // ---------- paquetes de sincronización ----------
  rows(where, args) {
    return this.db.prepare(`SELECT col,id,data,suc,upd,deleted FROM docs WHERE ${where}`).all(...args)
      .map(r => ({ col: r.col, id: r.id, data: r.data ? JSON.parse(r.data) : null, suc: r.suc, upd: r.upd, deleted: r.deleted }));
  }
  /** Arma un paquete. tipo: 'sucursal' (lo propio de esta sucursal), 'matriz' (catálogo y red para una sucursal), 'traspaso' (ids). */
  buildPackage({ tipo, inst, destino, ids }) {
    let rows = [];
    const inList = l => l.map(() => '?').join(',');
    if (tipo === 'sucursal') {
      rows = this.rows(`col IN (${inList(SUCURSAL)}) AND suc=?`, [...SUCURSAL, inst.suc])
        .concat(this.rows(`col='traspasos' AND (json_extract(data,'$.origen')=? OR json_extract(data,'$.destino')=?)`, [inst.suc, inst.suc]));
    } else if (tipo === 'matriz') {
      rows = this.rows(`col IN (${inList(MATRIZ)})`, MATRIZ)
        .concat(this.rows(`col='inventario'`, []))
        .concat(this.rows(`col='traspasos' AND (json_extract(data,'$.origen')=? OR json_extract(data,'$.destino')=?)`, [destino, destino]));
    } else if (tipo === 'traspaso') {
      rows = this.rows(`col='traspasos' AND id IN (${inList(ids)})`, ids);
    } else throw new Error('Tipo de paquete desconocido');
    const body = JSON.stringify(rows);
    const pkg = { fmt: 'enkil-pos', v: 1, tipo, origen: inst.suc, modoOrigen: inst.modo, destino: destino || null, inst: inst.id, generado: Date.now(), filas: rows.length, hash: crypto.createHash('sha256').update(body).digest('hex') };
    return { pkg, buffer: zlib.gzipSync(Buffer.from(JSON.stringify({ ...pkg, rows }), 'utf8')) };
  }
  /** Aplica un paquete respetando quién es dueño de cada dato. */
  applyPackage(buffer, inst) {
    let p;
    try { p = JSON.parse(zlib.gunzipSync(buffer).toString('utf8')); } catch { throw new Error('El archivo no es un paquete válido de Enkil POS'); }
    if (p.fmt !== 'enkil-pos' || !Array.isArray(p.rows)) throw new Error('El archivo no es un paquete válido de Enkil POS');
    const hash = crypto.createHash('sha256').update(JSON.stringify(p.rows)).digest('hex');
    if (hash !== p.hash) throw new Error('El paquete está dañado o fue modificado');
    if (p.inst && p.inst === inst.id) throw new Error('Este paquete lo generó esta misma instalación');
    if (inst.modo === 'sucursal' && p.tipo === 'matriz' && p.destino && p.destino !== inst.suc) throw new Error('Este paquete es para la sucursal ' + p.destino);
    const st = { aplicadas: 0, omitidas: 0, porCol: {} };
    const apply = this.db.transaction(() => {
      for (const r of p.rows) {
        if (!r || typeof r.col !== 'string' || typeof r.id !== 'string' || LOCAL.includes(r.col)) { st.omitidas++; continue; }
        const cur = this.q.row.get(r.col, r.id);
        const owner = r.suc != null ? String(r.suc) : (r.data && r.data.suc) || (cur && cur.suc);
        let ok = false;
        if (MATRIZ.includes(r.col)) {
          ok = inst.modo === 'sucursal' && p.modoOrigen === 'matriz';
        } else if (SUCURSAL.includes(r.col)) {
          if (inst.modo === 'sucursal' && owner === inst.suc) ok = false;             // lo propio manda aquí
          else if (p.tipo === 'sucursal') ok = owner === p.origen;                    // una sucursal solo trae lo suyo
          else ok = r.col === 'inventario' && p.modoOrigen === 'matriz';              // la matriz solo reparte existencias de la red
        } else if (COMPARTIDA.includes(r.col)) {
          ok = true;
        }
        if (!ok) { st.omitidas++; continue; }
        if (cur) {
          if (r.col === 'traspasos' && cur.data && r.data) {
            const a = RANGO[JSON.parse(cur.data).estado] || 0, b = RANGO[r.data.estado] || 0;
            if (b < a || (b === a && r.upd <= cur.upd)) { st.omitidas++; continue; }
          } else if (r.upd <= cur.upd) { st.omitidas++; continue; }
        }
        this.q.put.run({ col: r.col, id: r.id, data: r.data ? JSON.stringify(r.data) : null, suc: owner || null, upd: Math.max(r.upd, 1), deleted: r.deleted ? 1 : 0 });
        this.lastUpd = Math.max(this.lastUpd, r.upd);
        st.aplicadas++; st.porCol[r.col] = (st.porCol[r.col] || 0) + 1;
      }
    });
    apply();
    return { pkg: { tipo: p.tipo, origen: p.origen, modoOrigen: p.modoOrigen, destino: p.destino, generado: p.generado, filas: p.filas }, ...st };
  }
  backup(file) { return this.db.backup(file); }
  close() { this.db.close(); }
}
module.exports = { Store, MATRIZ, SUCURSAL, COMPARTIDA, LOCAL };
