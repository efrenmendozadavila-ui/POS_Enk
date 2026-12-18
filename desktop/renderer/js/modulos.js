/* ---------- buscar entre sucursales ---------- */
function renderMx(){
  const q=$('#q2').value,solo=$('#soloOtras').checked,t=$('#mx');
  let list=q.trim()?find(q,80):[];
  if(solo)list=list.filter(p=>qty(cur,p.id)<=0&&others(p.id).length);
  const sucs=[...S.suc].sort((a,b)=>(b.id===cur)-(a.id===cur));
  if(!q.trim()){t.innerHTML='<tbody><tr><td class="hint">Escribe un SKU o descripción para ver la existencia en las '+S.suc.length+' sucursales.</td></tr></tbody>';return}
  if(!list.length){t.innerHTML='<tbody><tr><td>Sin resultados.</td></tr></tbody>';return}
  t.innerHTML='<thead><tr><th>Producto</th><th class="num">Precio</th>'+sucs.map(s=>'<th class="num">'+esc(s.nombre)+'</th>').join('')+'<th class="num">Total</th><th></th></tr></thead><tbody>'+
  list.map(p=>{let tot=0;const cells=sucs.map(s=>{const n=qty(s.id,p.id),tr=transit(s.id,p.id);tot+=n;return '<td class="num'+(s.id===cur?' here':'')+(n?'':' zero')+'">'+n+(tr?'<span class="tr">+'+tr+' en tránsito</span>':'')+'</td>'}).join('');
    return '<tr><td><b>'+esc(p.nombre)+'</b><div class="hint">'+esc(p.sku)+(p.marca?' · '+esc(p.marca):'')+'</div></td><td class="num">'+money(precioDe(cur,p.id))+'</td>'+cells+'<td class="num"><b>'+tot+'</b></td><td>'+(others(p.id).length&&canE('traspasos')?'<button data-pedir="'+esc(p.id)+'">Pedir</button>':'')+'</td></tr>'}).join('')+'</tbody>';
}

/* ---------- traspasos ---------- */
const EST={solicitado:['Solicitado','w'],en_transito:['En tránsito',''],recibido:['Recibido','o'],cancelado:['Cancelado','g'],rechazado:['Rechazado','b']};
function trList(){
  const all=[...S.tr].sort((a,b)=>b.ts-a.ts);
  return {enviar:all.filter(t=>t.origen===cur&&t.estado==='solicitado'),recibir:all.filter(t=>t.destino===cur&&t.estado==='en_transito'),
    pedidos:all.filter(t=>t.destino===cur&&t.estado==='solicitado'||t.origen===cur&&t.estado==='en_transito'),todos:all.filter(t=>t.origen===cur||t.destino===cur)};
}
function renderTr(){
  const L=trList(),n=L.enviar.length+L.recibir.length,b=$('#nTr');if(b){b.hidden=!n;b.textContent=n}
  document.querySelectorAll('#trF button').forEach(x=>{x.setAttribute('aria-pressed',x.dataset.f===trFilter);const c=L[x.dataset.f].length;x.textContent=x.textContent.replace(/ \(\d+\)$/,'')+(x.dataset.f!=='todos'&&c?' ('+c+')':'')});
  $('#trHelp').textContent={enviar:'Otras sucursales te pidieron estas piezas. Al enviar se descuentan de tu inventario.',recibir:'Mercancía que viene en camino a tu sucursal. Al recibir se suma a tu inventario.',pedidos:'Lo que pediste y aún no te envían, y lo que enviaste y aún no confirman.',todos:'Todos los traspasos donde participa tu sucursal.'}[trFilter];
  const list=L[trFilter];
  $('#trs').innerHTML=list.length?list.map(t=>{
    const [en,cl]=EST[t.estado]||[t.estado,'g'],acts=[];
    const eT=canE('traspasos');
    if(eT&&t.estado==='solicitado'&&t.origen===cur&&canA('enviarTraspaso'))acts.push('<button class="pri" data-env="'+esc(t.id)+'">Enviar</button>','<button class="danger" data-rech="'+esc(t.id)+'">Rechazar</button>');
    if(eT&&t.estado==='solicitado'&&t.destino===cur)acts.push('<button class="danger" data-canc="'+esc(t.id)+'">Cancelar solicitud</button>');
    if(eT&&t.estado==='en_transito'&&t.destino===cur)acts.push('<button class="pri" data-rec="'+esc(t.id)+'">Recibir</button>');
    if(eT&&t.estado==='en_transito'&&t.origen===cur&&canA('enviarTraspaso'))acts.push('<button class="danger" data-canc="'+esc(t.id)+'">Cancelar y regresar</button>');
    if(eT&&DESK&&(t.estado==='solicitado'||t.estado==='en_transito'))acts.push('<button class="ghost" data-trx="'+esc(t.id)+'"><i class="ti ti-file-export" aria-hidden="true"></i> Archivo del traspaso</button>');
    return '<div class="card trc"><div class="hd"><span class="route">'+esc(sucName(t.origen))+' → '+esc(sucName(t.destino))+'</span><span class="badge '+cl+'">'+en+'</span><span class="hint">'+esc(t.folio)+'</span></div>'+
    '<ul>'+(t.items||[]).map(i=>'<li>'+i.qty+' × '+esc(i.nombre)+' <span class="hint">'+esc(i.sku)+(t.estado==='solicitado'&&t.origen===cur?' · tienes '+qty(cur,i.sku):'')+'</span>'+(i.rec!=null&&i.rec!==i.qty?' <span class="badge b">Recibido '+i.rec+'</span>':'')+'</li>').join('')+'</ul>'+
    (t.nota?'<div class="hint">Nota: '+esc(t.nota)+'</div>':'')+
    '<div class="tl">'+(t.hist||[]).map(h=>'<span>'+esc(h.e)+' · '+fh(h.ts)+' · '+esc(h.por)+'</span>').join('')+'</div>'+
    (acts.length?'<div class="row">'+acts.join('')+'</div>':'')+'</div>'}).join(''):'<div class="card hint">Nada por aquí.</div>';
}
async function saveTr(t,e){t.hist=[...(t.hist||[]),{e,ts:Date.now(),por:who()+' ('+sucName(cur)+')'}];const c=clean(t);delete c.id;await setDoc('traspasos/'+t.folio,c)}
const getTr=id=>{const t=S.tr.find(x=>x.id===id);return t?clean(t):null};
async function enviar(id){
  if(!needE('traspasos'))return;
  if(!needOp())return;
  const t=getTr(id);if(!t)return;
  const falta=t.items.filter(i=>qty(t.origen,i.sku)<i.qty);
  if(falta.length){toast('Sin existencia suficiente: '+falta.map(i=>i.sku).join(', '));return}
  for(const i of t.items)await adj(t.origen,i.sku,-i.qty,null,{tipo:'Traspaso salida',ref:t.folio});
  t.estado='en_transito';await saveTr(t,'Enviado');toast('Traspaso '+t.folio+' enviado');
  if(DESK)dlg('Traspaso enviado','<p>Guarda el archivo del traspaso y mándalo con la mercancía a <b>'+esc(sucName(t.destino))+'</b> (USB, correo o WhatsApp). Ellos lo importan en Sincronizar y luego confirman la recepción. También le llega a la Matriz en tu siguiente paquete.</p>',[['Después','ghost'],['Guardar archivo','pri',()=>exportarPaquete({tipo:'traspaso',ids:[t.folio]})]]);
}
function recibir(id){
  if(!needE('traspasos'))return;
  const t=getTr(id);if(!t)return;
  dlg('Recibir '+t.folio,'<p class="hint">Confirma lo que llegó físicamente. Si falta algo, captura la cantidad real.</p><div class="lines">'+t.items.map((i,k)=>'<div class="ln"><div>'+esc(i.nombre)+'<small>'+esc(i.sku)+' · enviado '+i.qty+'</small></div><input type="number" min="0" max="'+i.qty+'" value="'+i.qty+'" id="rq'+k+'" aria-label="Recibido"><span></span></div>').join('')+'</div>',
  [['Cancelar','ghost'],['Confirmar recepción','pri',async()=>{
    for(const[k,i]of t.items.entries()){const r=Math.max(0,Math.min(i.qty,+$('#rq'+k).value||0));i.rec=r;if(r)await adj(t.destino,i.sku,r,null,{tipo:'Traspaso entrada',ref:t.folio})}
    const dif=t.items.some(i=>i.rec!==i.qty);t.estado='recibido';await saveTr(t,dif?'Recibido con diferencias':'Recibido');toast('Mercancía sumada al inventario')}]]);
}
function cancelar(id,rech){
  if(!needE('traspasos'))return;
  const t=getTr(id);if(!t)return;
  dlg(rech?'Rechazar solicitud':'Cancelar traspaso','<label>Motivo<input id="mot" placeholder="Opcional"></label>'+(t.estado==='en_transito'?'<p class="hint">Las piezas regresan al inventario de '+esc(sucName(t.origen))+'.</p>':''),[['Volver','ghost'],[rech?'Rechazar':'Cancelar traspaso','danger',async()=>{
    if(t.estado==='en_transito')for(const i of t.items)await adj(t.origen,i.sku,i.qty,null,{tipo:'Traspaso devuelto',ref:t.folio});
    const m=$('#mot').value.trim();if(m)t.nota=(t.nota?t.nota+' · ':'')+m;
    t.estado=rech?'rechazado':'cancelado';await saveTr(t,rech?'Rechazado':'Cancelado');toast('Listo')}]]);
}
let draft=null;
function nuevoTr(pre={}){
  if(!needE('traspasos'))return;
  if(S.suc.length<2){toast('Necesitas al menos dos sucursales');return}
  draft={origen:pre.origen||S.suc.find(s=>s.id!==cur)?.id,destino:pre.destino||cur,items:pre.items||[]};
  const opts=sel=>S.suc.map(s=>'<option value="'+esc(s.id)+'"'+(s.id===sel?' selected':'')+'>'+esc(s.nombre)+'</option>').join('');
  dlg('Nuevo traspaso','<div class="two"><label>Sale de<select id="tO">'+opts(draft.origen)+'</select></label><label>Llega a<select id="tD">'+opts(draft.destino)+'</select></label></div>'+
    '<label>Agregar pieza<input id="tQ" type="search" placeholder="SKU o descripción" autocomplete="off"></label><ul class="pick" id="tP"></ul><div class="lines" id="tL"></div><label>Nota<input id="tN" placeholder="Ej. cliente espera mañana"></label><p class="hint" id="tMsg"></p>',
    [['Cancelar','ghost'],['Guardar','pri',guardarTr]]);
  const dr=()=>{draft.origen=$('#tO').value;draft.destino=$('#tD').value;drawLines()};
  $('#tO').onchange=dr;$('#tD').onchange=dr;
  $('#tQ').oninput=()=>{$('#tP').innerHTML=find($('#tQ').value,8).map(p=>'<li><button type="button" data-tp="'+esc(p.id)+'"><span>'+esc(p.nombre)+' <span class="hint">'+esc(p.sku)+'</span></span><span class="hint">'+esc(sucName(draft.origen))+': '+qty(draft.origen,p.id)+'</span></button></li>').join('')};
  $('#tP').onclick=e=>{const b=e.target.closest('[data-tp]');if(!b)return;const p=pmap.get(b.dataset.tp);if(!draft.items.find(i=>i.sku===p.id))draft.items.push({sku:p.id,nombre:p.nombre,qty:1});$('#tQ').value='';$('#tP').innerHTML='';drawLines()};
  drawLines();
}
function drawLines(){
  const el=$('#tL');if(!el)return;
  el.innerHTML=draft.items.map((i,k)=>{const h=qty(draft.origen,i.sku);return '<div class="ln"><div>'+esc(i.nombre)+'<small>'+esc(i.sku)+' · disponible en '+esc(sucName(draft.origen))+': '+h+(i.qty>h?' <b style="color:var(--bad)">insuficiente</b>':'')+'</small></div><input type="number" min="1" value="'+i.qty+'" data-tl="'+k+'" aria-label="Cantidad"><button class="ghost" type="button" data-tx="'+k+'" aria-label="Quitar">✕</button></div>'}).join('')||'<p class="hint">Agrega al menos una pieza.</p>';
  const send=draft.origen===cur,f=$('#dF .pri');
  if(f)f.textContent=send?'Enviar ahora':'Solicitar traspaso';
  $('#tMsg').textContent=draft.origen===draft.destino?'Origen y destino deben ser distintos.':send?'Sale de tu sucursal: se descuenta al guardar y queda en tránsito.':'Se envía como solicitud a '+sucName(draft.origen)+'; ellos confirman el envío.';
  el.oninput=e=>{const k=e.target.dataset.tl;if(k!=null)draft.items[k].qty=Math.max(1,+e.target.value||1)};
  el.onchange=()=>drawLines();
  el.onclick=e=>{const k=e.target.closest('[data-tx]')?.dataset.tx;if(k!=null){draft.items.splice(k,1);drawLines()}};
}
async function guardarTr(){
  const nota=$('#tN').value.trim();
  if(draft.origen===draft.destino||!draft.items.length){toast('Revisa origen, destino y piezas');return false}
  const send=draft.origen===cur;
  if(send&&!canA('enviarTraspaso')){toast('Tu perfil no puede enviar traspasos; pide la mercancía desde la sucursal destino');return false}
  if(send&&draft.items.some(i=>i.qty>qty(cur,i.sku))){toast('No tienes existencia suficiente para enviar');return false}
  const f=folio('TR'),t={folio:f,origen:draft.origen,destino:draft.destino,items:draft.items,nota,estado:'solicitado',ts:Date.now(),hist:[]};
  if(send){for(const i of t.items)await adj(cur,i.sku,-i.qty,null,{tipo:'Traspaso salida',ref:f});t.estado='en_transito';t.hist.push({e:'Solicitado',ts:Date.now(),por:who()+' ('+sucName(cur)+')'});await saveTr(t,'Enviado')}
  else await saveTr(t,'Solicitado');
  toast((send?'Enviado ':'Solicitado ')+f);trFilter='pedidos';renderTr();
}
function pedir(k,n){
  if(!needE('traspasos'))return;
  const o=others(k);if(!o.length){toast('Ninguna otra sucursal tiene existencia');return}
  const p=pmap.get(k);nuevoTr({origen:o[0].s.id,destino:cur,items:[{sku:k,nombre:p.nombre,qty:Math.max(1,Math.min(n||1,o[0].q))}]});
}

