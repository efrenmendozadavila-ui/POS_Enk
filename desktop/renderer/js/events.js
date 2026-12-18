/* ---------- eventos ---------- */
$('#suc').onchange=e=>{cur=e.target.value;ls.set('suc',cur);const L=trList();trFilter=L.enviar.length?'enviar':L.recibir.length?'recibir':trFilter;renderAll()};
$('#q').oninput=renderRes;
$('#q').onkeydown=e=>{if(e.key==='Enter'){const k=sid(e.target.value);if(pmap.has(k)){if(qty(cur,k)>0||cfg.sinExistencia){addTk(k);e.target.value='';renderRes()}else{toast('Sin existencia aquí');renderRes()}}}};
$('#q2').oninput=renderMx;$('#soloOtras').onchange=renderMx;
$('#q3').oninput=renderInv;$('#bajo').onchange=renderInv;$('#q5').oninput=renderInv;$('#q4').oninput=renderCat;$('#q6').oninput=renderCli;$('#conSaldo').onchange=renderCli;
$('#cobrar').onclick=openPay;$('#limpiar').onclick=()=>{ticket=[];tkCli=null;renderTk(true);renderRes()};
$('#cambiarCli').onclick=()=>{if(tkCli){tkCli=null;renderTk(true);renderRes()}else pickCliente(c=>{tkCli=c;renderTk(true);renderRes()})};
$('#hoyBtn').onclick=ventasHoy;$('#turnoBtn').onclick=()=>turnoAct()?verTurno():abrirTurno();$('#cotizar').onclick=cotizar;$('#apartar').onclick=apartar;
$('#pvF').onclick=e=>{const b=e.target.closest('[data-f]');if(b){pvTab=b.dataset.f;renderPV()}};
$('#pvFecha').value=hoy();$('#pvFecha').onchange=()=>{pvKey='';renderPV()};$('#pvQ').oninput=()=>renderPV();$('#apaVig').onchange=renderApa;
['#facDe','#facA','#facSuc'].forEach(s=>$(s).onchange=renderFac);$('#facCon').onclick=()=>exportFac(false);$('#facGlob').onclick=()=>exportFac(true);$('#mbar').onclick=()=>document.querySelector('.cart').scrollIntoView({behavior:'smooth'});
$('#nuevoTr').onclick=()=>nuevoTr();$('#nuevaEnt').onclick=nuevaEntrada;$('#nuevoCli').onclick=()=>editCliente(null);
$('#trF').onclick=e=>{const b=e.target.closest('[data-f]');if(b){trFilter=b.dataset.f;renderTr()}};
$('#invF').onclick=e=>{const b=e.target.closest('[data-f]');if(b){invFilter=b.dataset.f;renderInv()}};
$('#cFecha').value=hoy();$('#cSuc').onchange=e=>e.target.dataset.set=1;$('#cCalc').onclick=renderCierre;
$('#iaSug').innerHTML=SUG.map(s=>'<button type="button">'+esc(s)+'</button>').join('');
$('#iaSug').onclick=e=>{const b=e.target.closest('button');if(b)preguntar(b.textContent)};
$('#iaForm').onsubmit=e=>{e.preventDefault();if(busy){abortC?.abort();return}const q=$('#iaQ').value;$('#iaQ').value='';preguntar(q)};
$('#iaNew').onclick=()=>{if(busy)abortC?.abort();chat=[];drawChat()};
document.querySelector('#v-configuracion').addEventListener('input',e=>{if(!e.target.closest('#fSuc,#fProv'))cfgDirty=true});
$('#cfgSave').onclick=saveCfg;
$('#fProv').onsubmit=e=>{e.preventDefault();const v=$('#provN').value.trim();if(v&&!provDraft.includes(v)){provDraft.push(v);cfgDirty=true;drawProv()}$('#provN').value='';toast('Guarda la configuración para aplicar')};
$('#provs').onclick=e=>{const i=e.target.closest('[data-pr]')?.dataset.pr;if(i!=null){provDraft.splice(i,1);cfgDirty=true;drawProv()}};
$('#delSample').onclick=()=>{const ps=S.prod.filter(p=>p.ejemplo),cs=S.cli.filter(c=>c.ejemplo);
  dlg('Borrar datos de ejemplo','<p>Se borrarán '+ps.length+' productos de ejemplo con sus existencias y '+cs.length+' clientes de ejemplo. Las sucursales, ventas y configuración se quedan. No se puede deshacer.</p>',[['Cancelar','ghost'],['Borrar','danger',async()=>{
    for(const p of ps){for(const s of S.suc)if(imap.has(s.id+'__'+p.id))await delDoc('inventario/'+s.id+'__'+p.id);await delDoc('productos/'+p.id)}
    for(const c of cs)await delDoc('clientes/'+c.id);toast('Datos de ejemplo borrados')}]])};

