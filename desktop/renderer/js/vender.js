/* ---------- vender ---------- */
let catSel='';
function renderCats(){
  const cats=[...new Set(S.prod.map(p=>p.cat||'Sin categoría'))].sort((a,b)=>a.localeCompare(b));
  if(catSel&&!cats.includes(catSel))catSel='';
  $('#cats').innerHTML=['',...cats].map(c=>'<button type="button" data-cat="'+esc(c)+'" aria-pressed="'+(c===catSel)+'">'+(c?esc(c):'Todo')+'</button>').join('');
}
function renderRes(){
  const q=$('#q').value,el=$('#res'),emp=$('#empty');
  if(!S.suc.length||!S.prod.length){emp.hidden=false;emp.innerHTML=loaded?'<h3>Empecemos</h3><p class="hint">'+(!S.suc.length?'Da de alta tus sucursales en <a href="#configuracion">Configuración</a>':'Agrega tus productos en <a href="#catalogo">Catálogo</a>')+', o importa tu CSV.</p>':'<p class="hint">Cargando datos…</p>'}else emp.hidden=true;
  renderCats();
  let list=q.trim()?find(q,80):[...S.prod].sort((a,b)=>String(a.nombre).localeCompare(b.nombre));
  if(catSel)list=list.filter(p=>(p.cat||'Sin categoría')===catSel);
  list=list.slice(0,60);
  if(!list.length){el.innerHTML=S.prod.length?'<div class="emptyg"><i class="ti ti-search-off"></i>Sin resultados'+(q.trim()?' para "'+esc(q)+'"':'')+'</div>':'';return}
  const d=cliDesc(tkCli);
  el.innerHTML=list.map(p=>{
    const h=qty(cur,p.id),o=others(p.id),ot=o.reduce((a,x)=>a+x.q,0),tr=transit(cur,p.id),can=h>0||cfg.sinExistencia,inT=ticket.find(l=>l.sku===p.id)?.qty;
    const inner='<span class="ct">'+esc([p.marca,p.cat].filter(Boolean).join(' · '))+'</span><span class="nm">'+esc(p.nombre)+'</span><span class="sk">'+esc(p.sku)+(p.compat?' · '+esc(p.compat):'')+'</span>'+
      '<span class="pr">'+money(precioDe(cur,p.id)*(1-d/100))+(d?'<s>'+money(precioDe(cur,p.id))+'</s>':'')+'</span>'+
      '<span class="st"><span class="badge '+(h>0?'o':'b')+'">Aquí '+h+'</span>'+(ot?'<span class="badge g">Otras '+ot+'</span>':'')+(tr?'<span class="badge w">Tránsito '+tr+'</span>':'')+'</span>';
    if(can)return '<button type="button" class="tile" data-add="'+esc(p.id)+'" aria-label="Agregar '+esc(p.nombre)+'">'+inner+(inT?'<span class="qn">'+inT+'</span>':'<span class="add"><i class="ti ti-plus"></i></span>')+'</button>';
    return '<div class="tile out">'+inner+(o.length&&canE('traspasos')?'<button type="button" data-pedir="'+esc(p.id)+'"><i class="ti ti-truck-delivery" aria-hidden="true"></i> Pedir a '+esc(o[0].s.nombre)+'</button>':'<span class="hint" style="font-size:12px">Sin existencia en sucursales</span>')+'</div>';
  }).join('');
}
function addTk(k,n=1){
  const p=pmap.get(k);if(!p)return;
  const l=ticket.find(x=>x.sku===k);
  if(l)l.qty+=n;else ticket.push({sku:k,nombre:p.nombre,precio:precioDe(cur,k),costo:+p.costo||0,qty:n});
  renderTk(true);renderRes();
}
function totals(lines,d){
  const sum=lines.reduce((a,l)=>a+r2(l.precio*(1-d/100))*l.qty,0),iv=ivaR();
  const total=cfg.incluyeIva?r2(sum):r2(sum*(1+iv)),base=cfg.incluyeIva?r2(sum/(1+iv)):r2(sum);
  return {total,base,iva:r2(total-base)};
}
function renderTk(force){
  const box=$('#tk');
  if(!force&&box.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
  if(tkCli&&cmap.has(tkCli.id))tkCli=cmap.get(tkCli.id);
  const d=cliDesc(tkCli);
  $('#tkCli').innerHTML=tkCli?'<i class="ti ti-user" aria-hidden="true"></i> <b>'+esc(tkCli.nombre)+'</b> <span class="badge">'+esc(TIPOS[tkCli.tipo]||'Público')+(d?' −'+d+'%':'')+'</span>'+(+tkCli.saldo?' <span class="badge w">Debe '+money(tkCli.saldo)+'</span>':''):'<span class="hint"><i class="ti ti-user" aria-hidden="true"></i> Público general</span>';
  $('#cambiarCli').textContent=tkCli?'Quitar':'Asignar';
  box.innerHTML=ticket.length?ticket.map((l,i)=>{const h=qty(cur,l.sku),o=others(l.sku),pu=r2(l.precio*(1-d/100));
    return '<div class="tl"><div><b>'+esc(l.nombre)+'</b><div class="hint" style="font-size:13px">'+esc(l.sku)+' · '+money(pu)+' c/u'+(d?' · −'+d+'%':'')+'</div></div><div class="num"><b>'+money(pu*l.qty)+'</b></div>'+
    '<div class="q"><button type="button" data-dec="'+i+'" aria-label="Quitar una pieza">−</button><span aria-label="Cantidad">'+l.qty+'</span><button type="button" data-inc="'+i+'" aria-label="Agregar una pieza">+</button></div><div><button type="button" class="rm" data-rm="'+i+'" aria-label="Quitar '+esc(l.nombre)+'"><i class="ti ti-trash"></i></button></div>'+
    (l.qty>h?'<div class="warn"><i class="ti ti-alert-triangle" aria-hidden="true"></i> Solo hay '+h+' aquí.'+(cfg.sinExistencia?' Se venderá en negativo.':'')+(o.length&&canE('traspasos')?' <a href="#" data-falt="'+i+'">Pedir '+(l.qty-h)+' a '+esc(o[0].s.nombre)+'</a>':'')+'</div>':'')+'</div>'}).join(''):'<div class="tkempty"><i class="ti ti-shopping-cart"></i>Toca un producto o escanea su código para empezar.</div>';
  const T=totals(ticket,d),n=ticket.reduce((a,l)=>a+l.qty,0);
  $('#tot').innerHTML='<span class="hint">'+n+' pieza'+(n===1?'':'s')+' · subtotal</span><span>'+money(T.base)+'</span><span class="hint">IVA '+(+cfg.iva)+'%</span><span>'+money(T.iva)+'</span><span style="align-self:end">Total</span><span class="g">'+money(T.total)+'</span>';
  const bad=!cfg.sinExistencia&&ticket.some(l=>l.qty>qty(cur,l.sku));
  const tu=turnoAct(),sinTurno=cfg.requerirTurno&&!tu,ajena=!canOperate(),ro=!canE('vender');
  $('#cobrar').disabled=!ticket.length||bad||!cur||!USER||sinTurno||ajena||ro;
  $('#apartar').disabled=$('#cotizar').disabled=!ticket.length||!USER||ajena||ro;$('#apartar').hidden=!canA('apartados');
  $('#turnoBtn').innerHTML=tu?'<i class="ti ti-clock-play" aria-hidden="true"></i> Turno de '+esc(String(tu.usuario||'').split(' ')[0])+' · '+new Date(tu.abre).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'}):'<i class="ti ti-clock-plus" aria-hidden="true"></i> Abrir turno';
  $('#turnoBtn').classList.toggle('pri',!tu&&cfg.requerirTurno);$('#turnoBtn').hidden=ajena;
  $('#turnoBtn').hidden=ajena||ro;
  $('#tkMsg').textContent=ro?'Tu perfil solo puede consultar productos y precios.':ajena?'Estás viendo '+sucName(cur)+'; solo puedes vender en '+sucName(INST.suc)+'.':sinTurno?'Abre el turno para empezar a cobrar.':'';
  $('#cobrar').firstElementChild.textContent=ticket.length?'Cobrar '+money(T.total):'Cobrar';
  $('#mbar').hidden=!ticket.length||view!=='vender';$('#mbarL').textContent='Ver venta · '+n+' pz';$('#mbarT').textContent=money(T.total);
  try{window.claude?.hot?.snapshot?.(()=>({ticket,cli:tkCli?.id||null}))}catch{}
}

/* ---------- cobro ---------- */
const MICON={Efectivo:'cash','Tarjeta':'credit-card',Transferencia:'building-bank','Crédito':'notebook'};
let PAY=null;
const metodos=()=>Object.keys(DEF.pagos).filter(k=>cfg.pagos[k]&&(k!=='Crédito'||(tkCli&&+tkCli.limite>0&&canA('ventaCredito'))));
function openPay(){
  if(!canE('vender'))return;
  if($('#cobrar').disabled)return;
  const T=totals(ticket,cliDesc(tkCli)),m=metodos();
  if(!m.length){toast('No hay formas de pago activas en Configuración');return}
  PAY={T,met:m[0],rec:'',ref:'',busy:false,venta:null};
  $('#payForm').hidden=false;$('#payOk').hidden=true;$('#payRef').value='';$('#payFac').checked=false;$('#payFacL').hidden=!tkCli;
  drawPay();$('#pay').showModal();
}
function drawPay(){
  const P=PAY,T=P.T;
  $('#payTot').textContent=money(T.total);
  $('#payCli').textContent=(tkCli?tkCli.nombre+' · ':'')+ticket.reduce((a,l)=>a+l.qty,0)+' piezas · IVA '+money(T.iva);
  $('#payMet').innerHTML=metodos().map(k=>'<button type="button" data-met="'+k+'" aria-pressed="'+(k===P.met)+'"><i class="ti ti-'+MICON[k]+'" aria-hidden="true"></i>'+k+'</button>').join('');
  const cash=P.met==='Efectivo';
  $('#payCash').hidden=!cash;$('#payOther').hidden=cash;
  $('#payTit').textContent=cash?'Efectivo recibido':P.met==='Crédito'?'Venta a crédito':'Pago con '+P.met.toLowerCase();
  const rec=+P.rec||0;$('#payRec').textContent=money(rec);
  const opts=[T.total,Math.ceil(T.total/50)*50,Math.ceil(T.total/100)*100,Math.ceil(T.total/500)*500,Math.ceil(T.total/1000)*1000];
  $('#payQuick').innerHTML=[...new Set(opts.map(r2))].slice(0,4).map((v,i)=>'<button type="button" data-qk="'+v+'">'+(i===0?'Exacto':money(v).replace('.00',''))+'</button>').join('');
  $('#payKp').innerHTML=['1','2','3','4','5','6','7','8','9','.','0','⌫'].map(k=>'<button type="button" data-kp="'+k+'" aria-label="'+(k==='⌫'?'Borrar':k)+'">'+(k==='⌫'?'<i class="ti ti-backspace"></i>':k)+'</button>').join('');
  let msg='',ok=true,chg='';
  if(cash){if(rec>=T.total)chg='<span>Cambio</span><b>'+money(rec-T.total)+'</b>';else if(rec>0){chg='<span>Faltan</span><b style="color:var(--bad)">'+money(T.total-rec)+'</b>';ok=false}}
  if(P.met==='Crédito'){const disp=(+tkCli.limite||0)-(+tkCli.saldo||0);chg='<span>Crédito disponible</span><b>'+money(disp)+'</b>';if(T.total>disp){msg='La venta excede el crédito disponible del cliente.';ok=false}}
  $('#payChg').innerHTML=chg;$('#payMsg').textContent=msg;
  $('#payGo').disabled=!ok||P.busy;
  $('#payGo').textContent=P.busy?'Guardando…':'Cobrar '+money(T.total)+(cash&&rec>T.total?' · cambio '+money(rec-T.total):'');
}
function payKey(k){
  if(!PAY||PAY.met!=='Efectivo'||$('#payOk').hidden===false)return;
  let r=PAY.rec;
  if(k==='⌫')r=r.slice(0,-1);else if(k==='.'){if(!r.includes('.'))r=(r||'0')+'.'}else{if(/\.\d\d$/.test(r)||r.replace('.','').length>=8)return;r=(r==='0'?'':r)+k}
  PAY.rec=r;drawPay();
}
async function cobrar(){
  if(!PAY||PAY.busy)return;
  const d=cliDesc(tkCli),T=totals(ticket,d),f=folio('V'),pago=PAY.met,rec=pago==='Efectivo'?(+PAY.rec||T.total):0;
  if(pago==='Efectivo'&&rec<T.total)return;
  PAY.busy=true;drawPay();
  const v={folio:f,suc:cur,items:ticket.map(l=>({sku:l.sku,nombre:l.nombre,qty:l.qty,precio:l.precio,desc:d,pu:r2(l.precio*(1-d/100)),costo:+pmap.get(l.sku)?.costo||l.costo||0})),subtotal:T.base,iva:T.iva,total:T.total,pago,recibido:rec,ref:$('#payRef').value.trim(),cliente:tkCli?{id:tkCli.id,nombre:tkCli.nombre}:null,factura:!!(tkCli&&$('#payFac').checked),turno:turnoAct()?.id||null,por:who(),uid:USER?.id||null,ts:Date.now(),dia:hoy(),estado:'ok'};
  try{
    for(const l of ticket)await adj(cur,l.sku,-l.qty);
    if(pago==='Crédito'&&tkCli)await adjSaldo(tkCli.id,T.total);
    await setDoc('ventas/'+f,v);
    PAY.venta=v;ticket=[];tkCli=null;renderTk(true);renderRes();
    $('#payForm').hidden=true;$('#payOk').hidden=false;
    $('#okLbl').textContent=pago==='Efectivo'?'Cambio':pago==='Crédito'?'Cargado a crédito':'Pagado con '+pago.toLowerCase();
    $('#okAmt').textContent=money(pago==='Efectivo'?rec-v.total:v.total);
    $('#okFol').textContent='Folio '+f;$('#okNew').focus();
    if(DESK&&LOCAL.autoPrint)printText(ticketText(v));
  }catch(e){PAY.busy=false;drawPay();toast('No se pudo guardar la venta. Revisa tu conexión.')}
}
function closePay(){$('#pay').close();PAY=null;$('#q').focus({preventScroll:true})}
function ticketText(v){
  const L=[cfg.negocio,cfg.rfc?'RFC '+cfg.rfc:'',sucName(v.suc),smap.get(v.suc)?.dir||cfg.dir,cfg.tel?'Tel. '+cfg.tel:'','Folio '+v.folio,new Date(v.ts).toLocaleString('es-MX'),'Atendió: '+v.por,v.cliente?'Cliente: '+v.cliente.nombre:'',v.factura?'Requiere factura':'','-'.repeat(32)].filter(Boolean);
  v.items.forEach(i=>L.push(i.qty+' x '+i.nombre,'   '+i.sku+(i.desc?'  −'+i.desc+'%':'')+'   '+money((i.pu??i.precio)*i.qty)));
  L.push('-'.repeat(32),'Subtotal '+money(v.subtotal??v.total/1.16),'IVA      '+money(v.iva??v.total-v.total/1.16),'TOTAL    '+money(v.total),'Pago: '+v.pago+(v.ref?' · ref '+v.ref:''));
  if(v.pago==='Efectivo'&&v.recibido)L.push('Recibido '+money(v.recibido),'Cambio   '+money(v.recibido-v.total));
  if(v.estado==='cancelada')L.push('*** VENTA CANCELADA ***');
  if(cfg.pie)L.push('',cfg.pie);
  return L.join('\n');
}
function showTicket(v){
  const txt=ticketText(v);
  dlg(v.estado==='cancelada'?'Venta cancelada':'Venta '+v.folio,'<pre class="tkt">'+esc(txt)+'</pre>',[...(DESK?[['Imprimir','',()=>{printText(txt);return false}]]:[]),['Copiar','',async()=>{try{await navigator.clipboard.writeText(txt);toast('Ticket copiado')}catch{toast('No se pudo copiar')}return false}],['Listo','pri']]);
}
function cancelVenta(id){
  if(!needE('ventas'))return;
  if(!needOp())return;
  if(!canA('cancelarVenta')){toast('Tu perfil no puede cancelar ventas');return}
  const v=S.ven.find(x=>x.id===id);if(!v||v.estado==='cancelada')return;
  if(Date.now()-v.ts>(+cfg.horasCancel||0)*3600e3){toast('Pasó el plazo para cancelar ('+cfg.horasCancel+' h)');return}
  dlg('Cancelar venta '+v.folio,'<p>Regresa '+v.items.reduce((a,i)=>a+i.qty,0)+' piezas al inventario de '+esc(sucName(v.suc))+(v.pago==='Crédito'?' y descuenta '+money(v.total)+' del saldo del cliente':'')+'.</p><label>Motivo<input id="mot" required placeholder="Ej. cliente devolvió la pieza"></label>',[['Volver','ghost'],['Cancelar venta','danger',async()=>{
    const m=$('#mot').value.trim();if(!m){toast('Escribe el motivo');return false}
    for(const i of v.items)await adj(v.suc,i.sku,i.qty,null,{tipo:'Venta cancelada',ref:v.folio,motivo:m});
    if(v.pago==='Crédito'&&v.cliente)await adjSaldo(v.cliente.id,-v.total);
    const c=clean(v);delete c.id;await setDoc('ventas/'+v.id,{...c,estado:'cancelada',cancel:{motivo:m,por:who(),ts:Date.now()}});toast('Venta cancelada')}]]);
}
function renderCut(){}
function ventasHoy(){
  const d=hoy(),vs=S.ven.filter(v=>v.suc===cur&&v.dia===d).sort((a,b)=>b.ts-a.ts),ok=vs.filter(v=>v.estado!=='cancelada');
  const by=m=>ok.filter(v=>v.pago===m).reduce((a,v)=>a+v.total,0),cc=canA('cancelarVenta');
  dlg('Ventas de hoy · '+sucName(cur),'<div class="cut">'+['Efectivo','Tarjeta','Transferencia'].map(n=>'<div><span class="hint">'+n+'</span><b>'+money(by(n))+'</b></div>').join('')+'<div style="grid-column:1/-1"><span class="hint">'+ok.length+' ventas'+(by('Crédito')?' · crédito '+money(by('Crédito')):'')+' · total</span><b>'+money(ok.reduce((a,v)=>a+v.total,0))+'</b></div></div>'+
    (vs.length?'<table><tbody>'+vs.map(v=>'<tr><td>'+esc(v.folio)+(v.estado==='cancelada'?' <span class="badge b">Cancelada</span>':'')+'<div class="hint">'+fh(v.ts)+' · '+esc(v.por)+(v.cliente?' · '+esc(v.cliente.nombre):'')+'</div></td><td class="num">'+money(v.total)+'<div class="hint">'+esc(v.pago)+'</div></td><td class="row" style="flex-wrap:nowrap"><button class="ghost" data-vt="'+esc(v.id)+'">Ver</button>'+(cc&&canE('ventas')&&v.estado!=='cancelada'?'<button class="danger" data-vc="'+esc(v.id)+'">Cancelar</button>':'')+'</td></tr>').join('')+'</tbody></table>':'<p class="hint">Aún no hay ventas hoy.</p>'),[['Cerrar','pri']]);
}
function pickCliente(onPick){
  dlg('Asignar cliente','<label>Buscar<input id="pcQ" type="search" placeholder="Nombre, teléfono o RFC" autocomplete="off"></label><ul class="pick" id="pcL"></ul>',[...(canE('clientes')?[['Nuevo cliente','',()=>{editCliente(null,c=>onPick(c));return false}]]:[]),['Cerrar','ghost']]);
  const draw=()=>{const q=norm($('#pcQ').value);$('#pcL').innerHTML=S.cli.filter(c=>!q||norm([c.nombre,c.tel,c.rfc].join(' ')).includes(q)).slice(0,12).map(c=>'<li><button type="button" data-pc="'+esc(c.id)+'"><span>'+esc(c.nombre)+' <span class="hint">'+esc(TIPOS[c.tipo]||'')+'</span></span><span class="hint">'+(+c.saldo?'Debe '+money(c.saldo):esc(c.tel||''))+'</span></button></li>').join('')||'<li class="hint">Sin coincidencias.</li>'};
  $('#pcQ').oninput=draw;draw();$('#pcQ').focus();
  $('#pcL').onclick=e=>{const b=e.target.closest('[data-pc]');if(b){onPick(cmap.get(b.dataset.pc));$('#dlg').close()}};
}
