/* Punto de venta para refacciones y accesorios */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const D = () => Store.data;
  const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const money = (n) => (Number(n) || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const hoyISO = (d = new Date()) => {
    const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  };
  const fechaLocal = (iso) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
  const folioTxt = (n) => 'V-' + String(n).padStart(6, '0');
  const METODOS = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia' };

  /* ---------- utilidades UI ---------- */
  let toastT;
  function toast(msg, tipo = 'ok') {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast ' + tipo;
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => (t.hidden = true), 2600);
  }

  function abrirModal(titulo, html, onOpen) {
    $('#modalTitulo').textContent = titulo;
    // contenedor nuevo para no acumular listeners de modales anteriores
    const viejo = $('#modalCuerpo'); const nuevo = viejo.cloneNode(false);
    viejo.replaceWith(nuevo);
    nuevo.innerHTML = html;
    $('#modal').hidden = false;
    if (onOpen) onOpen($('#modalCuerpo'));
    const f = $('#modalCuerpo [autofocus]') || $('#modalCuerpo input, #modalCuerpo button');
    if (f) setTimeout(() => f.focus(), 30);
  }
  function cerrarModal() { $('#modal').hidden = true; $('#modalCuerpo').innerHTML = ''; }

  function descargar(nombre, contenido, tipo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  const csvCell = (v) => {
    const s = String(v ?? '');
    return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  function parseCSV(txt) {
    const rows = []; let row = [], cell = '', q = false;
    txt = txt.replace(/^﻿/, '');
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) {
        if (c === '"') { if (txt[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && txt[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim() !== ''));
  }

  const categorias = () => [...new Set(D().productos.map((p) => p.categoria).filter(Boolean))].sort();
  const producto = (id) => D().productos.find((p) => p.id === id);
  const cliente = (id) => D().clientes.find((c) => c.id === id);

  function llenarCategorias() {
    for (const sel of [$('#filtroCategoria'), $('#filtroInvCategoria')]) {
      const v = sel.value;
      sel.innerHTML = '<option value="">Todas las categorías</option>' +
        categorias().map((c) => `<option>${esc(c)}</option>`).join('');
      sel.value = v;
    }
  }
  function llenarClientesVenta() {
    const sel = $('#ventaCliente'); const v = sel.value;
    sel.innerHTML = '<option value="">Público en general</option>' +
      D().clientes.slice().sort((a, b) => a.nombre.localeCompare(b.nombre))
        .map((c) => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('');
    sel.value = cliente(v) ? v : '';
  }

  /* ---------- navegación ---------- */
  const renders = {};
  function irA(vista) {
    $$('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.view === vista));
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + vista));
    renders[vista] && renders[vista]();
    if (vista === 'venta') $('#buscar').focus();
  }
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) irA(b.dataset.view); });

  /* ====================== VENTA ====================== */
  let carrito = []; // {productoId, cantidad, precio}

  function coincide(p, q) {
    if (!q) return true;
    const txt = norm([p.sku, p.codigoBarras, p.nombre, p.marca, p.categoria, p.compatibilidad, p.ubicacion].join(' '));
    return norm(q).split(/\s+/).every((t) => txt.includes(t));
  }

  function renderResultados() {
    const q = $('#buscar').value.trim();
    const cat = $('#filtroCategoria').value;
    const lista = D().productos.filter((p) => (!cat || p.categoria === cat) && coincide(p, q)).slice(0, 200);
    $('#tblResultados tbody').innerHTML = lista.map((p) => `
      <tr data-id="${p.id}" class="clickable">
        <td><code>${esc(p.sku)}</code></td>
        <td><b>${esc(p.nombre)}</b><div class="muted small">${esc(p.marca)} · ${esc(p.categoria)}${p.ubicacion ? ' · Ubic. ' + esc(p.ubicacion) : ''}</div></td>
        <td class="small">${esc(p.compatibilidad)}</td>
        <td class="num">${money(p.precio)}</td>
        <td class="num"><span class="badge ${p.stock <= 0 ? 'bad' : p.stock <= p.stockMin ? 'warn' : 'good'}">${p.stock}</span></td>
        <td><button class="btn sm primary" data-add="${p.id}">Agregar</button></td>
      </tr>`).join('') || '<tr><td colspan="6" class="empty">Sin resultados</td></tr>';
  }

  function agregar(id, cant = 1) {
    const p = producto(id);
    if (!p) return;
    const linea = carrito.find((l) => l.productoId === id);
    const nueva = (linea ? linea.cantidad : 0) + cant;
    if (nueva > p.stock) { toast(`Sin existencia suficiente de "${p.nombre}" (hay ${p.stock})`, 'err'); return; }
    if (linea) linea.cantidad = nueva;
    else carrito.push({ productoId: id, cantidad: cant, precio: p.precio });
    renderCarrito();
  }

  function calcular(lineas, descPct) {
    const cfg = D().config;
    const tasa = (Number(cfg.iva) || 0) / 100;
    const importe = r2(lineas.reduce((s, l) => s + l.cantidad * l.precio, 0));
    const descuento = r2(importe * (Math.min(Math.max(Number(descPct) || 0, 0), 100) / 100));
    const neto = r2(importe - descuento);
    let subtotal, iva, total;
    if (cfg.preciosConIva) { total = neto; subtotal = r2(neto / (1 + tasa)); iva = r2(total - subtotal); }
    else { subtotal = neto; iva = r2(neto * tasa); total = r2(subtotal + iva); }
    return { importe, descuento, subtotal, iva, total, tasa: cfg.iva };
  }

  function renderCarrito() {
    const tb = $('#tblCarrito tbody');
    tb.innerHTML = carrito.map((l, i) => {
      const p = producto(l.productoId);
      return `<tr>
        <td><b>${esc(p.nombre)}</b><div class="muted small">${esc(p.sku)}</div></td>
        <td class="num"><input class="qty" type="number" min="1" max="${p.stock}" step="1" value="${l.cantidad}" data-i="${i}" data-f="cantidad"></td>
        <td class="num"><input class="price" type="number" min="0" step="0.01" value="${l.precio}" data-i="${i}" data-f="precio" title="Puedes ajustar el precio de esta línea"></td>
        <td class="num">${money(l.cantidad * l.precio)}</td>
        <td><button class="x" data-del="${i}" title="Quitar">×</button></td>
      </tr>`;
    }).join('');
    $('#carritoVacio').hidden = carrito.length > 0;
    const t = calcular(carrito, $('#descuentoGlobal').value);
    $('#totalsRows').innerHTML = `
      <div><span>Importe</span><span>${money(t.importe)}</span></div>
      ${t.descuento ? `<div class="desc"><span>Descuento</span><span>-${money(t.descuento)}</span></div>` : ''}
      <div><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
      <div><span>IVA (${t.tasa}%)</span><span>${money(t.iva)}</span></div>
      <div class="grand"><span>Total</span><span>${money(t.total)}</span></div>`;
    $('#btnCobrar').disabled = carrito.length === 0;
  }

  $('#buscar').addEventListener('input', renderResultados);
  $('#filtroCategoria').addEventListener('change', renderResultados);
  $('#buscar').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const q = $('#buscar').value.trim();
    if (!q) return;
    // Lector de código de barras / SKU exacto; acepta "3*SKU" para cantidad
    const m = q.match(/^(\d+)\s*\*\s*(.+)$/);
    const cant = m ? parseInt(m[1], 10) : 1;
    const code = norm(m ? m[2] : q);
    let p = D().productos.find((x) => norm(x.codigoBarras) === code || norm(x.sku) === code);
    if (!p) {
      const lista = D().productos.filter((x) => coincide(x, q));
      if (lista.length === 1) p = lista[0];
    }
    if (p) { agregar(p.id, cant); $('#buscar').value = ''; renderResultados(); }
    else toast('No se encontró un producto exacto; selecciónalo de la lista', 'err');
  });
  $('#tblResultados').addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    const tr = e.target.closest('tr[data-id]');
    if (b) agregar(b.dataset.add);
    else if (tr) agregar(tr.dataset.id);
  });
  $('#tblCarrito').addEventListener('change', (e) => {
    const inp = e.target.closest('input[data-i]'); if (!inp) return;
    const l = carrito[inp.dataset.i]; const p = producto(l.productoId);
    if (inp.dataset.f === 'cantidad') {
      let v = Math.max(1, parseInt(inp.value, 10) || 1);
      if (v > p.stock) { toast(`Solo hay ${p.stock} en existencia`, 'err'); v = p.stock; }
      l.cantidad = v;
    } else {
      l.precio = Math.max(0, r2(inp.value));
    }
    renderCarrito();
  });
  $('#tblCarrito').addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    carrito.splice(+b.dataset.del, 1); renderCarrito();
  });
  $('#descuentoGlobal').addEventListener('input', renderCarrito);
  $('#btnCancelarVenta').addEventListener('click', () => {
    if (carrito.length && !confirm('¿Vaciar el ticket actual?')) return;
    carrito = []; $('#descuentoGlobal').value = 0; renderCarrito(); $('#buscar').focus();
  });

  /* ---------- cobro ---------- */
  function cobrar() {
    if (!carrito.length) return;
    const t = calcular(carrito, $('#descuentoGlobal').value);
    const billetes = [...new Set([t.total, Math.ceil(t.total / 50) * 50, Math.ceil(t.total / 100) * 100, Math.ceil(t.total / 500) * 500, Math.ceil(t.total / 1000) * 1000])];
    abrirModal('Cobrar venta', `
      <div class="cobro-total">${money(t.total)}</div>
      <div class="metodos">
        ${Object.entries(METODOS).map(([k, v], i) => `<label><input type="radio" name="metodo" value="${k}" ${i === 0 ? 'checked' : ''}><span>${v}</span></label>`).join('')}
      </div>
      <div id="bloqueEfectivo">
        <label class="lbl">Recibido <input id="recibido" type="number" min="0" step="0.01" value="${t.total}" autofocus></label>
        <div class="billetes">${billetes.map((b) => `<button type="button" class="btn sm" data-b="${b}">${money(b)}</button>`).join('')}</div>
        <div class="cambio">Cambio: <b id="cambio">$0.00</b></div>
      </div>
      <div id="bloqueRef" hidden><label class="lbl">Referencia / autorización <input id="referencia"></label></div>
      <label class="chk"><input type="checkbox" id="imprimirTicket" checked> Imprimir ticket</label>
      <div class="form-actions"><button class="btn ghost" id="cCancelar">Cancelar</button><button class="btn primary big" id="cConfirmar">Confirmar venta</button></div>
    `, (m) => {
      const upd = () => {
        const met = $('input[name=metodo]:checked', m).value;
        $('#bloqueEfectivo', m).hidden = met !== 'efectivo';
        $('#bloqueRef', m).hidden = met === 'efectivo';
        const c = r2((Number($('#recibido', m).value) || 0) - t.total);
        $('#cambio', m).textContent = money(Math.max(0, c));
        $('#cambio', m).classList.toggle('neg', c < 0);
      };
      m.addEventListener('input', upd); m.addEventListener('change', upd);
      $('.billetes', m).addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) { $('#recibido', m).value = b.dataset.b; upd(); } });
      $('#recibido', m).addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#cConfirmar', m).click(); });
      $('#cCancelar', m).onclick = cerrarModal;
      $('#cConfirmar', m).onclick = () => {
        const metodo = $('input[name=metodo]:checked', m).value;
        const recibido = metodo === 'efectivo' ? r2($('#recibido', m).value) : t.total;
        if (recibido < t.total) { toast('El monto recibido es menor al total', 'err'); return; }
        const venta = registrarVenta(t, metodo, recibido, $('#referencia', m).value.trim());
        const imprimir = $('#imprimirTicket', m).checked;
        cerrarModal();
        toast(`Venta ${folioTxt(venta.folio)} registrada. Cambio: ${money(venta.cambio)}`);
        if (imprimir) imprimirTicket(venta);
      };
      upd();
      $('#recibido', m).select();
    });
  }

  function registrarVenta(t, metodo, recibido, referencia) {
    const d = D();
    // Verificación final de existencias
    for (const l of carrito) {
      const p = producto(l.productoId);
      if (!p || p.stock < l.cantidad) throw new Error('Existencia insuficiente: ' + (p ? p.nombre : 'producto eliminado'));
    }
    const venta = {
      id: Store.uid(),
      folio: d.siguienteFolio++,
      fecha: new Date().toISOString(),
      clienteId: $('#ventaCliente').value || null,
      items: carrito.map((l) => {
        const p = producto(l.productoId);
        p.stock -= l.cantidad;
        return { productoId: p.id, sku: p.sku, nombre: p.nombre, cantidad: l.cantidad, precio: l.precio, costo: p.costo };
      }),
      descuentoPct: Number($('#descuentoGlobal').value) || 0,
      ...t,
      metodo, recibido, referencia,
      cambio: r2(recibido - t.total),
      estado: 'completada',
    };
    d.ventas.push(venta);
    Store.guardar();
    carrito = []; $('#descuentoGlobal').value = 0; $('#ventaCliente').value = '';
    renderCarrito(); renderResultados();
    return venta;
  }

  function ticketHTML(v) {
    const c = D().config; const cli = v.clienteId && cliente(v.clienteId);
    return `<div class="ticket">
      <h1>${esc(c.negocio)}</h1>
      ${c.direccion ? `<p>${esc(c.direccion)}</p>` : ''}
      ${c.telefono ? `<p>Tel. ${esc(c.telefono)}</p>` : ''}
      ${c.rfc ? `<p>RFC ${esc(c.rfc)}</p>` : ''}
      <hr><p>Folio: <b>${folioTxt(v.folio)}</b><br>${fechaLocal(v.fecha)}<br>Cliente: ${esc(cli ? cli.nombre : 'Público en general')}</p>
      ${v.estado === 'cancelada' ? '<p class="cancel">*** CANCELADA ***</p>' : ''}
      <hr><table>${v.items.map((i) => `<tr><td colspan="3">${esc(i.nombre)}</td></tr>
        <tr><td>${i.cantidad} x ${money(i.precio)}</td><td></td><td class="num">${money(i.cantidad * i.precio)}</td></tr>`).join('')}</table>
      <hr><table>
        ${v.descuento ? `<tr><td>Descuento (${v.descuentoPct}%)</td><td class="num">-${money(v.descuento)}</td></tr>` : ''}
        <tr><td>Subtotal</td><td class="num">${money(v.subtotal)}</td></tr>
        <tr><td>IVA (${v.tasa}%)</td><td class="num">${money(v.iva)}</td></tr>
        <tr class="big"><td>TOTAL</td><td class="num">${money(v.total)}</td></tr>
        <tr><td>${METODOS[v.metodo]}</td><td class="num">${money(v.recibido)}</td></tr>
        ${v.metodo === 'efectivo' ? `<tr><td>Cambio</td><td class="num">${money(v.cambio)}</td></tr>` : ''}
        ${v.referencia ? `<tr><td>Ref.</td><td class="num">${esc(v.referencia)}</td></tr>` : ''}
      </table>
      <hr><p>Artículos: ${v.items.reduce((s, i) => s + i.cantidad, 0)}</p>
      ${c.mensaje ? `<p>${esc(c.mensaje)}</p>` : ''}
    </div>`;
  }
  function imprimir(html) {
    $('#printArea').innerHTML = html;
    setTimeout(() => window.print(), 50);
  }
  const imprimirTicket = (v) => imprimir(ticketHTML(v));

  /* ====================== INVENTARIO ====================== */
  renders.productos = function () {
    llenarCategorias();
    const q = $('#buscarInv').value.trim(); const cat = $('#filtroInvCategoria').value; const bajo = $('#soloBajo').checked;
    const ps = D().productos;
    const lista = ps.filter((p) => (!cat || p.categoria === cat) && (!bajo || p.stock <= p.stockMin) && coincide(p, q))
      .sort((a, b) => a.sku.localeCompare(b.sku));
    const valorCosto = ps.reduce((s, p) => s + p.costo * Math.max(0, p.stock), 0);
    const valorVenta = ps.reduce((s, p) => s + p.precio * Math.max(0, p.stock), 0);
    const nBajo = ps.filter((p) => p.stock <= p.stockMin).length;
    $('#statsInv').innerHTML = `
      <div class="stat"><span>Productos</span><b>${ps.length}</b></div>
      <div class="stat"><span>Piezas en existencia</span><b>${ps.reduce((s, p) => s + Math.max(0, p.stock), 0)}</b></div>
      <div class="stat"><span>Valor a costo</span><b>${money(valorCosto)}</b></div>
      <div class="stat"><span>Valor a precio de venta</span><b>${money(valorVenta)}</b></div>
      <div class="stat ${nBajo ? 'warn' : ''}"><span>Con stock bajo</span><b>${nBajo}</b></div>`;
    $('#tblInventario tbody').innerHTML = lista.map((p) => {
      const margen = p.precio ? ((p.precio - p.costo) / p.precio) * 100 : 0;
      return `<tr>
        <td><code>${esc(p.sku)}</code><div class="muted small">${esc(p.codigoBarras)}</div></td>
        <td><b>${esc(p.nombre)}</b><div class="muted small">${esc(p.compatibilidad)}</div></td>
        <td>${esc(p.categoria)}</td><td>${esc(p.marca)}</td><td>${esc(p.ubicacion)}</td>
        <td class="num">${money(p.costo)}</td><td class="num">${money(p.precio)}</td>
        <td class="num">${margen.toFixed(1)}%</td>
        <td class="num"><span class="badge ${p.stock <= 0 ? 'bad' : p.stock <= p.stockMin ? 'warn' : 'good'}">${p.stock}</span><div class="muted small">mín. ${p.stockMin}</div></td>
        <td class="actions">
          <button class="btn sm" data-entrada="${p.id}">+ Entrada</button>
          <button class="btn sm" data-edit="${p.id}">Editar</button>
          <button class="btn sm danger" data-borrar="${p.id}">Borrar</button>
        </td></tr>`;
    }).join('') || '<tr><td colspan="10" class="empty">Sin productos</td></tr>';
  };

  function formProducto(p) {
    const nuevo = !p;
    p = p || { sku: '', codigoBarras: '', nombre: '', categoria: '', marca: '', compatibilidad: '', ubicacion: '', costo: 0, precio: 0, stock: 0, stockMin: 1 };
    abrirModal(nuevo ? 'Nuevo producto' : 'Editar producto', `
      <form class="form grid2" id="fProd">
        <label>SKU / Clave * <input name="sku" required value="${esc(p.sku)}" autofocus></label>
        <label>Código de barras <input name="codigoBarras" value="${esc(p.codigoBarras)}"></label>
        <label class="full">Descripción * <input name="nombre" required value="${esc(p.nombre)}"></label>
        <label>Categoría <input name="categoria" list="dlCat" value="${esc(p.categoria)}"></label>
        <label>Marca <input name="marca" value="${esc(p.marca)}"></label>
        <label class="full">Compatibilidad (vehículos, años, motores) <input name="compatibilidad" value="${esc(p.compatibilidad)}" placeholder="Ej. Nissan Tsuru 1992-2017"></label>
        <label>Ubicación en almacén <input name="ubicacion" value="${esc(p.ubicacion)}" placeholder="Ej. Pasillo A, anaquel 3"></label>
        <label>Stock mínimo <input name="stockMin" type="number" min="0" step="1" value="${p.stockMin}"></label>
        <label>Costo <input name="costo" type="number" min="0" step="0.01" value="${p.costo}"></label>
        <label>Precio de venta * <input name="precio" type="number" min="0" step="0.01" required value="${p.precio}"></label>
        <label>Existencia <input name="stock" type="number" step="1" value="${p.stock}"></label>
        <div class="full muted small" id="margenInfo"></div>
        <datalist id="dlCat">${categorias().map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
        <div class="form-actions full"><button type="button" class="btn ghost" id="fpCancel">Cancelar</button><button class="btn primary">Guardar</button></div>
      </form>`, (m) => {
      const f = $('#fProd', m);
      const mg = () => {
        const c = +f.costo.value || 0, pr = +f.precio.value || 0;
        $('#margenInfo', m).textContent = pr ? `Utilidad por pieza: ${money(pr - c)} · Margen ${(((pr - c) / pr) * 100).toFixed(1)}%` : '';
      };
      f.addEventListener('input', mg); mg();
      $('#fpCancel', m).onclick = cerrarModal;
      f.onsubmit = (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(f));
        const sku = v.sku.trim();
        const dup = D().productos.find((x) => x !== p && (norm(x.sku) === norm(sku) || (v.codigoBarras.trim() && x.codigoBarras === v.codigoBarras.trim())));
        if (dup) { toast(`Ya existe un producto con ese SKU o código: ${dup.nombre}`, 'err'); return; }
        const datos = {
          sku, codigoBarras: v.codigoBarras.trim(), nombre: v.nombre.trim(), categoria: v.categoria.trim(), marca: v.marca.trim(),
          compatibilidad: v.compatibilidad.trim(), ubicacion: v.ubicacion.trim(),
          costo: r2(v.costo), precio: r2(v.precio), stock: parseInt(v.stock, 10) || 0, stockMin: parseInt(v.stockMin, 10) || 0,
        };
        if (nuevo) D().productos.push({ id: Store.uid(), ...datos }); else Object.assign(p, datos);
        Store.guardar(); cerrarModal(); renders.productos(); renderResultados(); llenarCategorias();
        toast('Producto guardado');
      };
    });
  }

  function entradaMercancia(p) {
    abrirModal('Entrada de mercancía', `
      <p><b>${esc(p.nombre)}</b> <code>${esc(p.sku)}</code><br>Existencia actual: <b>${p.stock}</b></p>
      <form class="form" id="fEnt">
        <label>Cantidad recibida <input name="cant" type="number" min="1" step="1" value="1" required autofocus></label>
        <label>Nuevo costo unitario (opcional) <input name="costo" type="number" min="0" step="0.01" placeholder="${p.costo}"></label>
        <div class="form-actions"><button type="button" class="btn ghost" id="feCancel">Cancelar</button><button class="btn primary">Registrar entrada</button></div>
      </form>`, (m) => {
      $('#feCancel', m).onclick = cerrarModal;
      $('#fEnt', m).onsubmit = (e) => {
        e.preventDefault();
        const f = e.target; const n = parseInt(f.cant.value, 10) || 0;
        if (n <= 0) return;
        p.stock += n;
        if (f.costo.value !== '') p.costo = r2(f.costo.value);
        Store.guardar(); cerrarModal(); renders.productos(); renderResultados();
        toast(`Entrada registrada. Nueva existencia: ${p.stock}`);
      };
    });
  }

  $('#btnNuevoProducto').onclick = () => formProducto();
  ['#buscarInv', '#filtroInvCategoria', '#soloBajo'].forEach((s) => $(s).addEventListener('input', () => renders.productos()));
  $('#tblInventario').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.edit) formProducto(producto(b.dataset.edit));
    if (b.dataset.entrada) entradaMercancia(producto(b.dataset.entrada));
    if (b.dataset.borrar) {
      const p = producto(b.dataset.borrar);
      if (!confirm(`¿Borrar "${p.nombre}"? Las ventas anteriores se conservan.`)) return;
      D().productos = D().productos.filter((x) => x !== p);
      carrito = carrito.filter((l) => l.productoId !== p.id);
      Store.guardar(); renders.productos(); renderResultados(); renderCarrito();
    }
  });

  const CAMPOS_CSV = ['sku', 'codigoBarras', 'nombre', 'categoria', 'marca', 'compatibilidad', 'ubicacion', 'costo', 'precio', 'stock', 'stockMin'];
  $('#btnExportCsv').onclick = () => {
    const filas = [CAMPOS_CSV.join(',')].concat(D().productos.map((p) => CAMPOS_CSV.map((k) => csvCell(p[k])).join(',')));
    descargar(`inventario_${hoyISO()}.csv`, '﻿' + filas.join('\r\n'), 'text/csv;charset=utf-8');
  };
  $('#fileCsv').onchange = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const rows = parseCSV(await file.text());
    if (rows.length < 2) { toast('El archivo no tiene datos', 'err'); return; }
    const head = rows[0].map((h) => h.trim());
    if (!head.includes('sku') || !head.includes('nombre')) { toast('El CSV debe tener columnas "sku" y "nombre" (exporta uno para ver el formato)', 'err'); return; }
    let nuevos = 0, act = 0;
    for (const r of rows.slice(1)) {
      const o = Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()]));
      if (!o.sku || !o.nombre) continue;
      const datos = {};
      for (const k of CAMPOS_CSV) if (k in o) datos[k] = ['costo', 'precio'].includes(k) ? r2(o[k]) : ['stock', 'stockMin'].includes(k) ? parseInt(o[k], 10) || 0 : o[k];
      const ex = D().productos.find((p) => norm(p.sku) === norm(o.sku));
      if (ex) { Object.assign(ex, datos); act++; }
      else { D().productos.push({ id: Store.uid(), codigoBarras: '', categoria: '', marca: '', compatibilidad: '', ubicacion: '', costo: 0, precio: 0, stock: 0, stockMin: 0, ...datos }); nuevos++; }
    }
    Store.guardar(); renders.productos(); renderResultados();
    toast(`Importación: ${nuevos} nuevos, ${act} actualizados`);
  };

  /* ====================== VENTAS ====================== */
  function ventasFiltradas() {
    const desde = $('#ventasDesde').value, hasta = $('#ventasHasta').value, q = norm($('#buscarVenta').value.trim());
    return D().ventas.filter((v) => {
      const f = hoyISO(new Date(v.fecha));
      if (desde && f < desde) return false;
      if (hasta && f > hasta) return false;
      if (q) { const c = v.clienteId && cliente(v.clienteId); if (!norm(folioTxt(v.folio) + ' ' + (c ? c.nombre : '')).includes(q)) return false; }
      return true;
    }).sort((a, b) => b.folio - a.folio);
  }
  renders.ventas = function () {
    const lista = ventasFiltradas();
    $('#tblVentas tbody').innerHTML = lista.map((v) => {
      const c = v.clienteId && cliente(v.clienteId);
      return `<tr class="${v.estado === 'cancelada' ? 'cancelada' : ''}">
        <td><b>${folioTxt(v.folio)}</b></td><td>${fechaLocal(v.fecha)}</td><td>${esc(c ? c.nombre : 'Público en general')}</td>
        <td class="num">${v.items.reduce((s, i) => s + i.cantidad, 0)}</td><td>${METODOS[v.metodo]}</td>
        <td class="num">${money(v.total)}</td>
        <td><span class="badge ${v.estado === 'cancelada' ? 'bad' : 'good'}">${v.estado}</span></td>
        <td class="actions"><button class="btn sm" data-ver="${v.id}">Ver</button><button class="btn sm" data-reimp="${v.id}">Reimprimir</button>
        ${v.estado !== 'cancelada' ? `<button class="btn sm danger" data-cancel="${v.id}">Cancelar</button>` : ''}</td></tr>`;
    }).join('') || '<tr><td colspan="8" class="empty">No hay ventas en este periodo</td></tr>';
  };
  ['#ventasDesde', '#ventasHasta', '#buscarVenta'].forEach((s) => $(s).addEventListener('input', () => renders.ventas()));
  $('#tblVentas').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const v = D().ventas.find((x) => x.id === (b.dataset.ver || b.dataset.reimp || b.dataset.cancel));
    if (b.dataset.ver) abrirModal('Venta ' + folioTxt(v.folio), `<div class="ticket preview">${ticketHTML(v)}</div>`);
    if (b.dataset.reimp) imprimirTicket(v);
    if (b.dataset.cancel) {
      if (!confirm(`¿Cancelar la venta ${folioTxt(v.folio)} por ${money(v.total)}? Los productos regresarán al inventario.`)) return;
      for (const i of v.items) { const p = producto(i.productoId); if (p) p.stock += i.cantidad; }
      v.estado = 'cancelada'; v.fechaCancelacion = new Date().toISOString();
      Store.guardar(); renders.ventas(); renderResultados();
      toast('Venta cancelada y existencias devueltas');
    }
  });
  $('#btnExportVentas').onclick = () => {
    const filas = [['folio', 'fecha', 'cliente', 'estado', 'metodo', 'sku', 'producto', 'cantidad', 'precio', 'importe', 'total_venta'].join(',')];
    for (const v of ventasFiltradas()) {
      const c = v.clienteId && cliente(v.clienteId);
      for (const i of v.items) filas.push([folioTxt(v.folio), fechaLocal(v.fecha), c ? c.nombre : 'Público en general', v.estado, METODOS[v.metodo], i.sku, i.nombre, i.cantidad, i.precio, r2(i.cantidad * i.precio), v.total].map(csvCell).join(','));
    }
    descargar(`ventas_${hoyISO()}.csv`, '﻿' + filas.join('\r\n'), 'text/csv;charset=utf-8');
  };

  /* ====================== CLIENTES ====================== */
  renders.clientes = function () {
    const q = $('#buscarCliente').value.trim();
    const lista = D().clientes.filter((c) => !q || norm([c.nombre, c.telefono, c.rfc, c.vehiculo, c.email].join(' ')).includes(norm(q)))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
    $('#tblClientes tbody').innerHTML = lista.map((c) => {
      const vs = D().ventas.filter((v) => v.clienteId === c.id && v.estado !== 'cancelada');
      return `<tr><td><b>${esc(c.nombre)}</b><div class="muted small">${esc(c.email)}</div></td><td>${esc(c.telefono)}</td><td>${esc(c.rfc)}</td><td>${esc(c.vehiculo)}</td>
        <td class="num">${vs.length}</td><td class="num">${money(vs.reduce((s, v) => s + v.total, 0))}</td>
        <td class="actions"><button class="btn sm" data-edit="${c.id}">Editar</button><button class="btn sm danger" data-borrar="${c.id}">Borrar</button></td></tr>`;
    }).join('') || '<tr><td colspan="7" class="empty">Sin clientes registrados</td></tr>';
  };
  function formCliente(c) {
    const nuevo = !c; c = c || { nombre: '', telefono: '', rfc: '', email: '', vehiculo: '' };
    abrirModal(nuevo ? 'Nuevo cliente' : 'Editar cliente', `
      <form class="form grid2" id="fCli">
        <label class="full">Nombre / Razón social * <input name="nombre" required value="${esc(c.nombre)}" autofocus></label>
        <label>Teléfono <input name="telefono" value="${esc(c.telefono)}"></label>
        <label>RFC <input name="rfc" value="${esc(c.rfc)}"></label>
        <label>Correo <input name="email" type="email" value="${esc(c.email)}"></label>
        <label>Vehículo(s) <input name="vehiculo" value="${esc(c.vehiculo)}" placeholder="Ej. Jetta 2012"></label>
        <div class="form-actions full"><button type="button" class="btn ghost" id="fcCancel">Cancelar</button><button class="btn primary">Guardar</button></div>
      </form>`, (m) => {
      $('#fcCancel', m).onclick = cerrarModal;
      $('#fCli', m).onsubmit = (e) => {
        e.preventDefault();
        const v = Object.fromEntries(Object.entries(Object.fromEntries(new FormData(e.target))).map(([k, x]) => [k, x.trim()]));
        if (nuevo) D().clientes.push({ id: Store.uid(), ...v }); else Object.assign(c, v);
        Store.guardar(); cerrarModal(); renders.clientes(); llenarClientesVenta(); toast('Cliente guardado');
      };
    });
  }
  $('#btnNuevoCliente').onclick = () => formCliente();
  $('#buscarCliente').addEventListener('input', () => renders.clientes());
  $('#tblClientes').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const c = cliente(b.dataset.edit || b.dataset.borrar);
    if (b.dataset.edit) formCliente(c);
    if (b.dataset.borrar && confirm(`¿Borrar al cliente "${c.nombre}"?`)) {
      D().clientes = D().clientes.filter((x) => x !== c); Store.guardar(); renders.clientes(); llenarClientesVenta();
    }
  });

  /* ====================== CORTE DE CAJA ====================== */
  function datosCorte() {
    const fecha = $('#corteFecha').value || hoyISO();
    const delDia = D().ventas.filter((v) => hoyISO(new Date(v.fecha)) === fecha);
    const ok = delDia.filter((v) => v.estado !== 'cancelada');
    const canc = delDia.filter((v) => v.estado === 'cancelada');
    const porMetodo = Object.fromEntries(Object.keys(METODOS).map((k) => [k, r2(ok.filter((v) => v.metodo === k).reduce((s, v) => s + v.total, 0))]));
    const total = r2(ok.reduce((s, v) => s + v.total, 0));
    const iva = r2(ok.reduce((s, v) => s + v.iva, 0));
    const descuentos = r2(ok.reduce((s, v) => s + v.descuento, 0));
    // utilidad bruta: lo cobrado (después de descuentos, antes de IVA agregado) menos el costo registrado
    const costo = r2(ok.reduce((s, v) => s + v.items.reduce((a, i) => a + i.cantidad * (i.costo || 0), 0), 0));
    const utilidad = r2(ok.reduce((s, v) => s + (v.importe - v.descuento), 0) - costo);
    const prods = {};
    for (const v of ok) for (const i of v.items) { prods[i.sku] = prods[i.sku] || { nombre: i.nombre, cant: 0, imp: 0 }; prods[i.sku].cant += i.cantidad; prods[i.sku].imp += i.cantidad * i.precio; }
    const top = Object.entries(prods).sort((a, b) => b[1].cant - a[1].cant).slice(0, 10);
    const fondo = r2($('#corteFondo').value);
    return { fecha, ok, canc, porMetodo, total, iva, descuentos, costo, utilidad, top, fondo, efectivoCaja: r2(fondo + porMetodo.efectivo) };
  }
  renders.corte = function () {
    if (!$('#corteFecha').value) $('#corteFecha').value = hoyISO();
    const c = datosCorte();
    $('#corteContenido').innerHTML = `
      <div class="stats">
        <div class="stat"><span>Ventas</span><b>${c.ok.length}</b></div>
        <div class="stat"><span>Total vendido</span><b>${money(c.total)}</b></div>
        ${Object.entries(METODOS).map(([k, v]) => `<div class="stat"><span>${v}</span><b>${money(c.porMetodo[k])}</b></div>`).join('')}
        <div class="stat good"><span>Efectivo esperado en caja</span><b>${money(c.efectivoCaja)}</b></div>
      </div>
      <div class="stats">
        <div class="stat"><span>IVA cobrado</span><b>${money(c.iva)}</b></div>
        <div class="stat"><span>Descuentos otorgados</span><b>${money(c.descuentos)}</b></div>
        <div class="stat"><span>Costo de lo vendido</span><b>${money(c.costo)}</b></div>
        <div class="stat"><span>Utilidad bruta (venta − costo)</span><b>${money(c.utilidad)}</b></div>
        <div class="stat ${c.canc.length ? 'warn' : ''}"><span>Ventas canceladas</span><b>${c.canc.length}</b></div>
      </div>
      <h3>Productos más vendidos</h3>
      <table class="tbl"><thead><tr><th>SKU</th><th>Producto</th><th class="num">Piezas</th><th class="num">Importe</th></tr></thead>
      <tbody>${c.top.map(([sku, p]) => `<tr><td><code>${esc(sku)}</code></td><td>${esc(p.nombre)}</td><td class="num">${p.cant}</td><td class="num">${money(p.imp)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Sin ventas este día</td></tr>'}</tbody></table>`;
  };
  ['#corteFecha', '#corteFondo'].forEach((s) => $(s).addEventListener('input', () => renders.corte()));
  $('#btnImprimirCorte').onclick = () => {
    const c = datosCorte(); const cfg = D().config;
    imprimir(`<div class="ticket"><h1>${esc(cfg.negocio)}</h1><p><b>CORTE DE CAJA</b><br>${c.fecha}<br>Impreso: ${fechaLocal(new Date().toISOString())}</p><hr>
      <table>
        <tr><td>Ventas</td><td class="num">${c.ok.length}</td></tr>
        <tr><td>Canceladas</td><td class="num">${c.canc.length}</td></tr>
        ${Object.entries(METODOS).map(([k, v]) => `<tr><td>${v}</td><td class="num">${money(c.porMetodo[k])}</td></tr>`).join('')}
        <tr class="big"><td>TOTAL</td><td class="num">${money(c.total)}</td></tr>
        <tr><td>IVA</td><td class="num">${money(c.iva)}</td></tr>
        <tr><td>Descuentos</td><td class="num">${money(c.descuentos)}</td></tr>
      </table><hr><table>
        <tr><td>Fondo inicial</td><td class="num">${money(c.fondo)}</td></tr>
        <tr><td>+ Ventas efectivo</td><td class="num">${money(c.porMetodo.efectivo)}</td></tr>
        <tr class="big"><td>Efectivo en caja</td><td class="num">${money(c.efectivoCaja)}</td></tr>
      </table><hr><p>Firma: ____________________</p></div>`);
  };

  /* ====================== CONFIGURACIÓN ====================== */
  renders.config = function () {
    const f = $('#formConfig'); const c = D().config;
    for (const k of ['negocio', 'direccion', 'telefono', 'rfc', 'iva', 'mensaje']) f[k].value = c[k] ?? '';
    f.preciosConIva.checked = !!c.preciosConIva;
    $('#rutaDatos').textContent = Store.rutaDatos();
  };
  $('#formConfig').onsubmit = (e) => {
    e.preventDefault(); const f = e.target;
    Object.assign(D().config, {
      negocio: f.negocio.value.trim(), direccion: f.direccion.value.trim(), telefono: f.telefono.value.trim(), rfc: f.rfc.value.trim(),
      iva: Number(f.iva.value) || 0, preciosConIva: f.preciosConIva.checked, mensaje: f.mensaje.value.trim(),
    });
    Store.guardar(); aplicarConfig(); renderCarrito(); toast('Configuración guardada');
  };
  $('#btnRespaldo').onclick = () => descargar(`respaldo_pos_${hoyISO()}.json`, JSON.stringify(D(), null, 2), 'application/json');
  $('#fileRespaldo').onchange = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (!Array.isArray(d.productos) || !Array.isArray(d.ventas)) throw new Error('Formato no válido');
      if (!confirm('Esto reemplazará TODOS los datos actuales por los del respaldo. ¿Continuar?')) return;
      Store.reemplazar(d); carrito = []; iniciar(); toast('Respaldo restaurado');
    } catch (err) { toast('No se pudo restaurar: ' + err.message, 'err'); }
  };
  $('#btnBorrarTodo').onclick = () => {
    if (!confirm('¿Borrar TODOS los productos, clientes y ventas? Esta acción no se puede deshacer.')) return;
    if (!confirm('Última confirmación: se perderá toda la información. Te recomendamos descargar un respaldo antes. ¿Borrar de todos modos?')) return;
    Store.reiniciar(); carrito = []; iniciar(); toast('Datos borrados');
  };

  /* ====================== GENERAL ====================== */
  function aplicarConfig() {
    $('#nombreNegocio').textContent = D().config.negocio || 'POS Refacciones';
    document.title = (D().config.negocio || 'POS') + ' — Punto de venta';
  }
  $('#modalCerrar').onclick = cerrarModal;
  $('#modal').addEventListener('mousedown', (e) => { if (e.target.id === 'modal') cerrarModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#modal').hidden) cerrarModal();
    if (e.key === 'F2') { e.preventDefault(); if ($('#modal').hidden) { irA('venta'); cobrar(); } }
    if (e.key === 'F1') { e.preventDefault(); irA('venta'); }
  });
  $('#btnCobrar').onclick = cobrar;

  const reloj = () => ($('#reloj').textContent = new Date().toLocaleString('es-MX', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }));
  setInterval(reloj, 15000); reloj();

  function iniciar() {
    aplicarConfig(); llenarCategorias(); llenarClientesVenta();
    renderResultados(); renderCarrito();
    const activa = $('#tabs button.active').dataset.view;
    irA(activa);
  }
  iniciar();
})();
