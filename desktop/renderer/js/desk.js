/* ---------- escritorio: instalación, sincronización, ajustes locales, precios por sucursal ---------- */
function drawSetup(){
  const el=$('#setup');if(!DESK||INST){el.hidden=true;return}
  el.hidden=false;
  const tipo=drawSetup.t;
  $('#stBody').innerHTML=!tipo?
    '<h2>¿Qué es esta computadora?</h2><p class="hint">Se configura una sola vez. Cada computadora guarda sus datos en su propia base.</p><div class="stc"><button type="button" data-st="matriz"><i class="ti ti-building-skyscraper"></i><b>Matriz Dimor</b><span>Ve toda la red, administra catálogo, precios por sucursal, usuarios y surte desde su CEDIS.</span></button><button type="button" data-st="sucursal"><i class="ti ti-building-store"></i><b>Sucursal</b><span>Vende y opera una tienda. Recibe catálogo y usuarios de la Matriz y le envía su operación.</span></button></div>':
    '<h2>'+(tipo==='matriz'?'Matriz Dimor':'Sucursal')+'</h2><form class="lkf" id="stF"><label>Código corto (2 a 12 letras o números)<input id="stC" maxlength="12" required placeholder="'+(tipo==='matriz'?'CEDIS':'TOL')+'" autocomplete="off"></label><label>Nombre<input id="stN" required placeholder="'+(tipo==='matriz'?'Matriz Dimor · CEDIS':'Flacos Toluca Centro')+'"></label>'+
    (tipo==='sucursal'?'<p class="hint">Usa exactamente el código con el que la Matriz dio de alta esta sucursal.</p>':'<p class="hint">Es el código del almacén de la Matriz, desde donde surte a las sucursales.</p>')+'<p class="err" id="stE"></p><button class="pri go">Configurar esta computadora</button><button type="button" class="lnk" data-st="">Regresar</button></form>';
  const f=$('#stF');if(f){$('#stC').oninput=e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g,'');
    f.onsubmit=async e=>{e.preventDefault();const c=$('#stC').value,n=$('#stN').value.trim();if(c.length<2||!n){$('#stE').textContent='Captura código y nombre';return}
      try{INST=await window.enkil.setInst({modo:tipo,suc:c,nombre:n});await setDoc('sucursales/'+c,{nombre:n,dir:'',cedis:tipo==='matriz'});cur=c;ls.set('suc',c);
        el.hidden=true;document.body.classList.toggle('suc-mode',isSuc());navSig='';drawLock();route()}catch(err){$('#stE').textContent=String(err.message||err).replace(/^Error invoking remote method '[^']+': (Error: )?/,'')}}}
}
/* sincronización */
const SYNCL={sucursal:'Operación de sucursal',matriz:'Catálogo y red de la Matriz',traspaso:'Traspaso'};
async function exportarPaquete(spec){
  if(spec.tipo!=='traspaso'&&!needE('sincronizar'))return;
  try{const r=await window.enkil.exportPkg(spec);if(!r)return;
    await setDoc('sync/'+folio('S'),{dir:'envio',tipo:r.tipo,origen:r.origen,destino:r.destino,filas:r.filas,archivo:r.archivo,bytes:r.bytes,por:who(),ts:Date.now()});
    toast('Paquete guardado: '+r.archivo)}catch(e){toast(errMsg(e))}
}
async function importarPaquete(){
  try{const r=await window.enkil.importPkg();if(!r)return;
    await setDoc('sync/'+folio('S'),{dir:'recepcion',tipo:r.pkg.tipo,origen:r.pkg.origen,destino:r.pkg.destino,generado:r.pkg.generado,filas:r.pkg.filas,aplicadas:r.aplicadas,omitidas:r.omitidas,porCol:r.porCol,archivo:r.archivo,por:who(),ts:Date.now()});
    await window.enkilRefreshAll();
    dlg('Paquete importado','<p><b>'+esc(SYNCL[r.pkg.tipo]||r.pkg.tipo)+'</b> de '+esc(sucName(r.pkg.origen))+' · generado '+fh(r.pkg.generado)+'</p><p>'+r.aplicadas+' registros actualizados · '+r.omitidas+' sin cambios u omitidos</p>'+
      (Object.keys(r.porCol).length?'<div class="bars">'+Object.entries(r.porCol).map(([k,v])=>'<div class="bar"><span>'+esc(k)+'</span><span class="t"><i style="width:'+Math.min(100,v/r.aplicadas*100)+'%"></i></span><span class="num">'+v+'</span></div>').join('')+'</div>':''),[['Listo','pri']]);
    if(!USER)drawLock();
  }catch(e){toast(errMsg(e))}
}
const errMsg=e=>String(e?.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,'');
function renderSync(){
  const dz=canE('sincronizar')?'':' disabled';
  const log=[...S.syn].sort((a,b)=>b.ts-a.ts);
  const last=(dir,f)=>log.find(x=>x.dir===dir&&f(x));
  let h='';
  if(isSuc()){
    const e=last('envio',x=>x.tipo==='sucursal'),r=last('recepcion',x=>x.tipo==='matriz');
    h='<div class="cols"><div class="card"><h3><i class="ti ti-upload" aria-hidden="true"></i> Enviar a la Matriz</h3><p class="hint">Genera un archivo con las ventas, turnos, inventario, devoluciones, apartados, cotizaciones, clientes y traspasos de esta sucursal. Mándalo a la Matriz por USB, correo o WhatsApp.</p><p>Último envío: <b>'+(e?fh(e.ts):'nunca')+'</b></p><button class="pri" data-sx="sucursal"'+dz+'>Generar paquete para la Matriz</button></div>'+
      '<div class="card"><h3><i class="ti ti-download" aria-hidden="true"></i> Recibir</h3><p class="hint">Importa el paquete de la Matriz (catálogo, precios, usuarios, configuración y existencias de la red) o el archivo de un traspaso que llegó con la mercancía.</p><p>Último de la Matriz: <b>'+(r?fh(r.generado)+' (importado '+fh(r.ts)+')':'nunca')+'</b></p><button class="pri" data-si'+dz+'>Importar paquete</button></div></div>';
  }else{
    const sucs=S.suc.filter(s=>s.id!==INST.suc);
    h='<div class="cols"><div class="card"><h3><i class="ti ti-download" aria-hidden="true"></i> Recibir de sucursales</h3><p class="hint">Importa el paquete que te envía cada sucursal. Puedes importar los de varias, en cualquier orden.</p><button class="pri" data-si'+dz+'>Importar paquete</button></div>'+
      '<div class="card"><h3><i class="ti ti-upload" aria-hidden="true"></i> Enviar a una sucursal</h3><p class="hint">Lleva el catálogo, sus precios, los usuarios, la configuración, las existencias de toda la red y sus traspasos.</p><div class="row"><select id="sxD" style="flex:1">'+sucs.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.nombre)+'</option>').join('')+'</select><button class="pri" data-sx="matriz"'+(sucs.length&&!dz?'':' disabled')+'>Generar paquete</button></div>'+(sucs.length?'':'<p class="hint">Da de alta las sucursales en Configuración.</p>')+'</div></div>'+
      '<div class="card" style="margin-top:18px"><h3 style="margin-bottom:8px">Estado de la red</h3><table class="stack"><thead><tr><th>Sucursal</th><th>Último paquete recibido</th><th>Generado</th><th>Último enviado</th><th class="num">Ventas registradas</th></tr></thead><tbody>'+
      sucs.map(s=>{const r=last('recepcion',x=>x.origen===s.id),e=last('envio',x=>x.destino===s.id),old=r&&Date.now()-r.generado>2*864e5;
        return '<tr><td><b>'+esc(s.nombre)+'</b> <span class="hint">'+esc(s.id)+'</span></td><td>'+(r?fh(r.ts):'<span class="badge b">Nunca</span>')+'</td><td>'+(r?'<span class="badge '+(old?'w':'o')+'">'+fh(r.generado)+'</span>':'')+'</td><td>'+(e?fh(e.ts):'—')+'</td><td class="num">'+S.ven.filter(v=>v.suc===s.id).length+'</td></tr>'}).join('')+'</tbody></table><p class="hint">Un paquete con más de 2 días se marca en amarillo: pide a la sucursal que envíe uno nuevo.</p></div>';
  }
  h+='<div class="card" style="margin-top:18px"><h3 style="margin-bottom:8px">Historial de paquetes</h3><table class="stack"><thead><tr><th>Fecha</th><th>Movimiento</th><th>Paquete</th><th class="num">Registros</th><th>Archivo</th></tr></thead><tbody>'+
    (log.slice(0,60).map(x=>'<tr><td>'+fh(x.ts)+'<div class="hint">'+esc(x.por)+'</div></td><td><span class="badge '+(x.dir==='envio'?'':'o')+'">'+(x.dir==='envio'?'Enviado':'Recibido')+'</span></td><td>'+esc(SYNCL[x.tipo]||x.tipo)+'<div class="hint">'+esc(sucName(x.origen))+(x.destino?' → '+esc(sucName(x.destino)):'')+'</div></td><td class="num">'+(x.dir==='envio'?x.filas:(x.aplicadas+' de '+x.filas))+'</td><td class="hint">'+esc(x.archivo||'')+'</td></tr>').join('')||'<tr><td colspan="5" class="hint">Sin paquetes todavía.</td></tr>')+'</tbody></table></div>';
  $('#syncBody').innerHTML=h;
}
/* ajustes locales de esta computadora */
async function renderLocal(){
  if(!DESK)return;
  const box=$('#localCfg');if(box.dataset.on)return;box.dataset.on=1;
  LOCAL=await window.enkil.localGet();const info=window.enkil.info();
  let prs=[];try{prs=await window.enkil.printers()}catch{}
  box.innerHTML='<h3>Esta computadora</h3><p class="hint">'+(INST?esc(INST.modo==='matriz'?'Matriz':'Sucursal')+' · '+esc(INST.nombre)+' ('+esc(INST.suc)+')':'')+' · versión '+esc(info.version)+'</p>'+
    '<div class="frm" style="margin-top:10px"><label>Impresora de tickets<select id="lcP"><option value="">Preguntar al imprimir</option>'+prs.map(p=>'<option'+(p.name===LOCAL.impresora?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label><label>Ancho del papel<select id="lcA"><option value="80"'+(+LOCAL.ancho!==58?' selected':'')+'>80 mm</option><option value="58"'+(+LOCAL.ancho===58?' selected':'')+'>58 mm</option></select></label>'+
    '<label class="chk w"><input type="checkbox" id="lcAuto"'+(LOCAL.autoPrint?' checked':'')+'> Imprimir el ticket automáticamente al cobrar</label>'+
    '<label class="w">Llave de la API de Anthropic para el asistente IA'+(LOCAL.aiConfigured?' (configurada)':'')+'<input id="lcK" type="password" autocomplete="off" placeholder="'+(LOCAL.aiConfigured?'Deja vacío para conservarla':'sk-ant-…')+'"></label><label>Modelo<input id="lcM" value="'+esc(LOCAL.aiModel||'claude-sonnet-5-5')+'"></label><label class="chk"><input type="checkbox" id="lcKdel"> Quitar la llave</label>'+
    '<div class="row w"><button class="pri" id="lcSave">Guardar</button><button id="lcTest">Imprimir prueba</button></div></div>'+
    '<h3 style="margin-top:18px">Respaldos</h3><p class="hint">Se guarda un respaldo automático cada día (los últimos 30) en la carpeta de datos: '+esc(info.datos)+'</p><div class="row"><button id="lcB"><i class="ti ti-database-export" aria-hidden="true"></i> Respaldar ahora</button><button id="lcR" class="danger"><i class="ti ti-database-import" aria-hidden="true"></i> Restaurar respaldo</button><button class="ghost" id="lcO">Abrir carpeta de datos</button></div>';
  if(!canE('configuracion'))box.querySelectorAll('#lcSave,#lcB,#lcR').forEach(b=>b.hidden=true);
  $('#lcSave').onclick=async()=>{await window.enkil.localSet({impresora:$('#lcP').value,ancho:+$('#lcA').value,autoPrint:$('#lcAuto').checked,aiModel:$('#lcM').value.trim()||'claude-sonnet-5-5'});
    if($('#lcKdel').checked)await window.enkil.aiSetKey('');else if($('#lcK').value.trim())await window.enkil.aiSetKey($('#lcK').value.trim());
    LOCAL=await window.enkil.localGet();sample=null;box.dataset.on='';toast('Ajustes de esta computadora guardados');renderLocal()};
  $('#lcTest').onclick=()=>printText(cfg.negocio+'\nPrueba de impresión\n'+new Date().toLocaleString('es-MX')+'\n'+'-'.repeat(32)+'\n1 x Pieza de prueba   $100.00\nTOTAL                $100.00');
  $('#lcB').onclick=async()=>{try{const r=await window.enkil.backupNow();if(r)toast('Respaldo guardado: '+r)}catch(e){toast(errMsg(e))}};
  $('#lcR').onclick=()=>dlg('Restaurar respaldo','<p>Se reemplazarán todos los datos de esta computadora por los del respaldo y la aplicación se reiniciará. Antes se guarda una copia de los datos actuales en la carpeta de respaldos.</p>',[['Cancelar','ghost'],['Elegir respaldo','danger',async()=>{try{await window.enkil.restore()}catch(e){toast(errMsg(e));return false}}]]);
  $('#lcO').onclick=()=>window.enkil.openData();
}
/* precios por sucursal en el formulario de producto */
function drawPrecios(id){
  const box=$('#pPrecios');if(!box)return;
  const sucs=S.suc.filter(s=>!s.cedis);
  box.innerHTML=sucs.length?'<legend class="hint">Precio por sucursal (vacío = precio base)</legend><div class="frm">'+sucs.map(s=>{const x=id&&prmap.get(s.id+'__'+id);return '<label>'+esc(s.nombre)+'<input type="number" min="0" step="0.01" data-psuc="'+esc(s.id)+'" value="'+esc(x?x.precio:'')+'"></label>'}).join('')+'</div>':'';
}
async function savePrecios(id){
  for(const el of document.querySelectorAll('[data-psuc]')){
    const s=el.dataset.psuc,k=s+'__'+id,v=el.value.trim(),cur0=prmap.get(k);
    if(v==='')cur0&&await delDoc('precios/'+k);
    else if(!cur0||+cur0.precio!==num(v))await setDoc('precios/'+k,{suc:s,sku:id,precio:num(v)});
  }
}
