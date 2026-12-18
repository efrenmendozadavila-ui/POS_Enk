/* ---------- perfiles, usuarios y acceso ---------- */
const MODS=[
  {id:'vender',n:'Vender',i:'shopping-cart',ver:'Ve productos y precios',ed:'Cobra, cotiza, aparta y abre turno'},
  {id:'ventas',n:'Ventas',i:'receipt',ver:'Consulta ventas, tickets, apartados y cotizaciones',ed:'Devuelve, cancela, abona y entrega apartados'},
  {id:'buscar',n:'Buscar en sucursales',s:'Buscar',i:'search',soloVer:true,ver:'Consulta existencias de la red'},
  {id:'traspasos',n:'Traspasos',i:'arrows-exchange',ver:'Consulta traspasos',ed:'Pide, envía, recibe y cancela'},
  {id:'inventario',n:'Inventario',i:'packages',ver:'Consulta existencias, movimientos y kárdex',ed:'Ajusta existencias y registra entradas'},
  {id:'clientes',n:'Clientes',i:'users',ver:'Consulta clientes y les vende',ed:'Crea, edita y registra abonos'},
  {id:'cierres',n:'Cierres',i:'report-money',ver:'Calcula y consulta cierres',ed:'Guarda cierres con arqueo'},
  {id:'asistente',n:'Asistente IA',i:'sparkles',soloVer:true,ver:'Hace preguntas'},
  {id:'catalogo',n:'Catálogo',i:'tags',ver:'Consulta productos y precios',ed:'Crea, edita e importa productos y existencias'},
  {id:'sincronizar',n:'Sincronizar',i:'refresh',ver:'Consulta el estado y el historial',ed:'Genera e importa paquetes'},
  {id:'usuarios',n:'Usuarios',i:'user-shield',ver:'Consulta usuarios y perfiles',ed:'Da de alta usuarios y cambia permisos'},
  {id:'configuracion',n:'Configuración',s:'Ajustes',i:'settings',ver:'Consulta la configuración',ed:'Cambia configuración, impresora y respaldos'}];
const ACC=[['ventaCredito','Vender a crédito'],['cancelarVenta','Cancelar ventas'],['devoluciones','Devoluciones y garantías'],['apartados','Apartados'],['retirosCaja','Retiros y depósitos de caja'],['exportarFactura','Exportar para facturar'],['enviarTraspaso','Enviar y cancelar traspasos'],['registrarEntrada','Registrar entradas de proveedor'],['ajustarInventario','Ajustar existencias'],['verCostos','Ver costos, utilidad y valuación'],['borrarProductos','Borrar productos'],['todasSucursales','Cierres de todas las sucursales']];
const NIV={no:'Sin acceso',ver:'Solo consulta',editar:'Edición'};
const allOf=l=>Object.fromEntries(l.map(x=>[x,true]));
const lv=o=>Object.fromEntries(Object.entries(o).flatMap(([k,ids])=>ids.split(' ').map(i=>[i,k])));
const DEF_PERF={
  admin:{nombre:'Administrador',mods:Object.fromEntries(MODS.map(m=>[m.id,m.soloVer?'ver':'editar'])),acc:allOf(ACC.map(a=>a[0]))},
  encargado:{nombre:'Encargado',mods:lv({editar:'vender ventas traspasos inventario clientes cierres catalogo sincronizar',ver:'buscar asistente'}),acc:allOf(['ventaCredito','cancelarVenta','devoluciones','apartados','retirosCaja','exportarFactura','enviarTraspaso','registrarEntrada','ajustarInventario','verCostos'])},
  cajero:{nombre:'Cajero',mods:lv({editar:'vender traspasos',ver:'ventas buscar clientes asistente'}),acc:allOf(['ventaCredito','apartados'])},
  almacen:{nombre:'Almacén',mods:lv({editar:'traspasos inventario sincronizar',ver:'buscar catalogo'}),acc:allOf(['enviarTraspaso','registrarEntrada','ajustarInventario'])}
};
let lkMode='load',PERF={},USER=null,usrLoaded=false,lkSel=null,pinBuf='',perfDraft=null;
const AVC=['#0E9AA7','#7c3aed','#e0115f','#d97706','#2563eb','#059669','#475569','#be185d'];
const ini=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';
const avatar=(u,cls='av')=>'<span class="'+cls+'" style="background:'+esc(u.color||AVC[0])+'" aria-hidden="true">'+esc(ini(u.nombre))+'</span>';
function buildPerf(){
  PERF={};for(const[k,v]of Object.entries(DEF_PERF))PERF[k]=JSON.parse(JSON.stringify(v));
  S.perf.forEach(p=>{if(p.id!=='admin')PERF[p.id]={nombre:p.nombre||p.id,mods:Object.fromEntries(MODS.map(m=>[m.id,nivelDe(p,m)])),acc:{...(p.acc||{})}}});
}
/* compatibilidad: perfiles guardados con true/false pasan a niveles */
function nivelDe(p,m){const v=p.mods?.[m.id];if(v==='editar'||v==='ver')return m.soloVer&&v==='editar'?'ver':v;if(v===true)return m.soloVer||(m.id==='clientes'&&p.acc?.editarClientes===false)?'ver':'editar';return 'no'}
const perfOf=u=>PERF[u?.perfil]||{nombre:'Sin perfil',mods:{},acc:{}};
const nivel=m=>!USER?'no':USER.perfil==='admin'?'editar':(perfOf(USER).mods[m]||'no');
const canM=m=>nivel(m)!=='no';
const canE=m=>nivel(m)==='editar';
const canA=a=>!!USER&&(USER.perfil==='admin'||!!perfOf(USER).acc[a]);
const allowedSucs=()=>{if(isSuc()){const s=S.suc.filter(x=>x.id===INST.suc);return s.length?s:[{id:INST.suc,nombre:INST.nombre}]}const a=USER?.sucursales;return a&&a.length?S.suc.filter(s=>a.includes(s.id)):S.suc};
const puedeAqui=u=>!isSuc()||!u.sucursales?.length||u.sucursales.includes(INST.suc);
const activeAdmins=()=>S.usr.filter(u=>u.perfil==='admin'&&u.activo!==false);