document.addEventListener('click',e=>{
  const t=e.target.closest('button,a');if(!t)return;const d=t.dataset;
  if(d.add)addTk(d.add);
  else if(d.cat!=null){catSel=d.cat;renderRes()}
  else if(d.met){PAY.met=d.met;drawPay()}
  else if(d.qk){PAY.rec=String(d.qk);drawPay()}
  else if(d.kp)payKey(d.kp);
  else if(d.lu){lkSel=d.lu;pinBuf='';drawLock()}
  else if(d.pk)pinKey(d.pk);
  else if(d.lx!=null){lkSel=null;pinBuf='';drawLock()}
  else if(d.eu)editUsr(d.eu);
  else if(d.dpf)borrarPerf(d.dpf);
  else if(d.st!=null){drawSetup.t=d.st;drawSetup()}
  else if(d.si!=null)importarPaquete();
  else if(d.sx==='sucursal')exportarPaquete({tipo:'sucursal'});
  else if(d.sx==='matriz')exportarPaquete({tipo:'matriz',destino:$('#sxD').value});
  else if(d.trx)exportarPaquete({tipo:'traspaso',ids:[d.trx]});
  else if(d.dv)devolver(d.dv);
  else if(d.dvv){const x=S.dev.find(y=>y.id===d.dvv);if(x){const txt=devTexto(x);dlg('Comprobante '+x.folio,'<pre class="tkt">'+esc(txt)+'</pre>',[...(DESK?[['Imprimir','',()=>{printText(txt);return false}]]:[]),['Listo','pri']])}}
  else if(d.dvg)garantiaSeg(d.dvg);
  else if(d.apv){const x=S.apa.find(y=>y.id===d.apv);if(x){const txt=apaTexto(x);dlg('Apartado '+x.folio,'<pre class="tkt">'+esc(txt)+'</pre>',[...(DESK?[['Imprimir','',()=>{printText(txt);return false}]]:[]),['Listo','pri']])}}
  else if(d.apb)abonoApa(d.apb);
  else if(d.apc)cancelarApa(d.apc);
  else if(d.cov){const x=S.cot.find(y=>y.id===d.cov);if(x){const txt=cotTexto(x);dlg('Cotización '+x.folio,'<pre class="tkt">'+esc(txt)+'</pre>',[...(DESK?[['Imprimir','',()=>{printText(txt);return false}]]:[]),['Copiar','',async()=>{try{await navigator.clipboard.writeText(txt);toast('Copiada')}catch{}return false}],['Listo','pri']])}}
  else if(d.col)cotAVenta(d.col);
  else if(d.cod){const x=S.cot.find(y=>y.id===d.cod);if(x)dlg('Borrar cotización','<p>Se borrará la cotización '+esc(x.folio)+'.</p>',[['Cancelar','ghost'],['Borrar','danger',async()=>{await delDoc('cotizaciones/'+x.id);toast('Cotización borrada')}]])}
  else if(d.pedir)pedir(d.pedir,1);
  else if(d.falt!=null){e.preventDefault();const l=ticket[d.falt];pedir(l.sku,l.qty-qty(cur,l.sku))}
  else if(d.inc!=null){ticket[d.inc].qty++;renderTk(true)}
  else if(d.dec!=null){ticket[d.dec].qty=Math.max(1,ticket[d.dec].qty-1);renderTk(true)}
  else if(d.rm!=null){ticket.splice(d.rm,1);renderTk(true)}
  else if(d.vt){const v=S.ven.find(x=>x.id===d.vt);if(v)showTicket(v)}
  else if(d.vc)cancelVenta(d.vc);
  else if(d.env)enviar(d.env);else if(d.rec)recibir(d.rec);else if(d.canc)cancelar(d.canc);else if(d.rech)cancelar(d.rech,true);
  else if(d.aj)ajustar(d.aj);else if(d.kx)kardex(d.kx);
  else if(d.sg){const p=pmap.get(d.sg);nuevoTr({origen:d.so,destino:cur,items:[{sku:p.id,nombre:p.nombre,qty:+d.sn}]})}
  else if(d.cs){cliSel=d.cs;renderCli()}
  else if(d.ecli)editCliente(d.ecli);else if(d.abo)abonar(d.abo);
  else if(d.vcli){tkCli=cmap.get(d.vcli);location.hash='vender';renderTk(true)}
  else if(d.cv){const c=S.cie.find(x=>x.id===d.cv);if(c)dlg(TNAME[c.tipo]||'Cierre','<pre class="tkt">'+esc(c.texto)+'</pre>',[['Copiar','',async()=>{try{await navigator.clipboard.writeText(c.texto);toast('Copiado')}catch{}return false}],['Cerrar','pri']])}
  else if(d.es){const s=smap.get(d.es);$('#sCod').value=s.id;$('#sNom').value=s.nombre;$('#sDir').value=s.dir||'';$('#sNom').focus()}
  else if(d.ep){const p=pmap.get(d.ep);location.hash='catalogo';$('#fpTit').textContent='Editar '+p.sku;$('#pSku').value=p.sku;$('#pNom').value=p.nombre||'';$('#pMarca').value=p.marca||'';$('#pCat').value=p.cat||'';$('#pComp').value=p.compat||'';$('#pPre').value=p.precio||'';$('#pCos').value=p.costo||'';$('#pSat').value=p.claveSAT||'';$('#pUni').value=p.unidadSAT||'';renderCat();$('#pProv').value=p.prov||'';drawPrecios(p.id);$('#pSku').scrollIntoView({block:'center'})}
  else if(d.dp){const p=pmap.get(d.dp);dlg('Borrar producto','<p>Se borrará <b>'+esc(p.nombre)+'</b> ('+esc(p.sku)+') y sus existencias en todas las sucursales. No se puede deshacer.</p>',[['Cancelar','ghost'],['Borrar','danger',async()=>{for(const s of S.suc)if(imap.has(s.id+'__'+p.id))await delDoc('inventario/'+s.id+'__'+p.id);await delDoc('productos/'+p.id);toast('Producto borrado')}]])}
});
$('#payGo').onclick=cobrar;$('#payX').onclick=closePay;$('#okNew').onclick=closePay;
$('#okTk').onclick=()=>{const v=PAY?.venta;closePay();if(v)showTicket(v)};
$('#okCopy').onclick=async()=>{const v=PAY?.venta;if(!v)return;try{await navigator.clipboard.writeText(ticketText(v));toast('Ticket copiado')}catch{toast('No se pudo copiar')}};
$('#pay').addEventListener('close',()=>{PAY=null});
$('#lockBtn').onclick=showLock;$('#lockTop').onclick=showLock;
$('#nuevoUsr').onclick=()=>editUsr(null);$('#nuevoPerf').onclick=nuevoPerf;$('#savePerf').onclick=savePerf;
$('#perfs').addEventListener('change',e=>{const k=e.target.dataset.pm;if(!k)return;const[pid,grp,key]=k.split('|');perfDraft=perfDraft||JSON.parse(JSON.stringify(PERF));perfDraft[pid][grp][key]=e.target.tagName==='SELECT'?e.target.value:e.target.checked;if(e.target.tagName==='SELECT')e.target.className='nv nv-'+e.target.value;$('#savePerf').disabled=false});
$('#saveLock').onclick=async()=>{const m=Math.max(0,Math.min(240,Math.round(+$('#lockMin').value||0)));const g=S.cfgd.find(d=>d.id==='general');const o=g?clean(g):{...cfg};delete o.id;o.bloqueoMin=m;try{await setDoc('config/general',o);toast('Bloqueo guardado')}catch{toast('No se pudo guardar')}};
addEventListener('keydown',e=>{
  if(!$('#lock').hidden){if(lkSel){if(/^\d$/.test(e.key))pinKey(e.key);else if(e.key==='Backspace')pinKey('⌫');else if(e.key==='Escape'){lkSel=null;pinBuf='';drawLock()}}return}
  if($('#pay').open){const inRef=document.activeElement===$('#payRef');
    if(!inRef&&/^[\d.]$/.test(e.key)){payKey(e.key);e.preventDefault()}
    else if(!inRef&&e.key==='Backspace'){payKey('⌫');e.preventDefault()}
    else if(e.key==='Enter'){e.preventDefault();if(!$('#payOk').hidden)closePay();else if(!$('#payGo').disabled)cobrar()}
    return}
  if($('#dlg').open)return;
  if(e.key==='F2'){e.preventDefault();if(canM('vender')){if(view!=='vender')location.hash='vender';setTimeout(()=>{$('#q').focus();$('#q').select()},0)}}
  else if(e.key==='F4'||e.key==='F9'){e.preventDefault();if(view==='vender')openPay()}
});
['pointerdown','keydown'].forEach(x=>addEventListener(x,touch,{capture:true,passive:true}));
setInterval(()=>{if(USER&&+cfg.bloqueoMin>0&&Date.now()-lastAct>cfg.bloqueoMin*60000)showLock()},15000);
function tryAuto(){
  if(USER)return;const uid=ls.get('uid',''),act=+ls.get('act',0),u=S.usr.find(x=>x.id===uid&&x.activo!==false&&puedeAqui(x));
  if(u&&(+cfg.bloqueoMin===0||Date.now()-act<cfg.bloqueoMin*60000))login(u);else drawLock();
}

