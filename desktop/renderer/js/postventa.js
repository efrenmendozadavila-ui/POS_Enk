/* ---------- ventas: historial, devoluciones y garantías, apartados, cotizaciones, facturación ---------- */
let pvTab='ventas',pvRows=null,pvKey='';
const FORMAS=['Efectivo','Tarjeta','Transferencia'];
const formaSel=(id,extra=[])=>'<select id="'+id+'">'+[...FORMAS.filter(f=>cfg.pagos[f]!==false),...extra].map(f=>'<option>'+esc(f)+'</option>').join('')+'</select>';
async function renderPV(){
  document.querySelectorAll('#pvF button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.f===pvTab);b.hidden=(b.dataset.f==='fac'&&!canA('exportarFactura'))});
  ['ventas','dev','apa','cot','fac'].forEach(k=>$('#pv-'+k).hidden=k!==pvTab);
  if(pvTab==='ventas')return renderPVVentas();
  if(pvTab==='dev')return renderDev();
  if(pvTab==='apa')return renderApa();
  if(pvTab==='cot')return renderCot();
  if(pvTab==='fac')return renderFac();
}
async function renderPVVentas(){
  const f=$('#pvFecha').value||hoy(),q=norm($('#pvQ').value),a=pdate(f).getTime(),key=cur+f+S.ven.length+S.dev.length;
  if(key!==pvKey){pvKey=key;pvRows=(await range('ventas',a,a+864e5)).filter(v=>v.suc===cur)}
  const l=pvRows.filter(v=>!q||norm([v.folio,v.cliente?.nombre,v.por].join(' ')).includes(q)).sort((x,y)=>y.ts-x.ts);
  const ok=l.filter(v=>v.estado!=='cancelada');
  $('#pvRes').textContent=ok.length+' ventas · '+money(ok.reduce((s,v)=>s+v.total,0));
  $('#pvTab').innerHTML='<thead><tr><th>Folio</th><th>Hora</th><th>Cliente</th><th>Pago</th><th class="num">Total</th><th></th></tr></thead><tbody>'+(l.map(v=>{
    const dv=Object.values(v.devuelto||{}).reduce((s,n)=>s+n,0);
    return '<tr><td><b>'+esc(v.folio)+'</b>'+(v.estado==='cancelada'?' <span class="badge b">Cancelada</span>':'')+(dv?' <span class="badge w">'+dv+' devuelta'+(dv>1?'s':'')+'</span>':'')+(v.factura?' <span class="badge">Factura</span>':'')+'</td><td>'+new Date(v.ts).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})+'<div class="hint">'+esc(v.por)+'</div></td><td>'+esc(v.cliente?.nombre||'Público general')+'</td><td>'+esc(v.pago)+'</td><td class="num">'+money(v.total)+'</td><td class="row" style="flex-wrap:nowrap"><button class="ghost" data-vt="'+esc(v.id)+'">Ver</button>'+
      (v.estado!=='cancelada'&&canE('ventas')&&canA('devoluciones')&&canOperate()?'<button data-dv="'+esc(v.id)+'">Devolver</button>':'')+(v.estado!=='cancelada'&&canE('ventas')&&canA('cancelarVenta')&&canOperate()?'<button class="danger" data-vc="'+esc(v.id)+'">Cancelar</button>':'')+'</td></tr>'}).join('')||'<tr><td colspan="6" class="hint">Sin ventas ese día.</td></tr>')+'</tbody>';
}
/* devoluciones y garantías */
async function devolver(id){
  if(!needE('ventas'))return;
  if(!needOp()||!canA('devoluciones'))return;
  const v=(pvRows||[]).find(x=>x.id===id)||S.ven.find(x=>x.id===id)||await getDoc('ventas/'+id);if(!v)return;
  const dv=v.devuelto||{};
  const lines=v.items.map((i,k)=>({...i,k,max:i.qty-(dv[i.sku]||0)})).filter(i=>i.max>0);
  if(!lines.length){toast('Todas las piezas de esta venta ya se devolvieron');return}
  dlg('Devolución o garantía · '+v.folio,'<div class="two"><label>Tipo<select id="dvT"><option value="devolucion">Devolución (la pieza regresa al inventario)</option><option value="garantia">Garantía (pieza defectuosa)</option></select></label><label id="dvRL">Resolución<select id="dvR"></select></label></div>'+
    '<div class="lines">'+lines.map(i=>'<div class="ln"><div>'+esc(i.nombre)+'<small>'+esc(i.sku)+' · '+money(i.pu??i.precio)+' c/u · máx. '+i.max+'</small></div><input type="number" min="0" max="'+i.max+'" value="0" data-dq="'+i.k+'" aria-label="Piezas a devolver"><span></span></div>').join('')+'</div>'+
    '<div class="two"><label id="dvFL">Reembolso en'+formaSel('dvF',v.pago==='Crédito'?['Saldo del cliente']:[])+'</label><label>Monto<input id="dvM" type="number" step="0.01" readonly></label></div><label>Motivo<input id="dvMo" placeholder="Ej. no era la medida, pieza falló"></label><p class="hint" id="dvH"></p>',
  [['Cancelar','ghost'],['Registrar','pri',async()=>{
    const tipo=$('#dvT').value,res=$('#dvR').value,mo=$('#dvMo').value.trim();
    const its=lines.map(i=>({sku:i.sku,nombre:i.nombre,qty:Math.max(0,Math.min(i.max,+document.querySelector('[data-dq="'+i.k+'"]').value||0)),pu:i.pu??i.precio,costo:i.costo})).filter(i=>i.qty>0);
    if(!its.length){toast('Indica cuántas piezas');return false}if(!mo){toast('Escribe el motivo');return false}
    const monto=r2(its.reduce((s,i)=>s+i.pu*i.qty,0)),paga=(tipo==='devolucion'&&res==='Reembolso')||(tipo==='garantia'&&res==='Reembolso');
    if(paga&&$('#dvF').value==='Efectivo'&&cfg.requerirTurno&&!turnoAct()){toast('Abre el turno para entregar efectivo');return false}
    const f=folio('D'),forma=$('#dvF').value;
    const doc={folio:f,suc:cur,venta:v.folio,ventaId:v.id,cliente:v.cliente||null,tipo,resolucion:res,items:its,motivo:mo,monto,reembolso:paga?{forma,monto,turno:turnoAct()?.id||null}:null,
      estado:tipo==='garantia'&&res==='En revisión'?'recibida':'cerrada',turno:turnoAct()?.id||null,por:who(),uid:USER?.id||null,ts:Date.now(),dia:hoy(),hist:[{e:'Registrada',ts:Date.now(),por:who()}]};
    for(const i of its){
      if(tipo==='devolucion')await adj(cur,i.sku,i.qty,null,{tipo:'Devolución',ref:f+' · '+v.folio,motivo:mo});
      if(tipo==='garantia'&&res==='Reposición')await adj(cur,i.sku,-i.qty,null,{tipo:'Garantía (reposición)',ref:f+' · '+v.folio,motivo:mo});
    }
    if(paga&&forma==='Saldo del cliente'&&v.cliente)await adjSaldo(v.cliente.id,-monto);
    const nv=clean(v);delete nv.id;nv.devuelto={...(nv.devuelto||{})};its.forEach(i=>nv.devuelto[i.sku]=(nv.devuelto[i.sku]||0)+i.qty);
    await setDoc('ventas/'+v.id,nv);await setDoc('devoluciones/'+f,doc);pvKey='';
    const txt=devTexto(doc);toast(tipo==='garantia'?'Garantía registrada':'Devolución registrada');
    dlg('Comprobante '+f,'<pre class="tkt">'+esc(txt)+'</pre>',[...(DESK?[['Imprimir','',()=>{printText(txt);return false}]]:[]),['Listo','pri']]);
  }]]);
  const sync=()=>{const tipo=$('#dvT').value;
    $('#dvR').innerHTML=(tipo==='devolucion'?['Reembolso','Cambio por otra pieza']:['Reposición','Reembolso','En revisión']).map(x=>'<option>'+x+'</option>').join('');syncR()};
  const syncR=()=>{const tipo=$('#dvT').value,res=$('#dvR').value,paga=res==='Reembolso';$('#dvFL').hidden=!paga;
    const m=r2(lines.reduce((s,i)=>s+(i.pu??i.precio)*Math.max(0,Math.min(i.max,+document.querySelector('[data-dq="'+i.k+'"]').value||0)),0));$('#dvM').value=m.toFixed(2);
    $('#dvH').textContent=tipo==='devolucion'?(res==='Cambio por otra pieza'?'Las piezas regresan al inventario; cobra la pieza nueva en una venta aparte.':'Las piezas regresan al inventario y se entrega el reembolso.'):
      res==='Reposición'?'Se entrega una pieza nueva del inventario; la defectuosa queda en garantía.':res==='Reembolso'?'La pieza defectuosa no regresa al inventario vendible.':'La pieza queda en revisión; resuélvela después en Devoluciones y garantías.'};
  $('#dvT').onchange=sync;$('#dvR').onchange=syncR;document.querySelector('#dB .lines').oninput=syncR;sync();
}
function devTexto(d){
  return [cfg.negocio,sucName(d.suc),(d.tipo==='garantia'?'GARANTÍA ':'DEVOLUCIÓN ')+d.folio,new Date(d.ts).toLocaleString('es-MX'),'Venta original: '+d.venta,d.cliente?'Cliente: '+d.cliente.nombre:'','-'.repeat(32),
    ...d.items.map(i=>i.qty+' x '+i.nombre+'  '+money(i.pu*i.qty)),'-'.repeat(32),'Resolución: '+d.resolucion,d.reembolso?'Reembolso: '+money(d.reembolso.monto)+' · '+d.reembolso.forma:'','Motivo: '+d.motivo,'Atendió: '+d.por].filter(Boolean).join('\n');
}
function renderDev(){
  const l=S.dev.filter(d=>d.suc===cur).sort((a,b)=>b.ts-a.ts).slice(0,300);
  const EST={recibida:['En revisión','w'],'con proveedor':['Con proveedor','w'],resuelta:['Resuelta','o'],cerrada:['Cerrada','g']};
  $('#devTab').innerHTML='<thead><tr><th>Folio</th><th>Tipo</th><th>Piezas</th><th class="num">Monto</th><th>Estado</th><th></th></tr></thead><tbody>'+(l.map(d=>{const[e,c]=EST[d.estado]||[d.estado,'g'];
    return '<tr><td><b>'+esc(d.folio)+'</b><div class="hint">'+fh(d.ts)+' · venta '+esc(d.venta)+'</div></td><td>'+(d.tipo==='garantia'?'Garantía':'Devolución')+'<div class="hint">'+esc(d.resolucion)+'</div></td><td>'+d.items.map(i=>i.qty+' × '+esc(i.nombre)).join('<br>')+'</td><td class="num">'+money(d.monto)+'</td><td><span class="badge '+c+'">'+e+'</span></td><td class="row" style="flex-wrap:nowrap"><button class="ghost" data-dvv="'+esc(d.id)+'">Ver</button>'+
    (d.tipo==='garantia'&&d.estado!=='resuelta'&&d.estado!=='cerrada'&&canA('devoluciones')&&canOperate()?'<button data-dvg="'+esc(d.id)+'">Seguimiento</button>':'')+'</td></tr>'}).join('')||'<tr><td colspan="6" class="hint">Sin devoluciones ni garantías.</td></tr>')+'</tbody>';
}
function garantiaSeg(id){
  if(!needE('ventas'))return;
  const d=S.dev.find(x=>x.id===id);if(!d)return;
  dlg('Garantía '+d.folio,'<p>'+d.items.map(i=>i.qty+' × '+esc(i.nombre)).join(', ')+'</p><p class="hint">'+(d.hist||[]).map(h=>esc(h.e)+' · '+fh(h.ts)+' · '+esc(h.por)).join('<br>')+'</p><div class="two"><label>Nuevo estado<select id="gsE">'+(d.estado==='recibida'?'<option value="con proveedor">Enviada al proveedor</option>':'')+'<option value="resuelta:Reposición">Resuelta: pieza repuesta</option><option value="resuelta:Reembolso">Resuelta: reembolso</option><option value="resuelta:Rechazada">Resuelta: garantía rechazada</option></select></label><label id="gsFL" hidden>Reembolso en'+formaSel('gsF')+'</label></div><label>Nota<input id="gsN" placeholder="Guía, folio del proveedor, dictamen…"></label>',
  [['Cancelar','ghost'],['Guardar','pri',async()=>{
    const[est,res]=$('#gsE').value.split(':'),x=clean(d);delete x.id;x.estado=est;x.hist=[...(x.hist||[]),{e:(res?'Resuelta: '+res:'Enviada al proveedor')+($('#gsN').value.trim()?' · '+$('#gsN').value.trim():''),ts:Date.now(),por:who()}];
    if(res==='Reposición')for(const i of x.items)await adj(d.suc,i.sku,-i.qty,null,{tipo:'Garantía (reposición)',ref:d.folio});
    if(res==='Reembolso'){if($('#gsF').value==='Efectivo'&&cfg.requerirTurno&&!turnoAct()){toast('Abre el turno para entregar efectivo');return false}x.reembolso={forma:$('#gsF').value,monto:x.monto,turno:turnoAct()?.id||null};x.turno=turnoAct()?.id||x.turno}
    if(res)x.resolucion=res;await setDoc('devoluciones/'+d.id,x);toast('Garantía actualizada')}]]);
  $('#gsE').onchange=e=>$('#gsFL').hidden=!e.target.value.endsWith('Reembolso');
}
/* apartados */
function apartar(){
  if(!needE('vender'))return;
  if(!needOp()||!canA('apartados')||!ticket.length)return;
  if(!tkCli){toast('Asigna un cliente para apartar');pickCliente(c=>{tkCli=c;renderTk(true);renderRes();apartar()});return}
  if(cfg.requerirTurno&&!turnoAct()){toast('Abre el turno primero');return}
  const d=cliDesc(tkCli),T=totals(ticket,d),min=r2(T.total*(+cfg.apartadoMin||0)/100);
  dlg('Apartado para '+tkCli.nombre,'<p>Total <b>'+money(T.total)+'</b> · anticipo mínimo '+money(min)+' ('+(+cfg.apartadoMin)+'%)</p><div class="two"><label>Anticipo<input id="apA" type="number" min="'+min+'" step="0.01" value="'+min.toFixed(2)+'"></label><label>Forma de pago'+formaSel('apF')+'</label><label>Vence en (días)<input id="apD" type="number" min="1" value="'+(+cfg.apartadoDias||30)+'"></label></div><p class="hint">Las piezas se apartan y salen del inventario disponible hasta que se liquide o cancele.</p>',
  [['Cancelar','ghost'],['Apartar','pri',async()=>{
    const an=r2($('#apA').value);if(an<min||an>T.total){toast('El anticipo debe estar entre '+money(min)+' y '+money(T.total));return false}
    const f=folio('A'),tu=turnoAct()?.id||null;
    const doc={folio:f,suc:cur,cliente:{id:tkCli.id,nombre:tkCli.nombre},items:ticket.map(l=>({sku:l.sku,nombre:l.nombre,qty:l.qty,precio:l.precio,desc:d,pu:r2(l.precio*(1-d/100)),costo:+pmap.get(l.sku)?.costo||0})),subtotal:T.base,iva:T.iva,total:T.total,
      pagos:[{monto:an,forma:$('#apF').value,ts:Date.now(),por:who(),turno:tu}],pagado:an,vence:Date.now()+(+$('#apD').value||30)*864e5,estado:'vigente',por:who(),uid:USER?.id||null,ts:Date.now(),dia:hoy()};
    for(const l of ticket)await adj(cur,l.sku,-l.qty,null,{tipo:'Apartado',ref:f});
    await setDoc('apartados/'+f,doc);ticket=[];tkCli=null;renderTk(true);renderRes();
    const txt=apaTexto(doc);dlg('Apartado '+f,'<pre class="tkt">'+esc(txt)+'</pre>',[...(DESK?[['Imprimir','',()=>{printText(txt);return false}]]:[]),['Listo','pri']]);
  }]]);
}
function apaTexto(a){
  return [cfg.negocio,sucName(a.suc),'APARTADO '+a.folio,new Date(a.ts).toLocaleString('es-MX'),'Cliente: '+a.cliente.nombre,'Vence: '+new Date(a.vence).toLocaleDateString('es-MX'),'-'.repeat(32),
    ...a.items.map(i=>i.qty+' x '+i.nombre+'  '+money(i.pu*i.qty)),'-'.repeat(32),'Total    '+money(a.total),...(a.pagos||[]).map(p=>'Pago '+new Date(p.ts).toLocaleDateString('es-MX')+'  '+money(p.monto)+' '+p.forma),'Pagado   '+money(a.pagado),'Saldo    '+money(a.total-a.pagado),'Estado: '+a.estado].join('\n');
}
function renderApa(){
  const now=Date.now(),solo=$('#apaVig').checked;
  const l=S.apa.filter(a=>a.suc===cur&&(!solo||a.estado==='vigente')).sort((a,b)=>b.ts-a.ts).slice(0,300);
  $('#apaTab').innerHTML='<thead><tr><th>Folio</th><th>Cliente</th><th class="num">Total</th><th class="num">Saldo</th><th>Vence</th><th></th></tr></thead><tbody>'+(l.map(a=>{const venc=a.estado==='vigente'&&a.vence<now,sal=r2(a.total-a.pagado),op=canE('ventas')&&canA('apartados')&&canOperate()&&a.estado==='vigente';
    return '<tr><td><b>'+esc(a.folio)+'</b><div class="hint">'+a.items.reduce((s,i)=>s+i.qty,0)+' piezas</div></td><td>'+esc(a.cliente.nombre)+'</td><td class="num">'+money(a.total)+'</td><td class="num">'+money(sal)+'</td><td>'+(a.estado==='vigente'?'<span class="badge '+(venc?'b':'g')+'">'+(venc?'Vencido ':'')+new Date(a.vence).toLocaleDateString('es-MX')+'</span>':'<span class="badge '+(a.estado==='liquidado'?'o':'g')+'">'+esc(a.estado)+'</span>')+'</td><td class="row" style="flex-wrap:nowrap"><button class="ghost" data-apv="'+esc(a.id)+'">Ver</button>'+
    (op?'<button data-apb="'+esc(a.id)+'">'+(sal>0?'Abonar':'Entregar')+'</button><button class="danger" data-apc="'+esc(a.id)+'">Cancelar</button>':'')+'</td></tr>'}).join('')||'<tr><td colspan="6" class="hint">Sin apartados.</td></tr>')+'</tbody>';
}
function abonoApa(id){
  if(!needE('ventas'))return;
  const a=S.apa.find(x=>x.id===id);if(!a||!needOp())return;const sal=r2(a.total-a.pagado);
  if(cfg.requerirTurno&&!turnoAct()){toast('Abre el turno primero');return}
  dlg((sal>0?'Abono a ':'Entregar ')+a.folio,'<p>'+esc(a.cliente.nombre)+' · saldo <b>'+money(sal)+'</b></p>'+(sal>0?'<div class="two"><label>Monto<input id="abM" type="number" min="0" max="'+sal+'" step="0.01" value="'+sal.toFixed(2)+'"></label><label>Forma de pago'+formaSel('abF')+'</label></div>':'')+'<p class="hint">Al quedar en $0 se entrega la mercancía y se registra la venta.</p>',
  [['Cancelar','ghost'],['Guardar','pri',async()=>{
    const x=clean(a);delete x.id;
    if(sal>0){const m=r2($('#abM').value);if(m<=0||m>sal){toast('Monto inválido');return false}x.pagos=[...x.pagos,{monto:m,forma:$('#abF').value,ts:Date.now(),por:who(),turno:turnoAct()?.id||null}];x.pagado=r2(x.pagado+m)}
    if(r2(x.total-x.pagado)<=0){
      const f=folio('V');x.estado='liquidado';x.venta=f;x.liquidado=Date.now();
      await setDoc('ventas/'+f,{folio:f,suc:a.suc,items:x.items,subtotal:x.subtotal,iva:x.iva,total:x.total,pago:'Apartado',recibido:0,ref:a.folio,apartado:a.folio,cliente:x.cliente,factura:false,turno:turnoAct()?.id||null,por:who(),uid:USER?.id||null,ts:Date.now(),dia:hoy(),estado:'ok'});
      toast('Apartado liquidado: entrega la mercancía');
    }else toast('Abono registrado');
    await setDoc('apartados/'+a.id,x);const txt=apaTexto(x);if(DESK&&LOCAL.autoPrint)printText(txt);
  }]]);
}
function cancelarApa(id){
  if(!needE('ventas'))return;
  const a=S.apa.find(x=>x.id===id);if(!a||!needOp())return;
  dlg('Cancelar apartado '+a.folio,'<p>Las piezas regresan al inventario. Pagado: <b>'+money(a.pagado)+'</b></p><div class="two"><label>Reembolso<input id="acM" type="number" min="0" max="'+a.pagado+'" step="0.01" value="'+a.pagado.toFixed(2)+'"></label><label>Forma'+formaSel('acF')+'</label></div><label>Motivo<input id="acMo"></label>',
  [['Volver','ghost'],['Cancelar apartado','danger',async()=>{
    const m=r2($('#acM').value),mo=$('#acMo').value.trim();if(!mo){toast('Escribe el motivo');return false}
    if(m>0&&$('#acF').value==='Efectivo'&&cfg.requerirTurno&&!turnoAct()){toast('Abre el turno para entregar efectivo');return false}
    for(const i of a.items)await adj(a.suc,i.sku,i.qty,null,{tipo:'Apartado cancelado',ref:a.folio,motivo:mo});
    const x=clean(a);delete x.id;x.estado='cancelado';x.motivo=mo;x.reembolso=m>0?{monto:m,forma:$('#acF').value,turno:turnoAct()?.id||null,ts:Date.now(),por:who()}:null;
    await setDoc('apartados/'+a.id,x);toast('Apartado cancelado')}]]);
}
/* cotizaciones */
function cotizar(){
  if(!needE('vender'))return;
  if(!ticket.length)return;
  const d=cliDesc(tkCli),T=totals(ticket,d);
  dlg('Cotización','<div class="two"><label>Vigencia (días)<input id="ctV" type="number" min="1" value="'+(+cfg.cotizaDias||7)+'"></label><label>Para<input id="ctP" value="'+esc(tkCli?.nombre||'')+'" placeholder="Nombre del cliente"></label></div><label>Notas<input id="ctN" placeholder="Ej. sujeto a existencia, incluye instalación"></label><p>Total <b>'+money(T.total)+'</b></p>',
  [['Cancelar','ghost'],['Guardar cotización','pri',async()=>{
    const f=folio('C');const doc={folio:f,suc:cur,cliente:tkCli?{id:tkCli.id,nombre:tkCli.nombre}:null,para:$('#ctP').value.trim(),items:ticket.map(l=>({sku:l.sku,nombre:l.nombre,qty:l.qty,precio:l.precio,desc:d,pu:r2(l.precio*(1-d/100))})),subtotal:T.base,iva:T.iva,total:T.total,
      notas:$('#ctN').value.trim(),vence:Date.now()+(+$('#ctV').value||7)*864e5,estado:'vigente',por:who(),uid:USER?.id||null,ts:Date.now(),dia:hoy()};
    await setDoc('cotizaciones/'+f,doc);const txt=cotTexto(doc);
    dlg('Cotización '+f,'<pre class="tkt">'+esc(txt)+'</pre>',[...(DESK?[['Imprimir','',()=>{printText(txt);return false}]]:[]),['Copiar','',async()=>{try{await navigator.clipboard.writeText(txt);toast('Copiada')}catch{}return false}],['Vaciar venta','',()=>{ticket=[];tkCli=null;renderTk(true);renderRes()}],['Listo','pri']]);
  }]]);
}
function cotTexto(c){
  return [cfg.negocio,sucName(c.suc),cfg.tel?'Tel. '+cfg.tel:'','COTIZACIÓN '+c.folio,new Date(c.ts).toLocaleString('es-MX'),c.para?'Para: '+c.para:'','Vigente hasta: '+new Date(c.vence).toLocaleDateString('es-MX'),'-'.repeat(32),
    ...c.items.map(i=>i.qty+' x '+i.nombre,).flatMap((x,k)=>[x,'   '+c.items[k].sku+'  '+money(c.items[k].pu)+' c/u  '+money(c.items[k].pu*c.items[k].qty)]),'-'.repeat(32),'Subtotal '+money(c.subtotal),'IVA      '+money(c.iva),'TOTAL    '+money(c.total),c.notas?'Notas: '+c.notas:'','Atendió: '+c.por].filter(Boolean).join('\n');
}
function renderCot(){
  const now=Date.now(),l=S.cot.filter(c=>c.suc===cur).sort((a,b)=>b.ts-a.ts).slice(0,300);
  $('#cotTab').innerHTML='<thead><tr><th>Folio</th><th>Para</th><th class="num">Total</th><th>Vigencia</th><th></th></tr></thead><tbody>'+(l.map(c=>{const venc=c.vence<now;
    return '<tr><td><b>'+esc(c.folio)+'</b><div class="hint">'+fh(c.ts)+' · '+esc(c.por)+'</div></td><td>'+esc(c.para||c.cliente?.nombre||'—')+'</td><td class="num">'+money(c.total)+'</td><td>'+(c.estado==='usada'?'<span class="badge o">Usada</span>':'<span class="badge '+(venc?'b':'g')+'">'+(venc?'Vencida ':'Hasta ')+new Date(c.vence).toLocaleDateString('es-MX')+'</span>')+'</td><td class="row" style="flex-wrap:nowrap"><button class="ghost" data-cov="'+esc(c.id)+'">Ver</button>'+
    (canE('vender')&&canOperate()?'<button data-col="'+esc(c.id)+'">Pasar a venta</button>':'')+(canE('ventas')?'<button class="ghost" data-cod="'+esc(c.id)+'" aria-label="Borrar cotización"><i class="ti ti-trash"></i></button>':'')+'</td></tr>'}).join('')||'<tr><td colspan="5" class="hint">Sin cotizaciones.</td></tr>')+'</tbody>';
}
async function cotAVenta(id){
  const c=S.cot.find(x=>x.id===id);if(!c)return;
  if(ticket.length){toast('Termina o vacía la venta actual primero');return}
  const vig=c.vence>=Date.now();
  ticket=c.items.map(i=>({sku:i.sku,nombre:i.nombre,qty:i.qty,precio:vig?i.precio:precioDe(cur,i.sku),costo:+pmap.get(i.sku)?.costo||0}));
  tkCli=c.cliente&&cmap.get(c.cliente.id)||null;
  const x=clean(c);delete x.id;x.estado='usada';await setDoc('cotizaciones/'+c.id,x);
  location.hash='vender';renderTk(true);toast(vig?'Cotización cargada con sus precios':'Cotización vencida: se usaron los precios actuales');
}
/* facturación externa */
const FSAT={Efectivo:'01',Transferencia:'03','Crédito':'99',Apartado:'99'};
async function datosFac(){
  const a=pdate($('#facDe').value||hoy()).getTime(),b=pdate($('#facA').value||hoy()).getTime()+864e5,suc=$('#facSuc').value;
  const ven=(await range('ventas',a,b)).filter(v=>v.estado!=='cancelada'&&(suc==='TODAS'||v.suc===suc)).sort((x,y)=>x.ts-y.ts);
  return{ven,con:ven.filter(v=>v.factura),glob:ven.filter(v=>!v.factura)};
}
async function renderFac(){
  const fs=$('#facSuc'),v=fs.value||cur;fs.innerHTML=allowedSucs().map(s=>'<option value="'+esc(s.id)+'"'+(s.id===v?' selected':'')+'>'+esc(s.nombre)+'</option>').join('')+(canA('todasSucursales')?'<option value="TODAS"'+(v==='TODAS'?' selected':'')+'>Todas</option>':'');
  if(!$('#facDe').value){$('#facDe').value=hoy();$('#facA').value=hoy()}
  const D=await datosFac(),t=l=>money(l.reduce((s,v)=>s+v.total,0));
  $('#facRes').innerHTML='<div><span>Ventas con factura</span><b>'+D.con.length+'</b><span>'+t(D.con)+'</span></div><div><span>Para factura global</span><b>'+D.glob.length+'</b><span>'+t(D.glob)+'</span></div><div><span>Total del periodo</span><b>'+D.ven.length+'</b><span>'+t(D.ven)+'</span></div>';
  const sinDatos=D.con.filter(v=>{const c=cmap.get(v.cliente?.id);return!c||!c.rfc||!c.cp||!c.regimen});
  $('#facWarn').textContent=sinDatos.length?sinDatos.length+' venta(s) con factura tienen cliente sin RFC, código postal o régimen fiscal: complétalos en Clientes antes de facturar.':'';
}
function filasFac(l,global){
  const head=['Sucursal','Folio venta','Fecha','RFC receptor','Nombre o razón social','Régimen fiscal','CP receptor','Uso CFDI','Forma de pago SAT','Método de pago','Clave producto SAT','Clave unidad SAT','SKU','Descripción','Cantidad','Valor unitario sin IVA','Descuento','Importe sin IVA','IVA','Total concepto'];
  const iv=ivaR(),rows=[head];
  for(const v of l){
    const c=global?null:cmap.get(v.cliente?.id),fp=v.pago==='Tarjeta'?(cfg.formaTarjeta||'04'):FSAT[v.pago]||'99',mp=v.pago==='Crédito'?'PPD':'PUE';
    for(const i of v.items){
      const p=pmap.get(i.sku)||{},bruto=cfg.incluyeIva?i.precio/(1+iv):i.precio,neto=cfg.incluyeIva?(i.pu??i.precio)/(1+iv):(i.pu??i.precio);
      const imp=r2(neto*i.qty),des=r2((bruto-neto)*i.qty);
      rows.push([sucName(v.suc),v.folio,new Date(v.ts).toLocaleString('es-MX'),global?'XAXX010101000':(c?.rfc||''),global?'PUBLICO EN GENERAL':(c?.razon||c?.nombre||v.cliente?.nombre||''),global?'616':(c?.regimen||''),global?'':(c?.cp||''),global?'S01':(c?.usoCfdi||'G03'),fp,mp,p.claveSAT||cfg.claveSAT,p.unidadSAT||cfg.unidadSAT,i.sku,i.nombre,i.qty,r2(bruto).toFixed(2),des.toFixed(2),imp.toFixed(2),r2(imp*iv).toFixed(2),r2(imp*(1+iv)).toFixed(2)]);
    }
  }
  return rows;
}
async function exportFac(global){
  const D=await datosFac(),l=global?D.glob:D.con;if(!l.length){toast('No hay ventas para exportar');return}
  const f=$('#facDe').value.replace(/-/g,'')+'-'+$('#facA').value.replace(/-/g,'');
  await saveText((global?'factura-global_':'ventas-por-facturar_')+$('#facSuc').value+'_'+f+'.csv',toCSV(filasFac(l,global)),'csv');
}