async function hashPin(pin,salt){
  try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pin));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
  catch{let h=5381;for(const c of salt+':'+pin)h=((h<<5)+h+c.charCodeAt(0))|0;return 'd'+(h>>>0).toString(16)}
}
const newSalt=()=>{try{return [...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('')}catch{return Math.random().toString(36).slice(2)+Date.now().toString(36)}};
const validPin=p=>/^\d{4,6}$/.test(p);

/* bloqueo */
let lastAct=Date.now();
const touch=()=>{lastAct=Date.now();if(USER)ls.set('act',lastAct)};
function showLock(){USER=null;lkSel=null;pinBuf='';$('#lock').hidden=false;try{$('#pay').open&&$('#pay').close();$('#dlg').open&&$('#dlg').close()}catch{}drawLock();renderMe()}
function login(u){
  USER=u;ls.set('uid',u.id);touch();$('#lock').hidden=true;$('#cajero').value=u.nombre;
  const al=allowedSucs();if(al.length&&!al.some(s=>s.id===cur)){cur=al[0].id;ls.set('suc',cur)}
  navSig='';route();toast('Hola, '+u.nombre.split(' ')[0]);
}
function drawLock(){
  const b=$('#lkBody');if(!b)return;
  if(!usrLoaded){lkMode='load';b.innerHTML='<p class="hint">Cargando usuarios…</p>';return}
  if(!S.usr.length){lkMode='setup';
    b.innerHTML='<h2>Configura el acceso</h2><p class="hint">'+(isSuc()?'Lo recomendado es importar el paquete inicial que te generó la Matriz: trae usuarios, catálogo, precios y configuración.</p><button class="pri go" type="button" data-si style="width:min(360px,100%);margin:6px auto 14px"><i class="ti ti-download" aria-hidden="true"></i> Importar paquete de la Matriz</button><p class="hint">O crea un administrador local mientras llega el paquete:':'Crea el primer usuario administrador. Después podrás dar de alta cajeros, encargados y almacén.')+'</p>'+
      '<form class="lkf" id="lkSetup"><label>Nombre<input id="suN" autocomplete="name" required></label><label>PIN de 4 a 6 dígitos<input id="suP" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></label><label>Repite el PIN<input id="suP2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></label><p class="err" id="suE"></p><button class="pri go" type="submit">Crear administrador</button></form>';
    $('#lkSetup').onsubmit=async e=>{e.preventDefault();const n=$('#suN').value.trim(),p=$('#suP').value,p2=$('#suP2').value;
      if(!n){$('#suE').textContent='Escribe tu nombre';return}if(!validPin(p)){$('#suE').textContent='El PIN debe tener de 4 a 6 dígitos';return}if(p!==p2){$('#suE').textContent='Los PIN no coinciden';return}
      const id='U-'+(DESK?INST.suc:'W')+'-'+Date.now().toString(36).toUpperCase(),salt=newSalt(),u={nombre:n,perfil:'admin',sucursales:[],activo:true,color:AVC[0],salt,pin:await hashPin(p,salt),pinLen:p.length,ts:Date.now()};
      try{await setDoc('usuarios/'+id,u);login({id,...u})}catch{$('#suE').textContent='No se pudo guardar. Revisa la conexión.'}};
    setTimeout(()=>$('#suN')?.focus(),50);return;
  }
  const us=S.usr.filter(u=>u.activo!==false&&puedeAqui(u)).sort((a,b)=>String(a.nombre).localeCompare(b.nombre));
  const u=us.find(x=>x.id===lkSel);
  if(!u){lkSel=null;lkMode='grid';
    b.innerHTML='<h2>¿Quién atiende?</h2><p class="hint">'+esc(cfg.negocio)+'</p><div class="ugrid">'+us.map(x=>'<button type="button" data-lu="'+esc(x.id)+'">'+avatar(x)+'<span>'+esc(x.nombre)+'<br><small>'+esc(perfOf(x).nombre)+'</small></span></button>').join('')+'</div>';return}
  lkMode='pin';const n=Math.max(u.pinLen||4,pinBuf.length);
  b.innerHTML='<div style="display:grid;gap:10px;justify-items:center">'+avatar(u)+'<h2>'+esc(u.nombre)+'</h2><p class="hint">Ingresa tu PIN</p><div class="dots" id="dots" aria-label="'+pinBuf.length+' dígitos capturados">'+Array.from({length:n},(_,i)=>'<i class="'+(i<pinBuf.length?'f':'')+'"></i>').join('')+'</div><p class="err" id="pinE" role="alert"></p>'+
    '<div class="pinpad">'+['1','2','3','4','5','6','7','8','9','x','0','⌫'].map(k=>k==='x'?'<button type="button" class="t" data-lx>Cambiar</button>':'<button type="button" data-pk="'+k+'" aria-label="'+(k==='⌫'?'Borrar':k)+'">'+(k==='⌫'?'<i class="ti ti-backspace"></i>':k)+'</button>').join('')+'</div></div>';
}
async function pinKey(k){
  const u=S.usr.find(x=>x.id===lkSel);if(!u)return;
  if(k==='⌫')pinBuf=pinBuf.slice(0,-1);else if(pinBuf.length<6)pinBuf+=k;
  drawLock();
  if(pinBuf.length===(u.pinLen||4)){
    const ok=await hashPin(pinBuf,u.salt)===u.pin;
    if(ok)login(u);else{pinBuf='';drawLock();$('#pinE').textContent='PIN incorrecto';$('#dots').classList.add('shake')}
  }
}

/* menú y usuario actual */
let navSig='';
function buildNav(){
  const vis=m=>canM(m.id)&&(m.id!=='sincronizar'||DESK);
  const sig=(USER?.id||'')+'|'+MODS.filter(vis).map(m=>m.id).join(',');
  if(sig!==navSig){navSig=sig;
    $('#nav').innerHTML=MODS.filter(vis).map(m=>'<a href="#'+m.id+'"><i class="ti ti-'+m.i+'" aria-hidden="true"></i><span class="l">'+m.n+'</span><span class="s">'+(m.s||m.n)+'</span>'+(m.id==='traspasos'?'<b id="nTr" hidden></b>':m.id==='inventario'?'<b id="nLow" hidden></b>':'')+'</a>').join('');
  }
  document.querySelectorAll('#nav a').forEach(a=>a.getAttribute('href')==='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
}
function renderMe(){
  $('#meAv').outerHTML=USER?avatar(USER).replace('class="av"','class="av" id="meAv"'):'<span class="av" id="meAv"></span>';
  $('#meN').textContent=USER?.nombre||'';$('#meP').textContent=USER?perfOf(USER).nombre:'';
  document.body.classList.toggle('nocost',!canA('verCostos'));
}

/* módulo usuarios */
function renderUsr(){
  const ed=canE('usuarios')&&isMatriz();['#nuevoUsr','#nuevoPerf','#savePerf'].forEach(s=>$(s).hidden=!ed);$('#saveLock').hidden=!canE('usuarios');
  const us=[...S.usr].sort((a,b)=>(a.activo===false)-(b.activo===false)||String(a.nombre).localeCompare(b.nombre));
  $('#usrs').innerHTML='<thead><tr><th>Usuario</th><th>Perfil</th><th>Sucursales</th><th>Estado</th><th></th></tr></thead><tbody>'+(us.map(u=>'<tr><td><span class="ucell">'+avatar(u)+'<b>'+esc(u.nombre)+'</b>'+(u.id===USER?.id?' <span class="badge">Tú</span>':'')+'</span></td><td>'+esc(perfOf(u).nombre)+'</td><td>'+(u.sucursales?.length?u.sucursales.map(s=>esc(sucName(s))).join(', '):'Todas')+'</td><td><span class="badge '+(u.activo===false?'g':'o')+'">'+(u.activo===false?'Inactivo':'Activo')+'</span></td><td>'+(isMatriz()&&canE('usuarios')?'<button class="ghost" data-eu="'+esc(u.id)+'">Editar</button>':'')+'</td></tr>').join('')||'<tr><td colspan="5" class="hint">Sin usuarios.</td></tr>')+'</tbody>';
  const lm=$('#lockMin');if(document.activeElement!==lm)lm.value=cfg.bloqueoMin;
  renderPerf();
}
function renderPerf(){
  const P=perfDraft||PERF,ids=Object.keys(P).sort((a,b)=>(a!=='admin')-(b!=='admin')||(a in DEF_PERF?0:1)-(b in DEF_PERF?0:1));
  const ro=pid=>pid==='admin'||isSuc()||!canE('usuarios');
  const sel=(pid,m)=>{const v=pid==='admin'?(m.soloVer?'ver':'editar'):P[pid].mods[m.id]||'no';return '<td><select aria-label="'+esc(P[pid].nombre)+': '+esc(m.n)+'" data-pm="'+esc(pid)+'|mods|'+m.id+'" class="nv nv-'+v+'"'+(ro(pid)?' disabled':'')+'>'+(m.soloVer?['no','ver']:['no','ver','editar']).map(k=>'<option value="'+k+'"'+(k===v?' selected':'')+'>'+(m.soloVer&&k==='ver'?'Acceso':NIV[k])+'</option>').join('')+'</select></td>'};
  const cell=(pid,grp,k)=>'<td><input type="checkbox" aria-label="'+esc(P[pid].nombre)+': '+esc(k)+'" data-pm="'+esc(pid)+'|'+grp+'|'+k+'"'+(pid==='admin'||P[pid][grp][k]?' checked':'')+(ro(pid)?' disabled':'')+'></td>';
  $('#perfs').innerHTML='<thead><tr><th>Permiso</th>'+ids.map(id=>'<th>'+esc(P[id].nombre)+'<small>'+S.usr.filter(u=>u.perfil===id&&u.activo!==false).length+' usuarios</small>'+(id in DEF_PERF?'':'<button class="ghost" data-dpf="'+esc(id)+'">Borrar</button>')+'</th>').join('')+'</tr></thead><tbody>'+
    '<tr class="grp"><td colspan="'+(ids.length+1)+'">Módulos: sin acceso, solo consulta o edición</td></tr>'+MODS.map(m=>'<tr><td><i class="ti ti-'+m.i+'" aria-hidden="true"></i> '+m.n+'<small class="mhint">Consulta: '+esc(m.ver)+(m.ed?' · Edición: '+esc(m.ed):'')+'</small></td>'+ids.map(id=>sel(id,m)).join('')+'</tr>').join('')+
    '<tr class="grp"><td colspan="'+(ids.length+1)+'">Acciones</td></tr>'+ACC.map(([k,n])=>'<tr><td>'+n+'</td>'+ids.map(id=>cell(id,'acc',k)).join('')+'</tr>').join('')+'</tbody>';
  $('#savePerf').disabled=!perfDraft;
}
function editUsr(id){
  const u=id?S.usr.find(x=>x.id===id):{perfil:'cajero',sucursales:[],activo:true,color:AVC[S.usr.length%AVC.length]};
  const todas=!u.sucursales?.length;
  dlg(id?'Editar usuario':'Nuevo usuario','<div class="two"><label>Nombre<input id="uN" value="'+esc(u.nombre||'')+'" autocomplete="off"></label><label>Perfil<select id="uP">'+Object.entries(PERF).map(([k,v])=>'<option value="'+esc(k)+'"'+(k===u.perfil?' selected':'')+'>'+esc(v.nombre)+'</option>').join('')+'</select></label>'+
    '<label>'+(id?'Nuevo PIN (vacío = no cambiar)':'PIN de 4 a 6 dígitos')+'<input id="uPin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label><label>Color<select id="uC">'+AVC.map(c=>'<option value="'+c+'"'+(c===u.color?' selected':'')+'>'+c+'</option>').join('')+'</select></label></div>'+
    '<fieldset style="border:1px solid var(--line);border-radius:10px;padding:10px 12px"><legend class="hint">Sucursales donde opera</legend><label class="row" style="color:var(--ink)"><input type="checkbox" id="uTodas"'+(todas?' checked':'')+'> Todas</label>'+S.suc.map(s=>'<label class="row" style="color:var(--ink)"><input type="checkbox" data-us="'+esc(s.id)+'"'+(todas||u.sucursales.includes(s.id)?' checked':'')+(todas?' disabled':'')+'> '+esc(s.nombre)+'</label>').join('')+'</fieldset>'+
    '<label class="row" style="color:var(--ink)"><input type="checkbox" id="uA"'+(u.activo!==false?' checked':'')+'> Activo (puede entrar a la caja)</label><p class="hint" id="uE" style="color:var(--bad)"></p>',
  [['Cancelar','ghost'],['Guardar','pri',async()=>{
    const n=$('#uN').value.trim(),perfil=$('#uP').value,pin=$('#uPin').value,act=$('#uA').checked,all=$('#uTodas').checked;
    const sucs=all?[]:[...document.querySelectorAll('[data-us]:checked')].map(x=>x.dataset.us);
    const err=m=>{$('#uE').textContent=m;return false};
    if(!n)return err('Escribe el nombre');
    if(!id&&!validPin(pin))return err('El PIN debe tener de 4 a 6 dígitos');
    if(id&&pin&&!validPin(pin))return err('El PIN debe tener de 4 a 6 dígitos');
    if(!all&&!sucs.length)return err('Elige al menos una sucursal');
    if(id&&u.perfil==='admin'&&u.activo!==false&&(perfil!=='admin'||!act)&&activeAdmins().length<=1)return err('Debe quedar al menos un administrador activo');
    const nid=id||('U-'+(DESK?INST.suc:'W')+'-'+Date.now().toString(36).toUpperCase());
    const prev=id?clean(u):{ts:Date.now()};delete prev.id;
    const data={...prev,nombre:n,perfil,sucursales:sucs,activo:act,color:$('#uC').value};
    if(pin){data.salt=newSalt();data.pin=await hashPin(pin,data.salt);data.pinLen=pin.length}
    await setDoc('usuarios/'+nid,data);toast('Usuario guardado');
  }]]);
  $('#uTodas').onchange=e=>document.querySelectorAll('[data-us]').forEach(x=>{x.disabled=e.target.checked;x.checked=e.target.checked});
}
async function savePerf(){
  if(!perfDraft)return;
  try{for(const[id,p]of Object.entries(perfDraft)){if(id==='admin')continue;await setDoc('perfiles/'+id,{nombre:p.nombre,mods:p.mods,acc:p.acc})}
    perfDraft=null;toast('Perfiles guardados');renderPerf()}catch{toast('No se pudieron guardar los perfiles')}
}
function nuevoPerf(){
  dlg('Nuevo perfil','<label>Nombre<input id="npN" placeholder="Ej. Vendedor de mostrador"></label><label>Copiar permisos de<select id="npC">'+Object.entries(PERF).map(([k,v])=>'<option value="'+esc(k)+'"'+(k==='cajero'?' selected':'')+'>'+esc(v.nombre)+'</option>').join('')+'</select></label>',[['Cancelar','ghost'],['Crear','pri',()=>{
    const n=$('#npN').value.trim();if(!n){toast('Escribe el nombre');return false}
    perfDraft=perfDraft||JSON.parse(JSON.stringify(PERF));const src=perfDraft[$('#npC').value];
    perfDraft['P'+Date.now().toString(36).toUpperCase()]={nombre:n,mods:{...src.mods},acc:{...src.acc}};renderPerf();toast('Ajusta los permisos y guarda los cambios')}]]);
}
function borrarPerf(id){
  if(S.usr.some(u=>u.perfil===id)){toast('Hay usuarios con este perfil; cámbialos primero');return}
  dlg('Borrar perfil','<p>Se borrará el perfil <b>'+esc((perfDraft||PERF)[id]?.nombre)+'</b>.</p>',[['Cancelar','ghost'],['Borrar','danger',async()=>{if(perfDraft)delete perfDraft[id];if(S.perf.some(p=>p.id===id))await delDoc('perfiles/'+id);renderPerf();toast('Perfil borrado')}]]);
}
