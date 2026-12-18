/* ---------- turnos y corte de caja ---------- */
async function turnoDatos(t){
  const a=t.abre,b=t.cierra||Date.now()+1;
  const [ven,abo,apa,dev]=await Promise.all([range('ventas',a,b),range('abonos',a,b),range('apartados',0,b),range('devoluciones',a,b)]);
  const V=ven.filter(v=>v.turno===t.id&&v.estado!=='cancelada'),A=abo.filter(x=>x.turno===t.id),D=dev.filter(x=>x.turno===t.id&&x.reembolso);
  const P=apa.flatMap(x=>(x.pagos||[]).filter(p=>p.turno===t.id).map(p=>({...p,folio:x.folio})));
  const APr=apa.flatMap(x=>(x.reembolso&&x.reembolso.turno===t.id)?[x.reembolso]:[]);
  const sum=(l,f)=>r2(l.reduce((s,x)=>s+(+f(x)||0),0));
  const pago={};V.forEach(v=>pago[v.pago]=r2((pago[v.pago]||0)+v.total));
  const movs=t.movs||[];
  const ef={ventas:sum(V.filter(v=>v.pago==='Efectivo'),v=>v.total),abonos:sum(A.filter(x=>x.pago==='Efectivo'),x=>x.monto),apartados:sum(P.filter(p=>p.forma==='Efectivo'),p=>p.monto),
    depositos:sum(movs.filter(m=>m.tipo==='deposito'),m=>m.monto),retiros:sum(movs.filter(m=>m.tipo==='retiro'),m=>m.monto),
    devoluciones:sum(D.filter(x=>x.reembolso.forma==='Efectivo'),x=>x.reembolso.monto)+sum(APr.filter(x=>x.forma==='Efectivo'),x=>x.monto)};
  const esperado=r2((+t.fondo||0)+ef.ventas+ef.abonos+ef.apartados+ef.depositos-ef.retiros-ef.devoluciones);
  return{V,A,P,D,pago,ef,esperado,total:sum(V,v=>v.total),tickets:V.length};
}
function turnoTexto(t,R){
  const L=[cfg.negocio,'Corte de turno · '+sucName(t.suc),'Abrió: '+t.usuario+' · '+new Date(t.abre).toLocaleString('es-MX'),t.cierra?'Cerró: '+(t.cerroPor||'')+' · '+new Date(t.cierra).toLocaleString('es-MX'):'Turno abierto','-'.repeat(32),
    'Ventas: '+R.tickets+' · '+money(R.total),...Object.entries(R.pago).map(([k,v])=>'  '+k+': '+money(v)),'-'.repeat(32),'EFECTIVO EN CAJA',
    'Fondo inicial    '+money(t.fondo),'Ventas efectivo  '+money(R.ef.ventas),'Abonos efectivo  '+money(R.ef.abonos),'Apartados efvo.  '+money(R.ef.apartados),'Depósitos        '+money(R.ef.depositos),'Retiros         -'+money(R.ef.retiros),'Devoluciones    -'+money(R.ef.devoluciones),'Esperado         '+money(R.esperado)];
  if(t.arqueo&&t.arqueo.contado!=null)L.push('Contado          '+money(t.arqueo.contado),'Diferencia       '+money(t.arqueo.dif));
  (t.movs||[]).forEach(m=>L.push((m.tipo==='retiro'?'Retiro ':'Depósito ')+money(m.monto)+' · '+m.motivo+' · '+m.por));
  return L.join('\n');
}
function abrirTurno(){
  if(!needE('vender'))return;
  if(!needOp())return;
  if(turnoAct()){verTurno();return}
  dlg('Abrir turno · '+sucName(cur),'<p class="hint">Cuenta el efectivo con el que empiezas. Las ventas, abonos y devoluciones de este turno se suman a su corte.</p><label>Fondo inicial<input id="tfF" type="number" min="0" step="0.01" value="'+(+cfg.fondo||0)+'"></label>',
  [['Cancelar','ghost'],['Abrir turno','pri',async()=>{
    if(turnoAct()){toast('Ya hay un turno abierto');return}
    const id=folio('T');await setDoc('turnos/'+id,{folio:id,suc:cur,caja:'1',uid:USER?.id||null,usuario:who(),abre:Date.now(),ts:Date.now(),fondo:r2($('#tfF').value),movs:[],estado:'abierto',dia:hoy()});
    toast('Turno abierto');setTimeout(()=>$('#q')?.focus(),50)}]]);
}
async function verTurno(){
  const t=turnoAct();if(!t){abrirTurno();return}
  const R=await turnoDatos(t);
  dlg('Turno de '+t.usuario,'<div class="kpis" style="margin:0"><div><span>Ventas del turno</span><b>'+money(R.total)+'</b><span>'+R.tickets+' tickets</span></div><div><span>Efectivo esperado</span><b>'+money(R.esperado)+'</b><span>Fondo '+money(t.fondo)+'</span></div></div>'+
    '<div class="bars">'+Object.entries(R.pago).map(([k,v])=>'<div class="bar"><span>'+esc(k)+'</span><span class="t"><i style="width:'+(R.total?v/R.total*100:0)+'%"></i></span><span class="num">'+money(v)+'</span></div>').join('')+'</div>'+
    ((t.movs||[]).length?'<table><tbody>'+t.movs.map(m=>'<tr><td>'+(m.tipo==='retiro'?'Retiro':'Depósito')+'<div class="hint">'+esc(m.motivo)+' · '+esc(m.por)+'</div></td><td class="num">'+money(m.monto)+'</td></tr>').join('')+'</tbody></table>':''),
  [...(canA('retirosCaja')?[['Retiro / depósito','',()=>{movCaja(t);return false}]]:[]),['Cerrar turno','danger',()=>{cerrarTurno(t,R);return false}],['Listo','pri']]);
}
function movCaja(t){
  dlg('Movimiento de caja','<div class="two"><label>Tipo<select id="mcT"><option value="retiro">Retiro de efectivo</option><option value="deposito">Depósito / cambio</option></select></label><label>Monto<input id="mcM" type="number" min="0" step="0.01"></label></div><label>Motivo<input id="mcR" placeholder="Ej. pago a proveedor, envío a banco"></label>',
  [['Cancelar','ghost'],['Guardar','pri',async()=>{
    const m=r2($('#mcM').value),mo=$('#mcR').value.trim();if(m<=0||!mo){toast('Captura monto y motivo');return false}
    const x=clean(S.tur.find(y=>y.id===t.id));delete x.id;x.movs=[...(x.movs||[]),{tipo:$('#mcT').value,monto:m,motivo:mo,por:who(),ts:Date.now()}];
    await setDoc('turnos/'+t.id,x);toast('Movimiento registrado')}]]);
}
function cerrarTurno(t,R){
  dlg('Cerrar turno','<p>Efectivo esperado en caja: <b>'+money(R.esperado)+'</b></p><label>Efectivo contado<input id="ctC" type="number" min="0" step="0.01" inputmode="decimal"></label><p class="hint" id="ctD"></p>',
  [['Volver','ghost'],['Cerrar e imprimir corte','pri',async()=>{
    const v=$('#ctC').value;if(v===''){toast('Captura el efectivo contado');return false}
    const x=clean(S.tur.find(y=>y.id===t.id));delete x.id;
    Object.assign(x,{estado:'cerrado',cierra:Date.now(),cerroPor:who(),arqueo:{esperado:R.esperado,contado:r2(v),dif:r2(+v-R.esperado)},resumen:{total:R.total,tickets:R.tickets,pago:R.pago,ef:R.ef}});
    await setDoc('turnos/'+t.id,x);const txt=turnoTexto(x,R);printText(txt);
    dlg('Turno cerrado','<pre class="tkt">'+esc(txt)+'</pre>',[['Listo','pri']])}]]);
  $('#ctC').oninput=e=>{const d=r2(+e.target.value-R.esperado);$('#ctD').textContent=e.target.value===''?'':'Diferencia: '+money(d)+(Math.abs(d)<.01?' · cuadra':d>0?' · sobrante':' · faltante')};
}