/* ---------- inventario ---------- */
function renderInv(){
  $('#invSuc').textContent=cur?sucName(cur):'—';
  document.querySelectorAll('#invF button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.f===invFilter));
  ['exist','ent','mov','val'].forEach(k=>$('#inv-'+k).hidden=k!==invFilter);
  const all=S.prod.map(p=>({p,q:qty(cur,p.id),m:minOf(cur,p.id),tr:transit(cur,p.id)}));
  const low=all.filter(r=>r.m>0&&r.q<r.m);
  const b=$('#nLow');if(b){b.hidden=!low.length;b.textContent=low.length}
  $('#nuevaEnt').hidden=!canA('registrarEntrada')||!canE('inventario');const vb=document.querySelector('#invF [data-f=val]');vb.hidden=!canA('verCostos');if(invFilter==='val'&&vb.hidden)invFilter='exist';
  if(view!=='inventario')return;
  if(invFilter==='exist'){
    const q=norm($('#q3').value),bajo=$('#bajo').checked;let rows=all;
    if(q)rows=rows.filter(r=>norm([r.p.sku,r.p.nombre,r.p.marca].join(' ')).includes(q));
    if(bajo)rows=rows.filter(r=>r.m>0&&r.q<r.m);
    rows.sort((a,b)=>(b.m>0&&b.q<b.m)-(a.m>0&&a.q<a.m)||String(a.p.nombre).localeCompare(b.p.nombre));
    $('#inv').innerHTML='<thead><tr><th>Producto</th><th class="num">Existencia</th><th class="num">Mínimo</th><th class="num">En tránsito</th><th>Otras sucursales</th><th></th></tr></thead><tbody>'+
    rows.slice(0,300).map(r=>{const o=others(r.p.id),lo=r.m>0&&r.q<r.m;return '<tr><td><b>'+esc(r.p.nombre)+'</b><div class="hint">'+esc(r.p.sku)+(r.p.marca?' · '+esc(r.p.marca):'')+'</div></td><td class="num"><span class="badge '+(r.q<=0?'b':lo?'w':'o')+'">'+r.q+'</span></td><td class="num">'+r.m+'</td><td class="num">'+(r.tr||'')+'</td><td class="hint">'+(o.map(x=>esc(x.s.nombre)+' '+x.q).join(' · ')||'—')+'</td><td class="row" style="flex-wrap:nowrap">'+(canA('ajustarInventario')&&canE('inventario')?'<button class="ghost" data-aj="'+esc(r.p.id)+'">Ajustar</button>':'')+'<button class="ghost" data-kx="'+esc(r.p.id)+'">Kárdex</button></td></tr>'}).join('')+'</tbody>'+(rows.length>300?'<caption class="hint">Mostrando 300 de '+rows.length+'. Filtra para ver más.</caption>':'');
    const sug=low.map(r=>{const o=others(r.p.id).map(x=>({...x,sob:x.q-minOf(x.s.id,r.p.id)})).filter(x=>x.sob>0).sort((a,b)=>b.sob-a.sob)[0];return o?{r,o,n:Math.min(r.m-r.q-r.tr,o.sob)}:null}).filter(x=>x&&x.n>0);
    const s=$('#sug');s.hidden=!sug.length;
    s.innerHTML='<h3>Sugerencias de traspaso</h3><p class="hint">Piezas bajo mínimo que otra sucursal tiene de sobra (por encima de su propio mínimo).</p><ul>'+sug.slice(0,12).map(x=>'<li>'+esc(x.r.p.nombre)+' — pedir <b>'+x.n+'</b> a '+esc(x.o.s.nombre)+(canE('traspasos')?' <button data-sg="'+esc(x.r.p.id)+'" data-so="'+esc(x.o.s.id)+'" data-sn="'+x.n+'">Solicitar</button>':'')+'</li>').join('')+'</ul>';
  }
  if(invFilter==='ent'){
    const l=S.ent.filter(e=>e.suc===cur).sort((a,b)=>b.ts-a.ts);
    $('#ents').innerHTML='<thead><tr><th>Folio</th><th>Proveedor</th><th>Factura / nota</th><th class="num">Piezas</th><th class="num">Importe</th><th>Fecha</th></tr></thead><tbody>'+(l.map(e=>'<tr><td>'+esc(e.folio)+'</td><td>'+esc(e.proveedor)+'</td><td>'+esc(e.factura)+'</td><td class="num">'+e.items.reduce((a,i)=>a+i.qty,0)+'</td><td class="num">'+money(e.total)+'</td><td>'+fh(e.ts)+'<div class="hint">'+esc(e.por)+'</div></td></tr>').join('')||'<tr><td colspan="6" class="hint">Sin entradas registradas en esta sucursal.</td></tr>')+'</tbody>';
  }
  if(invFilter==='mov'){
    const q=$('#q5').value.toLowerCase();
    const l=S.mov.filter(m=>m.suc===cur&&(!q||[m.sku,m.nombre,m.ref].join(' ').toLowerCase().includes(q))).sort((a,b)=>b.ts-a.ts).slice(0,300);
    $('#movs').innerHTML='<thead><tr><th>Fecha</th><th>Movimiento</th><th>Producto</th><th class="num">Cantidad</th><th class="num">Queda</th><th>Referencia</th></tr></thead><tbody>'+(l.map(m=>'<tr><td>'+fh(m.ts)+'<div class="hint">'+esc(m.por)+'</div></td><td>'+esc(m.tipo)+(m.motivo?'<div class="hint">'+esc(m.motivo)+'</div>':'')+'</td><td>'+esc(m.nombre)+'<div class="hint">'+esc(m.sku)+'</div></td><td class="num"><span class="badge '+(m.qty>0?'o':'b')+'">'+(m.qty>0?'+':'')+m.qty+'</span></td><td class="num">'+(m.despues??'')+'</td><td>'+esc(m.ref||'')+'</td></tr>').join('')||'<tr><td colspan="6" class="hint">Sin movimientos.</td></tr>')+'</tbody>';
  }
  if(invFilter==='val'){
    const rows=S.suc.map(s=>{let pz=0,co=0,ve=0;S.prod.forEach(p=>{const n=Math.max(0,qty(s.id,p.id));pz+=n;co+=n*(+p.costo||0);ve+=n*precioDe(s.id,p.id)});return{s,pz,co,ve}});
    const mx=Math.max(1,...rows.map(r=>r.co));
    const cats={};S.prod.forEach(p=>{const n=Math.max(0,qty(cur,p.id));const k=p.cat||'Sin categoría';cats[k]=(cats[k]||0)+n*(+p.costo||0)});
    const cl=Object.entries(cats).sort((a,b)=>b[1]-a[1]),cm=Math.max(1,...cl.map(x=>x[1]));
    const T=rows.reduce((a,r)=>({pz:a.pz+r.pz,co:a.co+r.co,ve:a.ve+r.ve}),{pz:0,co:0,ve:0});
    $('#inv-val').innerHTML='<div class="kpis"><div><span>Inventario a costo (todas)</span><b>'+money(T.co)+'</b></div><div><span>A precio de venta</span><b>'+money(T.ve)+'</b></div><div><span>Utilidad potencial</span><b>'+money(T.ve-T.co)+'</b></div><div><span>Piezas</span><b>'+T.pz.toLocaleString('es-MX')+'</b></div></div>'+
    '<div class="cols"><div class="card"><h3 style="margin-bottom:10px">Valor a costo por sucursal</h3><div class="bars">'+rows.map(r=>'<div class="bar"><span>'+esc(r.s.nombre)+'</span><span class="t"><i style="width:'+(r.co/mx*100)+'%"></i></span><span class="num">'+money(r.co)+'</span></div>').join('')+'</div></div>'+
    '<div class="card"><h3 style="margin-bottom:10px">Por categoría · '+esc(sucName(cur))+'</h3><div class="bars">'+cl.map(([k,v])=>'<div class="bar"><span>'+esc(k)+'</span><span class="t"><i style="width:'+(v/cm*100)+'%"></i></span><span class="num">'+money(v)+'</span></div>').join('')+'</div></div></div>';
  }
}
function ajustar(k){
  if(!needE('inventario'))return;
  if(!needOp())return;
  if(!canA('ajustarInventario'))return;
  const p=pmap.get(k);
  dlg('Ajustar existencia','<p><b>'+esc(p.nombre)+'</b><br><span class="hint">'+esc(p.sku)+' · '+esc(sucName(cur))+'</span></p><div class="two"><label>Existencia física<input id="aQ" type="number" min="0" value="'+qty(cur,k)+'"></label><label>Mínimo<input id="aM" type="number" min="0" value="'+minOf(cur,k)+'"></label></div><label>Motivo<select id="aMot"><option>Conteo físico</option><option>Merma o daño</option><option>Garantía</option><option>Corrección de captura</option><option>Uso interno / taller</option></select></label>',
  [['Cancelar','ghost'],['Guardar','pri',async()=>{await adj(cur,k,0,{qty:Math.max(0,+$('#aQ').value||0),min:Math.max(0,+$('#aM').value||0)},{tipo:'Ajuste',motivo:$('#aMot').value,ref:''});toast('Inventario actualizado')}]]);
}
function kardex(k){
  const p=pmap.get(k);
  const ms=S.mov.filter(m=>m.sku===k&&m.suc===cur).map(m=>({ts:m.ts,t:m.tipo,q:m.qty,ref:m.ref}));
  const vs=S.ven.filter(v=>v.suc===cur&&v.estado!=='cancelada').flatMap(v=>v.items.filter(i=>i.sku===k).map(i=>({ts:v.ts,t:'Venta',q:-i.qty,ref:v.folio})));
  const l=[...ms,...vs].sort((a,b)=>b.ts-a.ts).slice(0,60);
  dlg('Kárdex · '+p.nombre,'<p class="hint">'+esc(p.sku)+' · '+esc(sucName(cur))+' · existencia actual <b>'+qty(cur,k)+'</b></p><table><tbody>'+(l.map(x=>'<tr><td>'+fh(x.ts)+'</td><td>'+esc(x.t)+'<div class="hint">'+esc(x.ref)+'</div></td><td class="num"><b>'+(x.q>0?'+':'')+x.q+'</b></td></tr>').join('')||'<tr><td class="hint">Sin movimientos recientes.</td></tr>')+'</tbody></table>',[['Cerrar','pri']]);
}
let ent=null;
function nuevaEntrada(){
  if(!needE('inventario'))return;
  if(!needOp())return;
  if(!canA('registrarEntrada'))return;
  if(!cur){toast('Elige una sucursal');return}
  ent={items:[]};
  dlg('Entrada de mercancía · '+sucName(cur),'<div class="two"><label>Proveedor<select id="eP">'+cfg.proveedores.map(p=>'<option>'+esc(p)+'</option>').join('')+'<option value="">Otro</option></select></label><label>Factura o nota<input id="eF" placeholder="A-1234"></label></div>'+
  '<label>Agregar pieza<input id="eQ" type="search" placeholder="SKU o descripción" autocomplete="off"></label><ul class="pick" id="eL"></ul><div class="lines" id="eI"></div><label class="row" style="color:var(--ink);font-size:15px"><input type="checkbox" id="eC" checked> Actualizar el costo del producto con el de esta entrada</label><p class="hint" id="eT"></p>',
  [['Cancelar','ghost'],['Registrar entrada','pri',guardarEntrada]]);
  $('#eQ').oninput=()=>{$('#eL').innerHTML=find($('#eQ').value,8).map(p=>'<li><button type="button" data-ep2="'+esc(p.id)+'"><span>'+esc(p.nombre)+' <span class="hint">'+esc(p.sku)+'</span></span><span class="hint">costo '+money(p.costo)+'</span></button></li>').join('')};
  $('#eL').onclick=e=>{const b=e.target.closest('[data-ep2]');if(!b)return;const p=pmap.get(b.dataset.ep2);if(!ent.items.find(i=>i.sku===p.id))ent.items.push({sku:p.id,nombre:p.nombre,qty:1,costo:+p.costo||0});$('#eQ').value='';$('#eL').innerHTML='';drawEnt()};
  drawEnt();
}
function drawEnt(){
  const el=$('#eI');
  el.innerHTML=ent.items.map((i,k)=>'<div class="ln c"><div>'+esc(i.nombre)+'<small>'+esc(i.sku)+' · hay '+qty(cur,i.sku)+'</small></div><input type="number" min="1" value="'+i.qty+'" data-eq="'+k+'" aria-label="Cantidad"><input type="number" min="0" step="0.01" value="'+i.costo+'" data-ec="'+k+'" aria-label="Costo unitario"><button class="ghost" type="button" data-ex="'+k+'" aria-label="Quitar">✕</button></div>').join('')||'<p class="hint">Agrega las piezas que llegaron con su costo unitario.</p>';
  $('#eT').textContent=ent.items.length?ent.items.reduce((a,i)=>a+i.qty,0)+' piezas · importe '+money(ent.items.reduce((a,i)=>a+i.qty*i.costo,0)):'';
  el.oninput=e=>{const d=e.target.dataset;if(d.eq!=null)ent.items[d.eq].qty=Math.max(1,+e.target.value||1);if(d.ec!=null)ent.items[d.ec].costo=Math.max(0,+e.target.value||0);$('#eT').textContent=ent.items.reduce((a,i)=>a+i.qty,0)+' piezas · importe '+money(ent.items.reduce((a,i)=>a+i.qty*i.costo,0))};
  el.onclick=e=>{const k=e.target.closest('[data-ex]')?.dataset.ex;if(k!=null){ent.items.splice(k,1);drawEnt()}};
}
async function guardarEntrada(){
  if(!ent.items.length){toast('Agrega al menos una pieza');return false}
  const f=folio('E'),prov=$('#eP').value||'Otro',fac=$('#eF').value.trim(),upd=$('#eC').checked;
  for(const i of ent.items){
    await adj(cur,i.sku,i.qty,null,{tipo:'Entrada proveedor',ref:f+(fac?' · '+fac:''),motivo:prov,costo:i.costo});
    if(upd&&i.costo){const p=pmap.get(i.sku);if(p&&+p.costo!==i.costo){const c=clean(p);delete c.id;await setDoc('productos/'+i.sku,{...c,costo:i.costo})}}
  }
  await setDoc('entradas/'+f,{folio:f,suc:cur,proveedor:prov,factura:fac,items:ent.items,total:r2(ent.items.reduce((a,i)=>a+i.qty*i.costo,0)),por:who(),ts:Date.now(),dia:hoy()});
  toast('Entrada '+f+' registrada');invFilter='ent';renderInv();
}

/* ---------- clientes ---------- */
function renderCli(){
  $('#nuevoCli').hidden=!canE('clientes');
  const q=norm($('#q6').value),cs=$('#conSaldo').checked;
  const l=S.cli.filter(c=>(!q||norm([c.nombre,c.tel,c.rfc,c.email].join(' ')).includes(q))&&(!cs||+c.saldo>0)).sort((a,b)=>String(a.nombre).localeCompare(b.nombre));
  $('#clis').innerHTML=l.map(c=>'<button data-cs="'+esc(c.id)+'" aria-pressed="'+(c.id===cliSel)+'"><span><b>'+esc(c.nombre)+'</b><br><span class="hint">'+esc(TIPOS[c.tipo]||'Público')+(c.tel?' · '+esc(c.tel):'')+'</span></span><span>'+(+c.saldo>0?'<span class="badge w">'+money(c.saldo)+'</span>':'')+'</span></button>').join('')||'<p class="hint">'+(S.cli.length?'Sin coincidencias.':'Aún no hay clientes.')+'</p>';
  const c=cmap.get(cliSel),box=$('#cliDet');
  if(!c){box.innerHTML='<p class="hint">Elige un cliente para ver su detalle, o crea uno nuevo.</p>';return}
  const vs=S.ven.filter(v=>v.cliente?.id===c.id).sort((a,b)=>b.ts-a.ts),ab=S.abo.filter(a=>a.cliente===c.id).sort((a,b)=>b.ts-a.ts);
  const tot=vs.filter(v=>v.estado!=='cancelada').reduce((a,v)=>a+v.total,0);
  box.innerHTML='<div class="row"><h3 style="font-size:22px;margin-inline-end:auto">'+esc(c.nombre)+'</h3><span class="badge">'+esc(TIPOS[c.tipo]||'Público')+' · −'+cliDesc(c)+'%</span></div>'+
  '<p class="hint">'+[c.tel,c.email,c.rfc?'RFC '+c.rfc:'',c.notas].filter(Boolean).map(esc).join(' · ')+'</p>'+
  '<div class="kpis"><div><span>Saldo</span><b>'+money(c.saldo)+'</b></div><div><span>Límite de crédito</span><b>'+money(c.limite)+'</b></div><div><span>Compras recientes</span><b>'+money(tot)+'</b></div></div>'+
  '<div class="row">'+(canE('vender')?'<button class="pri" data-vcli="'+esc(c.id)+'">Venderle</button>':'')+(+c.saldo>0&&canE('clientes')?'<button data-abo="'+esc(c.id)+'">Registrar abono</button>':'')+(canE('clientes')?'<button class="ghost" data-ecli="'+esc(c.id)+'">Editar</button>':'')+'</div>'+
  '<h3 style="margin:18px 0 6px;font-size:16px">Compras</h3><table><tbody>'+(vs.slice(0,20).map(v=>'<tr><td>'+esc(v.folio)+(v.estado==='cancelada'?' <span class="badge b">Cancelada</span>':'')+'<div class="hint">'+fh(v.ts)+' · '+esc(sucName(v.suc))+'</div></td><td class="num">'+money(v.total)+'<div class="hint">'+esc(v.pago)+'</div></td><td><button class="ghost" data-vt="'+esc(v.id)+'">Ver</button></td></tr>').join('')||'<tr><td class="hint">Sin compras en las ventas recientes.</td></tr>')+'</tbody></table>'+
  (ab.length?'<h3 style="margin:18px 0 6px;font-size:16px">Abonos</h3><table><tbody>'+ab.slice(0,20).map(a=>'<tr><td>'+fh(a.ts)+'<div class="hint">'+esc(a.pago)+' · '+esc(sucName(a.suc))+'</div></td><td class="num">'+money(a.monto)+'</td></tr>').join('')+'</tbody></table>':'');
}
function editCliente(id,after){
  if(!needE('clientes'))return;
  const c=id?cmap.get(id):{tipo:'publico'};
  dlg(id?'Editar cliente':'Nuevo cliente','<div class="two"><label>Nombre o razón social<input id="kN" value="'+esc(c.nombre||'')+'"></label><label>Tipo<select id="kT">'+Object.entries(TIPOS).map(([k,v])=>'<option value="'+k+'"'+(c.tipo===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Teléfono<input id="kTel" value="'+esc(c.tel||'')+'"></label><label>Correo<input id="kE" type="email" value="'+esc(c.email||'')+'"></label><label>RFC<input id="kR" value="'+esc(c.rfc||'')+'" maxlength="13"></label><label>Razón social (como en su constancia)<input id="kRz" value="'+esc(c.razon||'')+'"></label><label>Régimen fiscal<input id="kRg" value="'+esc(c.regimen||'')+'" placeholder="601, 612, 626…" maxlength="3"></label><label>Código postal fiscal<input id="kCp" value="'+esc(c.cp||'')+'" maxlength="5" inputmode="numeric"></label><label>Uso de CFDI<input id="kUs" value="'+esc(c.usoCfdi||'G03')+'" maxlength="4"></label><label>Descuento propio % (vacío = el del tipo)<input id="kD" type="number" min="0" max="100" step="0.5" value="'+esc(c.desc??'')+'"></label><label>Límite de crédito<input id="kL" type="number" min="0" step="0.01" value="'+esc(c.limite||0)+'"></label></div><label>Notas<input id="kNo" value="'+esc(c.notas||'')+'" placeholder="Moto, taller, horario…"></label>',
  [['Cancelar','ghost'],['Guardar','pri',async()=>{
    const n=$('#kN').value.trim();if(!n){toast('Escribe el nombre');return false}
    const nid=id||('C-'+(DESK?INST.suc:cur)+'-'+Date.now().toString(36).toUpperCase());const prev=id?clean(cmap.get(id)):{saldo:0,ts:Date.now(),suc:DESK?INST.suc:cur};delete prev.id;
    const data={...prev,nombre:n,tipo:$('#kT').value,tel:$('#kTel').value.trim(),email:$('#kE').value.trim(),rfc:$('#kR').value.trim().toUpperCase(),razon:$('#kRz').value.trim().toUpperCase(),regimen:$('#kRg').value.trim(),cp:$('#kCp').value.trim(),usoCfdi:$('#kUs').value.trim().toUpperCase()||'G03',desc:$('#kD').value===''?null:+$('#kD').value,limite:+$('#kL').value||0,notas:$('#kNo').value.trim()};
    await setDoc('clientes/'+nid,data);toast('Cliente guardado');cliSel=nid;if(after)after({id:nid,...data});
  }]]);
}
function abonar(id){
  if(!needE('clientes'))return;
  if(!needOp())return;const c=cmap.get(id);
  dlg('Abono de '+c.nombre,'<p>Saldo actual <b>'+money(c.saldo)+'</b></p><div class="two"><label>Monto<input id="bM" type="number" min="0" step="0.01" value="'+(+c.saldo||0)+'"></label><label>Forma de pago<select id="bP"><option>Efectivo</option><option>Tarjeta</option><option>Transferencia</option></select></label></div>',
  [['Cancelar','ghost'],['Registrar','pri',async()=>{
    const m=r2($('#bM').value);if(m<=0){toast('Monto inválido');return false}
    const f=folio('AB');await setDoc('abonos/'+f,{folio:f,cliente:id,nombre:c.nombre,monto:m,pago:$('#bP').value,suc:cur,turno:turnoAct()?.id||null,por:who(),ts:Date.now(),dia:hoy()});
    await adjSaldo(id,-m);toast('Abono registrado')}]]);
}

/* ---------- cierres ---------- */
function periodo(tipo,ref){
  const d=pdate(ref);let a,b,label;
  if(tipo==='dia'){a=new Date(d);b=new Date(d);b.setDate(b.getDate()+1);label='Día '+fd(a)}
  else if(tipo==='semana'){a=new Date(d);a.setDate(a.getDate()-((a.getDay()+6)%7));b=new Date(a);b.setDate(b.getDate()+7);const e=new Date(b);e.setDate(e.getDate()-1);label='Semana del '+fd(a)+' al '+fd(e)}
  else if(tipo==='quincena'){const q1=d.getDate()<=15;a=new Date(d.getFullYear(),d.getMonth(),q1?1:16);b=q1?new Date(d.getFullYear(),d.getMonth(),16):new Date(d.getFullYear(),d.getMonth()+1,1);const e=new Date(b);e.setDate(e.getDate()-1);label=(q1?'1ª':'2ª')+' quincena: '+fd(a)+' al '+fd(e)}
  else{a=new Date(d.getFullYear(),d.getMonth(),1);b=new Date(d.getFullYear(),d.getMonth()+1,1);label=a.toLocaleDateString('es-MX',{month:'long',year:'numeric'})}
  return {a:a.getTime(),b:b.getTime(),label,key:ymd(a)};
}
async function calcular(tipo,ref,suc){
  const P=periodo(tipo,ref),f=x=>suc==='TODAS'||x.suc===suc;
  const [ven,abo,ent]=await Promise.all([range('ventas',P.a,P.b),range('abonos',P.a,P.b),range('entradas',P.a,P.b)]);
  const V=ven.filter(f),ok=V.filter(v=>v.estado!=='cancelada'),can=V.filter(v=>v.estado==='cancelada'),A=abo.filter(f),E=ent.filter(f);
  const sum=(l,fn)=>r2(l.reduce((a,x)=>a+(+fn(x)||0),0));
  const total=sum(ok,v=>v.total),base=sum(ok,v=>v.subtotal??v.total/1.16),costo=sum(ok,v=>v.items.reduce((a,i)=>a+(+i.costo||0)*i.qty,0));
  const util=r2(base-(cfg.incluyeIva?costo/(1+ivaR()):costo));
  const grp=(l,k,val)=>{const o={};l.forEach(x=>{const g=k(x);o[g]=r2((o[g]||0)+val(x))});return Object.entries(o).sort((a,b)=>b[1]-a[1])};
  const prods={};ok.forEach(v=>v.items.forEach(i=>{const p=prods[i.sku]||(prods[i.sku]={sku:i.sku,nombre:i.nombre,qty:0,imp:0});p.qty+=i.qty;p.imp=r2(p.imp+(i.pu??i.precio)*i.qty)}));
  const dias={};if(tipo!=='dia'){for(let t=P.a;t<P.b;t+=864e5){const k=ymd(new Date(t+3600e3));dias[k]=0}ok.forEach(v=>{dias[v.dia]=r2((dias[v.dia]||0)+v.total)})}
  const trs=S.tr.filter(t=>t.hist?.some(h=>h.ts>=P.a&&h.ts<P.b));
  return {tipo,suc,P,ok,can,total,base,iva:r2(total-base),costo,util,margen:base?util/base*100:0,tickets:ok.length,prom:ok.length?total/ok.length:0,
    pago:grp(ok,v=>v.pago,v=>v.total),caj:grp(ok,v=>v.por||'Sin nombre',v=>v.total),porSuc:grp(ok,v=>sucName(v.suc),v=>v.total),
    top:Object.values(prods).sort((a,b)=>b.imp-a.imp).slice(0,10),dias:Object.entries(dias),
    credito:sum(ok.filter(v=>v.pago==='Crédito'),v=>v.total),abonos:sum(A,a=>a.monto),abonosEf:sum(A.filter(a=>a.pago==='Efectivo'),a=>a.monto),
    compras:sum(E,e=>e.total),nEnt:E.length,canMonto:sum(can,v=>v.total),
    trEnv:trs.filter(t=>suc==='TODAS'||t.origen===suc).length,trRec:trs.filter(t=>t.estado==='recibido'&&(suc==='TODAS'||t.destino===suc)).length,
    efVentas:sum(ok.filter(v=>v.pago==='Efectivo'),v=>v.total)};
}
const TNAME={dia:'Cierre de día',semana:'Cierre semanal',quincena:'Cierre de quincena',mes:'Cierre mensual'};
function resumen(R,arq){
  const L=[cfg.negocio+' · '+TNAME[R.tipo],sucName(R.suc),R.P.label,'',
  'Ventas netas: '+money(R.total)+' ('+R.tickets+' tickets, promedio '+money(R.prom)+')','Subtotal '+money(R.base)+' · IVA '+money(R.iva),
  'Costo de lo vendido: '+money(R.costo)+' · Utilidad bruta (sin IVA): '+money(R.util)+' ('+R.margen.toFixed(1)+'%)','',
  'Por forma de pago:',...R.pago.map(([k,v])=>'  '+k+': '+money(v)),
  'Crédito otorgado: '+money(R.credito)+' · Abonos cobrados: '+money(R.abonos),
  'Cancelaciones: '+R.can.length+' por '+money(R.canMonto),'Compras a proveedor: '+R.nEnt+' entradas por '+money(R.compras),'Traspasos: '+R.trEnv+' enviados/creados · '+R.trRec+' recibidos','',
  'Productos más vendidos:',...R.top.map((p,i)=>'  '+(i+1)+'. '+p.nombre+' ('+p.sku+') x'+p.qty+' = '+money(p.imp))];
  if(R.suc==='TODAS')L.push('','Por sucursal:',...R.porSuc.map(([k,v])=>'  '+k+': '+money(v)));
  L.push('','Por quien atendió:',...R.caj.map(([k,v])=>'  '+k+': '+money(v)));
  if(arq)L.push('','Arqueo de efectivo:','  Fondo '+money(arq.fondo)+' + ventas efectivo '+money(R.efVentas)+' + abonos efectivo '+money(R.abonosEf)+' = esperado '+money(arq.esperado),'  Contado '+money(arq.contado)+' · Diferencia '+money(arq.dif));
  return (canA('verCostos')?L:L.filter(x=>!/^(Costo de lo vendido|Compras a proveedor)/.test(x))).join('\n');
}
let lastR=null;
async function renderCierre(){
  const out=$('#cOut');out.innerHTML='<p class="hint" style="margin-top:14px">Calculando…</p>';
  const R=await calcular($('#cTipo').value,$('#cFecha').value||hoy(),$('#cSuc').value);lastR=R;
  const bars=(l,fmt=money)=>{const m=Math.max(1,...l.map(x=>x[1]));return '<div class="bars">'+(l.map(([k,v])=>'<div class="bar"><span>'+esc(k)+'</span><span class="t"><i style="width:'+(v/m*100)+'%"></i></span><span class="num">'+fmt(v)+'</span></div>').join('')||'<p class="hint">Sin datos.</p>')+'</div>'};
  const saved=S.cie.find(c=>c.id===R.suc+'_'+R.tipo+'_'+R.P.key);
  out.innerHTML='<div class="row" style="margin-top:18px"><h3 style="font-size:22px;margin-inline-end:auto">'+esc(TNAME[R.tipo])+' · '+esc(sucName(R.suc))+'<div class="hint" style="font-family:inherit;font-size:15px;font-weight:400;margin-top:4px">'+esc(R.P.label)+'</div></h3>'+(saved?'<span class="badge o">Guardado '+fh(saved.ts)+' por '+esc(saved.por)+'</span>':'')+'</div>'+
  '<div class="kpis"><div><span>Ventas netas</span><b>'+money(R.total)+'</b></div><div><span>Tickets · promedio</span><b>'+R.tickets+' · '+money(R.prom)+'</b></div><div class="cost"><span>Utilidad bruta (sin IVA)</span><b>'+money(R.util)+'</b><span>Margen '+R.margen.toFixed(1)+'%</span></div><div><span>Crédito otorgado / abonos</span><b>'+money(R.credito)+'</b><span>Abonos '+money(R.abonos)+'</span></div><div class="cost"><span>Compras a proveedor</span><b>'+money(R.compras)+'</b><span>'+R.nEnt+' entradas</span></div><div><span>Cancelaciones</span><b>'+R.can.length+'</b><span>'+money(R.canMonto)+'</span></div></div>'+
  (R.tipo==='dia'&&R.suc!=='TODAS'?'<div class="card" style="margin-bottom:18px"><h3 style="margin-bottom:10px">Arqueo de caja</h3><div class="arq"><label>Fondo inicial<input id="aF" type="number" step="0.01" value="'+(+cfg.fondo||0)+'"></label><div><span class="hint">Ventas en efectivo + abonos</span><br><b>'+money(R.efVentas+R.abonosEf)+'</b></div><div><span class="hint">Efectivo esperado</span><br><b id="aE"></b></div><label>Efectivo contado<input id="aC" type="number" step="0.01" placeholder="0.00"></label><div><span class="hint">Diferencia</span><br><b id="aD">—</b></div></div></div>':'')+
  '<div class="cols"><div class="card"><h3 style="margin-bottom:10px">Por forma de pago</h3>'+bars(R.pago)+'</div><div class="card"><h3 style="margin-bottom:10px">'+(R.suc==='TODAS'?'Por sucursal':'Por quien atendió')+'</h3>'+bars(R.suc==='TODAS'?R.porSuc:R.caj)+'</div></div>'+
  (R.dias.length?'<div class="card" style="margin-top:18px"><h3 style="margin-bottom:10px">Ventas por día</h3>'+bars(R.dias.map(([k,v])=>[pdate(k).toLocaleDateString('es-MX',{weekday:'short',day:'numeric',month:'short'}),v]))+'</div>':'')+
  '<div class="card" style="margin-top:18px"><h3 style="margin-bottom:6px">Productos más vendidos</h3><table class="stack"><thead><tr><th>Producto</th><th class="num">Piezas</th><th class="num">Importe</th></tr></thead><tbody>'+(R.top.map(p=>'<tr><td>'+esc(p.nombre)+'<div class="hint">'+esc(p.sku)+'</div></td><td class="num">'+p.qty+'</td><td class="num">'+money(p.imp)+'</td></tr>').join('')||'<tr><td class="hint">Sin ventas en el periodo.</td></tr>')+'</tbody></table></div>'+
  '<div class="row" style="margin-top:18px">'+(canE('cierres')?'<button class="pri" id="cSave">Guardar cierre</button>':'')+'<button id="cCopy">Copiar resumen</button><button id="cIA">Analizar con IA</button></div>';
  const arq=()=>{if(!$('#aF'))return null;const fondo=+$('#aF').value||0,esperado=r2(fondo+R.efVentas+R.abonosEf),cs=$('#aC').value,contado=+cs||0;$('#aE').textContent=money(esperado);$('#aD').textContent=cs===''?'—':money(contado-esperado);$('#aD').style.color=cs===''?'':Math.abs(contado-esperado)<.01?'var(--ok)':'var(--bad)';return cs===''?{fondo,esperado,contado:null,dif:null}:{fondo,esperado,contado,dif:r2(contado-esperado)}};
  if($('#aF')){$('#aF').oninput=arq;$('#aC').oninput=arq;arq()}
  $('#cCopy').onclick=async()=>{try{await navigator.clipboard.writeText(resumen(R,arq()?.contado!=null?arq():null));toast('Resumen copiado')}catch{toast('No se pudo copiar')}};
  if($('#cSave'))$('#cSave').onclick=async()=>{const A=arq();if(A&&A.contado==null){toast('Captura el efectivo contado');return}
    const id=R.suc+'_'+R.tipo+'_'+R.P.key;
    try{await setDoc('cierres/'+id,{tipo:R.tipo,suc:R.suc,periodo:R.P.label,desde:R.P.a,hasta:R.P.b,total:R.total,tickets:R.tickets,utilidad:R.util,arqueo:A,texto:resumen(R,A),por:who(),ts:Date.now()});toast('Cierre guardado')}catch{toast('No se pudo guardar')}};
  $('#cIA').onclick=()=>{location.hash='asistente';setTimeout(()=>preguntar('Analiza este cierre y dime en pocas líneas qué salió bien, qué me preocupa y 3 acciones concretas para la siguiente semana (qué surtir, qué traspasar, a quién cobrar):\n\n'+resumen(R,arq()?.contado!=null?arq():null)),50)};
}
function renderCieList(){
  const l=[...S.cie].sort((a,b)=>b.ts-a.ts).slice(0,100);
  $('#cGuard').innerHTML='<thead><tr><th>Cierre</th><th>Sucursal</th><th class="num">Ventas</th><th class="num">Diferencia caja</th><th>Guardado</th><th></th></tr></thead><tbody>'+(l.map(c=>'<tr><td>'+esc(TNAME[c.tipo]||c.tipo)+'<div class="hint">'+esc(c.periodo)+'</div></td><td>'+esc(sucName(c.suc))+'</td><td class="num">'+money(c.total)+'</td><td class="num">'+(c.arqueo&&c.arqueo.dif!=null?'<span class="badge '+(Math.abs(c.arqueo.dif)<.01?'o':'b')+'">'+money(c.arqueo.dif)+'</span>':'')+'</td><td>'+fh(c.ts)+'<div class="hint">'+esc(c.por)+'</div></td><td><button class="ghost" data-cv="'+esc(c.id)+'">Ver</button></td></tr>').join('')||'<tr><td colspan="6" class="hint">Aún no hay cierres guardados.</td></tr>')+'</tbody>';
}

/* ---------- asistente IA ---------- */
let chat=[],busy=false,abortC=null;
const SUG=['¿Cómo van las ventas de hoy?','¿Qué me falta y quién lo tiene?','¿Qué hay para frenos de FT150?','¿Qué clientes me deben?','Arma el pedido para Nasaki','¿Qué traspasos tengo pendientes?'];
function sucArg(s){if(!s)return cur;const k=sid(s);if(smap.has(k))return k;const m=S.suc.find(x=>x.nombre.toLowerCase().includes(String(s).toLowerCase()));return m?m.id:(/toda/i.test(s)?'TODAS':cur)}
const TOOLS=[
 {name:'buscar_productos',description:'Busca productos por SKU, descripción, marca, categoría o modelo de moto compatible. Devuelve precio, costo y existencia por sucursal.',inputSchema:{type:'object',properties:{texto:{type:'string'}},required:['texto']},execute:({texto})=>find(texto,15).map(p=>({sku:p.sku,nombre:p.nombre,marca:p.marca,categoria:p.cat,compatibles:p.compat,precio:precioDe(cur,p.id),precios_por_sucursal:Object.fromEntries(S.suc.map(s=>[s.nombre,precioDe(s.id,p.id)])),costo:canA('verCostos')?p.costo:undefined,proveedor:p.prov,existencias:Object.fromEntries(S.suc.map(s=>[s.nombre,qty(s.id,p.id)])),en_transito_aqui:transit(cur,p.id)}))},
 {name:'bajo_minimo',description:'Productos por debajo de su mínimo en una sucursal, con la sucursal que tiene sobrante y el proveedor habitual.',inputSchema:{type:'object',properties:{sucursal:{type:'string',description:'Código o nombre; vacío = sucursal activa'}}},execute:({sucursal})=>{const s=sucArg(sucursal);return S.prod.map(p=>({p,q:qty(s,p.id),m:minOf(s,p.id)})).filter(r=>r.m>0&&r.q<r.m).map(r=>({sku:r.p.sku,nombre:r.p.nombre,existencia:r.q,minimo:r.m,faltan:r.m-r.q,costo:canA('verCostos')?r.p.costo:undefined,proveedor:r.p.prov||null,en_transito:transit(s,r.p.id),otras:S.suc.filter(x=>x.id!==s).map(x=>({sucursal:x.nombre,existencia:qty(x.id,r.p.id),minimo:minOf(x.id,r.p.id)})).filter(x=>x.existencia>0)}))}},
 {name:'resumen_ventas',description:'Resumen de ventas de un periodo: totales, utilidad, formas de pago, top productos, crédito y abonos.',inputSchema:{type:'object',properties:{periodo:{type:'string',enum:['dia','semana','quincena','mes']},fecha:{type:'string',description:'YYYY-MM-DD de referencia; vacío = hoy'},sucursal:{type:'string',description:'Código, nombre o "todas"; vacío = activa'}},required:['periodo']},execute:async({periodo,fecha,sucursal})=>{const R=await calcular(periodo||'dia',fecha||hoy(),sucArg(sucursal));return {periodo:R.P.label,sucursal:sucName(R.suc),total:R.total,tickets:R.tickets,ticket_promedio:r2(R.prom),...(canA('verCostos')?{utilidad_bruta_sin_iva:R.util,margen_pct:r2(R.margen)}:{}),por_pago:Object.fromEntries(R.pago),por_quien_atendio:Object.fromEntries(R.caj),por_sucursal:Object.fromEntries(R.porSuc),top:R.top,credito_otorgado:R.credito,abonos:R.abonos,compras:R.compras,cancelaciones:R.can.length}}},
 {name:'traspasos_pendientes',description:'Traspasos solicitados o en tránsito que involucran a la sucursal.',inputSchema:{type:'object',properties:{sucursal:{type:'string'}}},execute:({sucursal})=>{const s=sucArg(sucursal);return S.tr.filter(t=>['solicitado','en_transito'].includes(t.estado)&&(s==='TODAS'||t.origen===s||t.destino===s)).map(t=>({folio:t.folio,de:sucName(t.origen),a:sucName(t.destino),estado:t.estado,piezas:t.items.map(i=>i.qty+' x '+i.nombre),fecha:new Date(t.ts).toLocaleString('es-MX')}))}},
 {name:'clientes',description:'Lista clientes con tipo, descuento, saldo y límite de crédito.',inputSchema:{type:'object',properties:{texto:{type:'string'},solo_con_saldo:{type:'boolean'}}},execute:({texto,solo_con_saldo})=>S.cli.filter(c=>(!texto||norm([c.nombre,c.tel,c.rfc].join(' ')).includes(norm(texto)))&&(!solo_con_saldo||+c.saldo>0)).slice(0,40).map(c=>({nombre:c.nombre,tipo:TIPOS[c.tipo],descuento_pct:cliDesc(c),saldo:+c.saldo||0,limite:+c.limite||0,telefono:c.tel,notas:c.notas}))},
 {name:'valuacion_inventario',description:'Valor del inventario a costo y a precio de venta por sucursal.',inputSchema:{type:'object',properties:{}},execute:()=>S.suc.map(s=>{let co=0,ve=0,pz=0;S.prod.forEach(p=>{const n=Math.max(0,qty(s.id,p.id));pz+=n;co+=n*(+p.costo||0);ve+=n*(+p.precio||0)});return{sucursal:s.nombre,piezas:pz,a_costo:canA('verCostos')?r2(co):undefined,a_venta:r2(ve)}})}
];
function sysPrompt(){
  return 'Eres el asistente del tendero de '+cfg.negocio+', una refaccionaría de motocicletas en México con '+S.suc.length+' sucursales ('+S.suc.map(s=>s.nombre+' ['+s.id+']').join(', ')+'). Quien pregunta atiende en la sucursal '+sucName(cur)+' ['+cur+']. Hoy es '+new Date().toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'. '+
  'Los precios '+(cfg.incluyeIva?'ya incluyen':'no incluyen')+' IVA de '+cfg.iva+'%. Descuento taller '+cfg.descTaller+'%, mayoreo '+cfg.descMayoreo+'%. Proveedores: '+cfg.proveedores.join(', ')+'. '+
  'Usa SIEMPRE las herramientas para existencias, precios, ventas y clientes; nunca inventes cifras ni SKUs. Si algo no está en los datos, dilo. Solo puedes consultar; si conviene una acción (traspaso, entrada, cobrar a un cliente), di exactamente qué hacer en el sistema. Para recomendar piezas por modelo de moto, básate en el campo de compatibles; si das conocimiento mecánico general, márcalo como orientativo. '+
  'Responde en español de México, directo y breve, como compañero de mostrador: listas cortas, montos con signo $, sin tablas markdown ni asteriscos.'+(cfg.iaNotas?' Indicaciones del dueño: '+cfg.iaNotas:'');
}
function drawChat(){
  const box=$('#msgs');
  box.innerHTML=chat.length?chat.map(m=>'<div class="msg '+(m.role==='user'?'u':'a')+'">'+esc(m.shown??m.content)+(m.tools?'<span class="tool">Consultó: '+esc(m.tools.join(', '))+'</span>':'')+'</div>').join(''):'<p class="hint">'+(sample===null&&loaded?'El asistente no está disponible en esta vista. Abre la página en claude.ai con tu sesión iniciada.':'Haz una pregunta o elige una sugerencia.')+'</p>';
  box.scrollTop=box.scrollHeight;
  $('#iaSuc').textContent=cur?sucName(cur):'';
  $('#iaSend').textContent=busy?'Detener':'Preguntar';
}
async function preguntar(q){
  q=String(q||'').trim();if(!q||busy)return;
  if(!sample){sample=await window.claude?.use?.('sample').catch(()=>null);if(!sample){toast('El asistente no está disponible aquí');drawChat();return}}
  const shown=q.length>300?q.slice(0,200)+'…':q;
  chat.push({role:'user',content:q,shown});const ans={role:'assistant',content:'Pensando…',tools:[]};chat.push(ans);busy=true;drawChat();
  const msgs=chat.slice(0,-1).map((m,i)=>({role:m.role,content:i===0?sysPrompt()+'\n\nPregunta: '+m.content:m.content}));
  abortC=new AbortController();
  const tools=TOOLS.map(t=>({...t,execute:async inp=>{if(!ans.tools.includes(t.name)){ans.tools.push(t.name);drawChat()}return await t.execute(inp||{})}}));
  try{
    const r=await sample(msgs,{tools,cache:false,signal:abortC.signal,modelTier:'default',onText:({text})=>{ans.content=text;const el=$('#msgs').lastElementChild;if(el)el.firstChild.textContent=text}});
    ans.content=(r.text||'').replace(/\*\*/g,'')||'Sin respuesta.';
  }catch(e){ans.content=e?.code==='not_granted'?'No se dio permiso para usar el asistente.':e?.code==='rate_limited'?'Demasiadas preguntas seguidas. Espera un momento.':e?.name==='AbortError'?(ans.content==='Pensando…'?'Detenido.':ans.content):'No pude responder: '+(e?.message||'error');if(e?.code==='not_granted')sample=null}
  if(!ans.tools.length)delete ans.tools;
  busy=false;abortC=null;drawChat();
}

/* ---------- catálogo y configuración ---------- */
function renderCat(){
  if(!$('#pPrecios').children.length&&!$('#pSku').value)drawPrecios(null);
  $('#lPre').textContent='Precio venta '+(cfg.incluyeIva?'(con IVA)':'(sin IVA)');
  const pv=$('#pProv').value;$('#pProv').innerHTML='<option value="">—</option>'+cfg.proveedores.map(p=>'<option'+(p===pv?' selected':'')+'>'+esc(p)+'</option>').join('');
  const q=$('#q4').value.toLowerCase();
  const l=S.prod.filter(p=>!q||[p.sku,p.nombre,p.marca,p.cat,p.compat].join(' ').toLowerCase().includes(q)).sort((a,b)=>String(a.sku).localeCompare(b.sku));
  $('#prods').innerHTML='<thead><tr><th>SKU</th><th>Descripción</th><th>Marca</th><th>Compatibles</th><th class="num">Precio</th><th class="num cost">Costo</th><th class="num cost">Margen</th><th class="num">Piezas</th><th></th></tr></thead><tbody>'+
  l.slice(0,300).map(p=>{const pr=cfg.incluyeIva?p.precio/(1+ivaR()):p.precio,co=cfg.incluyeIva?p.costo/(1+ivaR()):p.costo;return '<tr><td>'+esc(p.sku)+'</td><td>'+esc(p.nombre)+(p.prov?'<div class="hint">'+esc(p.prov)+'</div>':'')+'</td><td>'+esc(p.marca)+'</td><td>'+esc(p.compat)+'</td><td class="num">'+money(p.precio)+(S.pre.some(x=>x.sku===p.id)?'<div class="hint">'+S.pre.filter(x=>x.sku===p.id).length+' precio(s) por sucursal</div>':'')+'</td><td class="num cost">'+(p.costo?money(p.costo):'')+'</td><td class="num cost">'+(p.costo&&pr?Math.round((pr-co)/pr*100)+'%':'')+'</td><td class="num">'+S.suc.reduce((a,s)=>a+qty(s.id,p.id),0)+'</td><td class="row" style="flex-wrap:nowrap">'+(isMatriz()?'<button class="ghost" data-ep="'+esc(p.id)+'">Editar</button>':'')+(canA('borrarProductos')&&isMatriz()?'<button class="danger" data-dp="'+esc(p.id)+'">Borrar</button>':'')+'</td></tr>'}).join('')+'</tbody>';
}
let cfgDirty=false,provDraft=null;
function fillCfg(force){
  if(cfgDirty&&!force)return;
  const set=(id,v)=>{const e=$(id);e.type==='checkbox'?e.checked=!!v:e.value=v??''};
  set('#cNeg',cfg.negocio);set('#cRfc',cfg.rfc);set('#cTel',cfg.tel);set('#cDir',cfg.dir);set('#cPie',cfg.pie);set('#cIva',cfg.iva);set('#cIncl',cfg.incluyeIva);set('#cDT',cfg.descTaller);set('#cDM',cfg.descMayoreo);
  set('#cPEf',cfg.pagos.Efectivo);set('#cPTa',cfg.pagos.Tarjeta);set('#cPTr',cfg.pagos.Transferencia);set('#cPCr',cfg.pagos['Crédito']);set('#cSinEx',cfg.sinExistencia);set('#cCaj',cfg.pedirCajero);set('#cFondo',cfg.fondo);set('#cCanc',cfg.horasCancel);set('#cTurno',cfg.requerirTurno);set('#cApM',cfg.apartadoMin);set('#cApD',cfg.apartadoDias);set('#cCoD',cfg.cotizaDias);set('#cSat',cfg.claveSAT);set('#cUni',cfg.unidadSAT);set('#cFTa',cfg.formaTarjeta);set('#cIA',cfg.iaNotas);
  provDraft=[...cfg.proveedores];drawProv();
}
function drawProv(){$('#provs').innerHTML=provDraft.map((p,i)=>'<span>'+esc(p)+'<button type="button" data-pr="'+i+'" aria-label="Quitar '+esc(p)+'">✕</button></span>').join('')||'<span class="hint">Sin proveedores.</span>'}
function renderCfg(){
  fillCfg();
  if(DESK){$('#localCfg').hidden=false;renderLocal()}
  $('#cfgSave').hidden=isSuc()||!canE('configuracion');document.querySelectorAll('#fSuc,#fProv').forEach(x=>x.hidden=!canE('configuracion'));$('#delSample').hidden=!canE('configuracion');
  $('#sucList').innerHTML=S.suc.length?'<table><tbody>'+S.suc.map(s=>'<tr><td><b>'+esc(s.nombre)+'</b> <span class="hint">'+esc(s.id)+'</span>'+(s.dir?'<div class="hint">'+esc(s.dir)+'</div>':'')+'</td><td class="num">'+S.inv.filter(r=>r.suc===s.id).reduce((a,r)=>a+(+r.qty||0),0)+' piezas</td><td><button class="ghost" data-es="'+esc(s.id)+'">Editar</button></td></tr>').join('')+'</tbody></table>':'<p class="hint">Sin sucursales todavía.</p>';
}
async function saveCfg(){
  const g=id=>$(id),n=id=>+g(id).value||0;
  const data={negocio:g('#cNeg').value.trim()||DEF.negocio,rfc:g('#cRfc').value.trim().toUpperCase(),tel:g('#cTel').value.trim(),dir:g('#cDir').value.trim(),pie:g('#cPie').value.trim(),iva:n('#cIva'),incluyeIva:g('#cIncl').checked,descTaller:n('#cDT'),descMayoreo:n('#cDM'),
    pagos:{Efectivo:g('#cPEf').checked,Tarjeta:g('#cPTa').checked,Transferencia:g('#cPTr').checked,'Crédito':g('#cPCr').checked},sinExistencia:g('#cSinEx').checked,pedirCajero:g('#cCaj').checked,fondo:n('#cFondo'),horasCancel:n('#cCanc'),requerirTurno:g('#cTurno').checked,apartadoMin:n('#cApM'),apartadoDias:n('#cApD')||30,cotizaDias:n('#cCoD')||7,claveSAT:g('#cSat').value.trim()||'01010101',unidadSAT:g('#cUni').value.trim().toUpperCase()||'H87',formaTarjeta:g('#cFTa').value,proveedores:provDraft,iaNotas:g('#cIA').value.trim(),bloqueoMin:+cfg.bloqueoMin||0};
  if(!Object.values(data.pagos).some(Boolean)){toast('Activa al menos una forma de pago');return}
  try{await setDoc('config/general',data);cfgDirty=false;$('#cfgMsg').textContent='Guardado '+new Date().toLocaleTimeString('es-MX')+' · Aplica a todas las sucursales.';toast('Configuración guardada')}catch{toast('No se pudo guardar')}
}
function csv(t){
  const rows=[];let r=[],f='',q=false;const sep=(t.split('\n')[0].match(/\t/)?'\t':',');
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'&&t[i+1]==='"'){f+='"';i++}else if(c==='"')q=false;else f+=c}
    else if(c==='"')q=true;else if(c===sep){r.push(f.trim());f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(f.trim());if(r.some(x=>x))rows.push(r);r=[];f=''}else f+=c}
  r.push(f.trim());if(r.some(x=>x))rows.push(r);
  if(rows[0]&&/sku/i.test(rows[0][0]))rows.shift();
  return rows;
}

/* ---------- diálogo ---------- */
function dlg(title,body,btns){
  const d=$('#dlg');$('#dT').textContent=title;$('#dB').innerHTML=body;$('#dF').innerHTML='';
  btns.forEach(([t,c,fn])=>{const b=document.createElement('button');b.textContent=t;b.className=c||'';b.type='button';
    b.onclick=async()=>{if(fn){b.disabled=true;let r;try{r=await fn()}catch(e){toast('No se pudo guardar. Intenta de nuevo.');r=false}b.disabled=false;if(r===false)return}if($('#dT').textContent===title)d.close()};$('#dF').append(b)});
  if(!d.open)d.showModal();
}
$('#dX').onclick=()=>$('#dlg').close();