$('#fSuc').onsubmit=async e=>{e.preventDefault();const id=sid($('#sCod').value),n=$('#sNom').value.trim();if(!id||!n)return;try{await setDoc('sucursales/'+id,{nombre:n,dir:$('#sDir').value.trim()});if(!cur){cur=id;ls.set('suc',id)}e.target.reset();toast('Sucursal guardada')}catch{toast('No se pudo guardar')}};
$('#fProd').onsubmit=async e=>{e.preventDefault();const sku=$('#pSku').value.trim(),id=sid(sku);if(!id)return;
  const prev=pmap.get(id);
  try{await setDoc('productos/'+id,{sku,nombre:$('#pNom').value.trim(),marca:$('#pMarca').value.trim(),cat:$('#pCat').value.trim(),compat:$('#pComp').value.trim(),precio:num($('#pPre').value),costo:num($('#pCos').value),prov:$('#pProv').value,claveSAT:$('#pSat').value.trim(),unidadSAT:$('#pUni').value.trim().toUpperCase(),...(prev?.ejemplo?{ejemplo:true}:{})});await savePrecios(id);e.target.reset();drawPrecios(null);$('#fpTit').textContent='Nuevo producto';toast('Producto guardado')}catch{toast('No se pudo guardar')}};
$('#pNew').onclick=()=>{$('#fProd').reset();$('#fpTit').textContent='Nuevo producto';drawPrecios(null)};
const readFile=(inp,ta)=>{$(inp).onchange=async e=>{const f=e.target.files[0];if(f)$(ta).value=await f.text()}};
readFile('#fileP','#csvP');readFile('#fileI','#csvI');
$('#impP').onclick=async e=>{const rows=csv($('#csvP').value),b=e.target;if(!rows.length)return;b.disabled=true;let n=0;
  try{for(const r of rows){const id=sid(r[0]);if(!id)continue;await setDoc('productos/'+id,{sku:r[0],nombre:r[1]||r[0],marca:r[2]||'',cat:r[3]||'',precio:num(r[4]),costo:num(r[5]),compat:r[6]||''});n++;if(n%20===0)$('#impMsg').textContent='Importando… '+n+' de '+rows.length}
  $('#impMsg').textContent=n+' productos importados.';$('#csvP').value=''}catch{$('#impMsg').textContent='Se detuvo en el renglón '+(n+1)+'. '+n+' importados.'}b.disabled=false};
$('#impI').onclick=async e=>{const rows=csv($('#csvI').value),b=e.target;if(!rows.length)return;b.disabled=true;let n=0,skip=[];
  try{for(const r of rows){const k=sid(r[0]),s=sid(r[1]);if(!pmap.has(k)||!smap.has(s)){skip.push(r[0]+'/'+r[1]);continue}await adj(s,k,0,{qty:num(r[2]),min:r[3]!==undefined&&r[3]!==''?num(r[3]):null},{tipo:'Importación',ref:'CSV'});n++;if(n%20===0)$('#impMsg').textContent='Importando… '+n}
  $('#impMsg').textContent=n+' existencias actualizadas.'+(skip.length?' Omitidas (SKU o sucursal no existe): '+skip.slice(0,10).join(', ')+(skip.length>10?'…':''):'');$('#csvI').value=''}catch{$('#impMsg').textContent='Se detuvo tras '+n+' renglones.'}b.disabled=false};

