/* ---------- render ---------- */
function renderSuc(){
  const al=allowedSucs();
  if(al.length&&!al.some(s=>s.id===cur)){cur=al[0].id;ls.set('suc',cur)}
  $('#suc').innerHTML=al.length?al.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===cur?' selected':'')+'>'+esc(x.nombre)+'</option>').join(''):'<option>Sin sucursales</option>';
  const cs=$('#cSuc'),todas=canA('todasSucursales');let v=cs.dataset.set?cs.value:cur;if(v==='TODAS'&&!todas)v=cur;
  cs.innerHTML=al.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===v?' selected':'')+'>'+esc(x.nombre)+'</option>').join('')+(todas?'<option value="TODAS"'+(v==='TODAS'?' selected':'')+'>Todas las sucursales</option>':'');
  $('#bName').textContent=cfg.negocio||'Enkil POS';
}
function renderAll(){
  renderSuc();renderMe();buildNav();renderTk();renderTr();renderInv();
  if(view==='vender')renderRes();if(view==='buscar')renderMx();if(view==='catalogo')renderCat();if(view==='clientes')renderCli();if(view==='cierres')renderCieList();if(view==='configuracion')renderCfg();if(view==='asistente')drawChat();if(view==='usuarios')renderUsr();if(view==='ventas')renderPV();if(view==='sincronizar'&&DESK)renderSync();
  document.body.classList.toggle('suc-mode',isSuc());
  $('#sampleNote').hidden=!S.prod.some(p=>p.ejemplo);
  if(!$('#lock').hidden&&(lkMode==='load'||lkMode==='grid'))drawLock();
}
let rq=0;const schedule=()=>{if(rq)return;rq=requestAnimationFrame(()=>{rq=0;renderAll()})};
const VIEWS=MODS.map(m=>m.id);
function route(){
  const h=(location.hash||'#vender').slice(1);let v=VIEWS.includes(h)?h:'vender';
  if(USER&&!canM(v))v=MODS.find(m=>canM(m.id))?.id||v;
  view=v;
  document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!=='v-'+view);
  $('#pTitle').textContent=MODS.find(m=>m.id===view)?.n||'';
  renderAll();
  if(view==='vender'&&USER&&!matchMedia('(pointer:coarse)').matches)$('#q').focus({preventScroll:true});
}
addEventListener('hashchange',route);
