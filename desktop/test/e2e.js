// Prueba de punta a punta: Matriz + 2 sucursales, cada una con su base, intercambiando paquetes.
const { _electron: electron } = require('playwright-core');
const fs = require('fs'), path = require('path');
const ROOT = '/tmp/enkil-e2e'; fs.rmSync(ROOT, { recursive: true, force: true });
const PK = path.join(ROOT, 'paquetes'); fs.mkdirSync(PK, { recursive: true });
const SHOTS = process.env.SHOTS || '/tmp/enkil-shots'; fs.mkdirSync(SHOTS, { recursive: true });
const log = (...a) => console.log(...a);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok', m); };

async function launch(name) {
  const app = await electron.launch({ args: [path.join(__dirname, '..')], env: { ...process.env, ENKIL_DATA_DIR: path.join(ROOT, name) } });
  const page = await app.firstWindow();
  page.on('pageerror', e => console.log(name, 'PAGEERROR', e.message));
  page.on('console', m => { if (m.type() === 'error') console.log(name, 'console', m.text()); });
  await page.setViewportSize({ width: 1366, height: 860 }).catch(() => {});
  // diálogos de archivo automáticos
  await app.evaluate(({ dialog }, pk) => {
    dialog.showSaveDialog = async (_w, o) => ({ canceled: false, filePath: pk + '/' + String(o.defaultPath).split(/[\\/]/).pop() });
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [globalThis.__next] });
  }, PK);
  const setNext = f => app.evaluate((_e, f) => { globalThis.__next = f; }, f);
  return { app, page, setNext };
}
const lastPkg = pat => fs.readdirSync(PK).filter(f => f.includes(pat)).map(f => path.join(PK, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
const shot = (p, n) => p.screenshot({ path: path.join(SHOTS, n + '.png') });
const pin = async (p, digits) => { for (const k of digits) await p.click(`[data-pk="${k}"]`); await p.waitForTimeout(300); };

(async () => {
  // ---------- MATRIZ ----------
  const M = await launch('matriz'); const m = M.page;
  await m.waitForSelector('#setup:not([hidden])'); await shot(m, '01-setup');
  await m.click('[data-st="matriz"]'); await m.fill('#stC', 'CEDIS'); await m.fill('#stN', 'Matriz Dimor CEDIS'); await m.click('#stF .go');
  await m.waitForSelector('#lkSetup');
  await m.fill('#suN', 'Efrén Mendoza'); await m.fill('#suP', '1111'); await m.fill('#suP2', '1111'); await m.click('#lkSetup .go');
  await m.waitForSelector('#lock', { state: 'hidden' });
  ok((await m.textContent('#estado')).includes('Matriz'), 'Matriz configurada y admin creado');
  // sucursales
  await m.evaluate(() => { location.hash = 'configuracion'; });
  for (const [c, n] of [['TOL', 'Flacos Toluca'], ['MET', 'Flacos Metepec']]) { await m.fill('#sCod', c); await m.fill('#sNom', n); await m.click('#fSuc button'); await m.waitForTimeout(150); }
  // catálogo con precio por sucursal
  await m.evaluate(() => { location.hash = 'catalogo'; }); await m.waitForTimeout(200);
  await m.fill('#pSku', 'BAL-FT150'); await m.fill('#pNom', 'Balata delantera FT150'); await m.fill('#pMarca', 'Italika'); await m.fill('#pCat', 'Frenos'); await m.fill('#pComp', 'FT150'); await m.fill('#pPre', '100'); await m.fill('#pCos', '55'); await m.fill('#pSat', '25174800');
  await m.fill('[data-psuc="TOL"]', '120'); await m.click('#fProd button[type=submit]'); await m.waitForTimeout(250);
  await m.fill('#pSku', 'CAD-428'); await m.fill('#pNom', 'Cadena 428H'); await m.fill('#pCat', 'Transmisión'); await m.fill('#pPre', '290'); await m.fill('#pCos', '160'); await m.click('#fProd button[type=submit]'); await m.waitForTimeout(250);
  await shot(m, '02-catalogo-matriz');
  ok(await m.evaluate(() => precioDe('TOL', 'BAL-FT150') === 120 && precioDe('MET', 'BAL-FT150') === 100), 'Precio por sucursal: TOL 120, MET 100 (base)');
  // usuario cajero para TOL
  await m.evaluate(() => { location.hash = 'usuarios'; }); await m.waitForTimeout(150);
  await m.click('#nuevoUsr'); await m.fill('#uN', 'Ana López'); await m.selectOption('#uP', 'cajero'); await m.fill('#uPin', '2222'); await m.click('#uTodas'); await m.check('[data-us="TOL"]'); await m.click('#dF .pri'); await m.waitForTimeout(250);
  ok(await m.$eval('[data-pm="cajero|mods|clientes"]', e => e.value) === 'ver' && await m.$eval('[data-pm="cajero|mods|vender"]', e => e.value) === 'editar', 'Matriz: cajero con Clientes en solo consulta y Vender en edición');
  await shot(m, '02b-perfiles');
  // paquetes a sucursales
  await m.evaluate(() => { location.hash = 'sincronizar'; }); await m.waitForTimeout(200);
  await m.selectOption('#sxD', 'TOL'); await m.click('[data-sx="matriz"]'); await m.waitForTimeout(300);
  await m.selectOption('#sxD', 'MET'); await m.click('[data-sx="matriz"]'); await m.waitForTimeout(300);
  ok(lastPkg('a-TOL') && lastPkg('a-MET'), 'Matriz generó paquetes para TOL y MET');

  // ---------- SUCURSAL TOL ----------
  const T = await launch('tol'); const t = T.page;
  await t.waitForSelector('#setup:not([hidden])');
  await t.click('[data-st="sucursal"]'); await t.fill('#stC', 'TOL'); await t.fill('#stN', 'Flacos Toluca'); await t.click('#stF .go');
  await t.waitForSelector('#lkBody [data-si]'); await shot(t, '03-sucursal-sin-usuarios');
  await T.setNext(lastPkg('a-TOL')); await t.click('#lkBody [data-si]'); await t.waitForTimeout(600);
  await t.click('#dF .pri').catch(() => {});
  await t.waitForSelector('.ugrid'); await shot(t, '04-quien-atiende');
  ok((await t.$$('[data-lu]')).length === 2, 'TOL recibió los 2 usuarios de la Matriz');
  // admin carga existencias
  await t.click('.ugrid button:has-text("Efrén")'); await pin(t, '1111');
  ok(await t.evaluate(() => isSuc() && cur === 'TOL' && allowedSucs().length === 1), 'TOL opera solo su sucursal');
  await t.evaluate(() => { location.hash = 'catalogo'; }); await t.waitForTimeout(150);
  ok(!(await t.isVisible('#fProd')), 'En sucursal el catálogo es de solo lectura');
  await t.fill('#csvI', 'sku,sucursal,existencia,minimo\nBAL-FT150,TOL,10,2\nCAD-428,TOL,4,1'); await t.click('#impI'); await t.waitForTimeout(400);
  ok(await t.evaluate(() => qty('TOL', 'BAL-FT150') === 10), 'Existencias de TOL cargadas');
  await t.click('#lockBtn'); await t.click('.ugrid button:has-text("Ana")'); await pin(t, '2222');
  // turno + venta
  await t.evaluate(() => { location.hash = 'vender'; }); await t.waitForTimeout(150);
  ok(await t.isDisabled('#cobrar'), 'Sin turno no se puede cobrar');
  await t.click('#turnoBtn'); await t.fill('#tfF', '500'); await t.click('#dF .pri'); await t.waitForTimeout(250);
  await t.click('[data-add="BAL-FT150"]'); await t.click('[data-add="BAL-FT150"]'); await t.waitForTimeout(100);
  ok((await t.textContent('#cobrar')).includes('240.00'), 'Venta usa el precio de TOL (2 × $120)');
  await shot(t, '05-venta-tol');
  await t.keyboard.press('F4'); await t.waitForTimeout(150);
  for (const k of '300') await t.keyboard.press(k);
  await t.keyboard.press('Enter'); await t.waitForTimeout(500); await shot(t, '06-cobro-ok');
  ok((await t.textContent('#okAmt')).includes('60.00'), 'Cambio $60');
  await t.click('#okNew');
  // cotización y apartado (requiere cliente)
  await t.click('[data-add="CAD-428"]'); await t.click('#cotizar'); await t.click('#dF .pri'); await t.waitForTimeout(250); await t.click('#dF .pri');
  ok(await t.evaluate(() => S.cot.length === 1), 'Cotización guardada');
  // niveles: el cajero consulta clientes pero no los crea ni edita
  await t.click('#cambiarCli'); await t.waitForTimeout(150);
  ok(!(await t.isVisible('#dF button:has-text("Nuevo cliente")')), 'Cajero no puede crear clientes desde la venta');
  await t.click('#dX');
  await t.evaluate(() => { location.hash = 'clientes'; }); await t.waitForTimeout(200);
  ok(await t.isHidden('#nuevoCli') && await t.evaluate(() => canM('clientes') && !canE('clientes')), 'Cajero: Clientes en solo consulta (sin botón Nuevo)');
  await t.evaluate(() => setDoc('clientes/C-TOL-T1', { nombre: 'Taller Moto Express', tipo: 'taller', rfc: 'TME010101AB1', cp: '50000', regimen: '612', usoCfdi: 'G03', limite: 5000, saldo: 0, suc: 'TOL', ts: Date.now() }));
  await t.waitForTimeout(200); await t.click('[data-cs="C-TOL-T1"]'); await t.waitForTimeout(150);
  ok(await t.isVisible('[data-vcli]') && !(await t.isVisible('[data-ecli]')), 'Cajero ve el detalle y puede venderle, pero no editarlo');
  await t.evaluate(() => { location.hash = 'vender'; }); await t.waitForTimeout(150);
  await t.evaluate(() => { tkCli = S.cli.find(c => c.nombre.startsWith('Taller')); renderTk(true); });
  await t.click('#apartar'); await t.waitForTimeout(100); await t.click('#dF .pri'); await t.waitForTimeout(400); await t.click('#dF .pri');
  ok(await t.evaluate(() => S.apa.length === 1 && qty('TOL', 'CAD-428') === 3), 'Apartado guardado y pieza apartada sale del disponible');
  // devolución de 1 balata
  await t.evaluate(() => { location.hash = 'ventas'; }); await t.waitForTimeout(400); await shot(t, '07-ventas');
  ok(!(await t.$('[data-dv]')), 'Cajero no ve el botón Devolver (sin permiso)');
  await t.click('#lockBtn'); await t.click('.ugrid button:has-text("Efrén")'); await pin(t, '1111');
  await t.evaluate(() => { location.hash = 'ventas'; pvKey = ''; renderPV(); }); await t.waitForTimeout(400);
  await t.click('[data-dv]'); await t.fill('[data-dq="0"]', '1'); await t.dispatchEvent('[data-dq="0"]', 'input'); await t.fill('#dvMo', 'No era la medida'); await t.click('#dF .pri'); await t.waitForTimeout(400); await t.click('#dF .pri');
  ok(await t.evaluate(() => qty('TOL', 'BAL-FT150') === 9 && S.dev.length === 1), 'Devolución regresa la pieza (10 − 2 + 1 = 9)');
  // cerrar turno: esperado = 500 + 240 + anticipo efectivo − 120 devolución
  const R = await t.evaluate(async () => { const tu = turnoAct(); const R = await turnoDatos(tu); return { esp: R.esperado, ant: R.ef.apartados, dev: R.ef.devoluciones }; });
  ok(R.esp === 500 + 240 + R.ant - 120 && R.ant > 0, 'Corte de turno: esperado ' + R.esp + ' (anticipo ' + R.ant + ', devolución ' + R.dev + ')');
  await t.evaluate(() => { location.hash = 'vender'; }); await t.click('#turnoBtn'); await t.waitForTimeout(400); await shot(t, '08-turno');
  await t.click('#dF .danger'); await t.fill('#ctC', String(R.esp)); await t.click('#dF .pri'); await t.waitForTimeout(500);
  ok(await t.evaluate(() => S.tur[0].estado === 'cerrado' && S.tur[0].arqueo.dif === 0), 'Turno cerrado y cuadrado');
  await t.click('#dF .pri').catch(() => {});
  // exportar para facturar
  await t.evaluate(() => { location.hash = 'ventas'; pvTab = 'fac'; renderPV(); }); await t.waitForTimeout(400); await shot(t, '09-facturacion');
  await t.click('#facGlob'); await t.waitForTimeout(300);
  const csv = fs.readFileSync(lastPkg('factura-global'), 'utf8');
  ok(csv.includes('XAXX010101000') && csv.includes('25174800') && csv.includes('Balata'), 'CSV de factura global con RFC genérico y clave SAT');
  // paquete a la matriz
  await t.evaluate(() => { location.hash = 'sincronizar'; }); await t.waitForTimeout(150); await t.click('[data-sx="sucursal"]'); await t.waitForTimeout(400);

  // ---------- MATRIZ importa TOL ----------
  await M.setNext(lastPkg('sucursal_TOL')); await m.click('[data-si]'); await m.waitForTimeout(700); await shot(m, '10-matriz-importa'); await m.click('#dF .pri');
  ok(await m.evaluate(() => S.ven.filter(v => v.suc === 'TOL').length === 1 && qty('TOL', 'BAL-FT150') === 9 && S.tur.some(x => x.suc === 'TOL')), 'Matriz ve ventas, inventario y turnos de TOL');
  await m.evaluate(() => { location.hash = 'sincronizar'; }); await m.waitForTimeout(200); await shot(m, '11-estado-red');
  await m.evaluate(() => { location.hash = 'cierres'; }); await m.selectOption('#cSuc', 'TODAS'); await m.click('#cCalc'); await m.waitForTimeout(500);
  ok((await m.textContent('#cOut')).includes('Flacos Toluca'), 'Cierre consolidado de la red en la Matriz');
  await shot(m, '12-cierre-red');
  await m.selectOption('#sxD', 'MET').catch(() => {}); await m.evaluate(() => { location.hash = 'sincronizar'; }); await m.waitForTimeout(150);
  await m.selectOption('#sxD', 'MET'); await m.click('[data-sx="matriz"]'); await m.waitForTimeout(300);

  // ---------- SUCURSAL MET ----------
  const E = await launch('met'); const e = E.page;
  await e.waitForSelector('#setup:not([hidden])'); await e.click('[data-st="sucursal"]'); await e.fill('#stC', 'MET'); await e.fill('#stN', 'Flacos Metepec'); await e.click('#stF .go');
  await e.waitForSelector('#lkBody [data-si]'); await E.setNext(lastPkg('a-MET')); await e.click('#lkBody [data-si]'); await e.waitForTimeout(600); await e.click('#dF .pri').catch(() => {});
  ok(await e.evaluate(() => S.usr.length === 2 && !S.ven.length && qty('TOL', 'BAL-FT150') === 9), 'MET ve existencias de TOL pero no sus ventas');
  ok(await e.$$eval('[data-lu]', l => l.length) === 1, 'Ana (solo TOL) no aparece en MET');
  await e.click('.ugrid button:has-text("Efrén")'); await pin(e, '1111');
  await e.evaluate(() => { location.hash = 'buscar'; }); await e.fill('#q2', 'balata'); await e.waitForTimeout(200); await shot(e, '13-met-busca');
  // MET pide traspaso a TOL
  await e.evaluate(() => nuevoTr({ origen: 'TOL', destino: 'MET', items: [{ sku: 'BAL-FT150', nombre: 'Balata delantera FT150', qty: 2 }] })); await e.click('#dF .pri'); await e.waitForTimeout(300);
  await e.evaluate(() => { location.hash = 'traspasos'; }); await e.waitForTimeout(150); await e.click('[data-trx]'); await e.waitForTimeout(300);
  // TOL importa la solicitud, envía y genera archivo
  await t.evaluate(() => { location.hash = 'sincronizar'; }); await T.setNext(lastPkg('traspaso_MET')); await t.click('[data-si]'); await t.waitForTimeout(500); await t.click('#dF .pri');
  await t.evaluate(() => { location.hash = 'traspasos'; trFilter = 'enviar'; renderTr(); }); await t.waitForTimeout(200);
  await t.click('[data-env]'); await t.waitForTimeout(400); await t.click('#dF .pri'); await t.waitForTimeout(300);
  ok(await t.evaluate(() => qty('TOL', 'BAL-FT150') === 7), 'TOL envía 2 piezas (9 → 7)');
  // MET recibe con el archivo
  await e.evaluate(() => { location.hash = 'sincronizar'; }); await E.setNext(lastPkg('traspaso_TOL')); await e.click('[data-si]'); await e.waitForTimeout(500); await e.click('#dF .pri');
  await e.evaluate(() => { location.hash = 'traspasos'; trFilter = 'recibir'; renderTr(); }); await e.waitForTimeout(200);
  await e.click('[data-rec]'); await e.click('#dF .pri'); await e.waitForTimeout(400);
  ok(await e.evaluate(() => qty('MET', 'BAL-FT150') === 2 && S.tr[0].estado === 'recibido'), 'MET recibe 2 piezas por archivo de traspaso');
  await shot(e, '14-met-recibido');
  // respaldo
  await e.evaluate(async () => { await window.enkil.backupNow(); }); ok(lastPkg('respaldo'), 'Respaldo manual generado');
  ok(fs.readdirSync(path.join(ROOT, 'met', 'respaldos')).length >= 1, 'Respaldo automático diario creado');
  for (const x of [M, T, E]) await x.app.close();
  log('FIN');
})().catch(err => { console.error(err); process.exit(1); });
