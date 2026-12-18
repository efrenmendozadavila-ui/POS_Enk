/* Demo en navegador de Enkil POS escritorio: simula 3 computadoras (Matriz, Toluca, Metepec) con base local
   y paquetes de sincronización en una bandeja compartida. Solo para ver y probar; la app real usa SQLite. */
(()=>{
const SEED={"prods": [{"sku": "BAL-IT-FT150", "nombre": "Balata delantera disco", "marca": "Italika", "cat": "Frenos", "compat": "FT150, FT125", "precio": 145, "costo": 78}, {"sku": "CAD-428H-120", "nombre": "Cadena 428H 120 eslabones", "marca": "Kurazai", "cat": "Transmisión", "compat": "FT150, DM150, Pulsar 150", "precio": 289, "costo": 160}, {"sku": "KIT-ARR-FT150", "nombre": "Kit arrastre 428 43/15", "marca": "Italika", "cat": "Transmisión", "compat": "FT150", "precio": 495, "costo": 290}, {"sku": "LLA-300-18", "nombre": "Llanta 3.00-18 uso mixto", "marca": "Veloci", "cat": "Llantas", "compat": "FT150, FT125, Hero Hunk", "precio": 620, "costo": 390}, {"sku": "CAM-300-18", "nombre": "Cámara 3.00-18", "marca": "Veloci", "cat": "Llantas", "compat": "Rin 18", "precio": 115, "costo": 55}, {"sku": "BUJ-D8TC", "nombre": "Bujía D8TC", "marca": "Hero", "cat": "Encendido", "compat": "FT150, Rider 150, Splendor", "precio": 55, "costo": 24}, {"sku": "FIL-AIRE-DM200", "nombre": "Filtro de aire DM200", "marca": "Italika", "cat": "Motor", "compat": "DM200", "precio": 185, "costo": 95}, {"sku": "ACE-4T-20W50", "nombre": "Aceite 4T 20W50 1 L", "marca": "Veloci", "cat": "Lubricantes", "compat": "Universal 4T", "precio": 135, "costo": 72}, {"sku": "RET-HORQ-31", "nombre": "Retén de horquilla 31x43x10.3", "marca": "Kurazai", "cat": "Suspensión", "compat": "FT150, Vento Rocketman", "precio": 95, "costo": 40}, {"sku": "CLU-DISC-PUL150", "nombre": "Discos de clutch Pulsar 150", "marca": "Bajaj", "cat": "Motor", "compat": "Pulsar 150, Pulsar NS160", "precio": 410, "costo": 240}, {"sku": "BAT-12N5-3B", "nombre": "Batería 12N5-3B", "marca": "Vento", "cat": "Eléctrico", "compat": "Vento Rocketman, Workman 150", "precio": 520, "costo": 330}, {"sku": "FOC-H4-12V", "nombre": "Foco H4 12V 35/35W", "marca": "Veloci", "cat": "Eléctrico", "compat": "Universal", "precio": 75, "costo": 32}], "inv": [{"suc": "CEDIS", "sku": "BAL-IT-FT150", "qty": 5, "min": 2}, {"suc": "CEDIS", "sku": "CAD-428H-120", "qty": 8, "min": 4}, {"suc": "CEDIS", "sku": "KIT-ARR-FT150", "qty": 0, "min": 2}, {"suc": "CEDIS", "sku": "LLA-300-18", "qty": 10, "min": 2}, {"suc": "CEDIS", "sku": "CAM-300-18", "qty": 5, "min": 4}, {"suc": "CEDIS", "sku": "BUJ-D8TC", "qty": 0, "min": 4}, {"suc": "CEDIS", "sku": "FIL-AIRE-DM200", "qty": 2, "min": 2}, {"suc": "CEDIS", "sku": "ACE-4T-20W50", "qty": 0, "min": 3}, {"suc": "CEDIS", "sku": "RET-HORQ-31", "qty": 8, "min": 2}, {"suc": "CEDIS", "sku": "CLU-DISC-PUL150", "qty": 2, "min": 2}, {"suc": "CEDIS", "sku": "BAT-12N5-3B", "qty": 10, "min": 3}, {"suc": "CEDIS", "sku": "FOC-H4-12V", "qty": 0, "min": 4}, {"suc": "TOL", "sku": "BAL-IT-FT150", "qty": 0, "min": 2}, {"suc": "TOL", "sku": "CAD-428H-120", "qty": 0, "min": 4}, {"suc": "TOL", "sku": "KIT-ARR-FT150", "qty": 6, "min": 2}, {"suc": "TOL", "sku": "LLA-300-18", "qty": 2, "min": 2}, {"suc": "TOL", "sku": "CAM-300-18", "qty": 12, "min": 2}, {"suc": "TOL", "sku": "BUJ-D8TC", "qty": 3, "min": 3}, {"suc": "TOL", "sku": "FIL-AIRE-DM200", "qty": 1, "min": 4}, {"suc": "TOL", "sku": "ACE-4T-20W50", "qty": 0, "min": 4}, {"suc": "TOL", "sku": "RET-HORQ-31", "qty": 3, "min": 4}, {"suc": "TOL", "sku": "CLU-DISC-PUL150", "qty": 1, "min": 2}, {"suc": "TOL", "sku": "BAT-12N5-3B", "qty": 2, "min": 3}, {"suc": "TOL", "sku": "FOC-H4-12V", "qty": 0, "min": 4}, {"suc": "MET", "sku": "BAL-IT-FT150", "qty": 0, "min": 4}, {"suc": "MET", "sku": "CAD-428H-120", "qty": 0, "min": 4}, {"suc": "MET", "sku": "KIT-ARR-FT150", "qty": 2, "min": 3}, {"suc": "MET", "sku": "LLA-300-18", "qty": 12, "min": 3}, {"suc": "MET", "sku": "CAM-300-18", "qty": 4, "min": 3}, {"suc": "MET", "sku": "BUJ-D8TC", "qty": 8, "min": 3}, {"suc": "MET", "sku": "FIL-AIRE-DM200", "qty": 3, "min": 2}, {"suc": "MET", "sku": "ACE-4T-20W50", "qty": 1, "min": 4}, {"suc": "MET", "sku": "RET-HORQ-31", "qty": 2, "min": 2}, {"suc": "MET", "sku": "CLU-DISC-PUL150", "qty": 3, "min": 4}, {"suc": "MET", "sku": "BAT-12N5-3B", "qty": 8, "min": 3}, {"suc": "MET", "sku": "FOC-H4-12V", "qty": 8, "min": 3}]};
const INSTS={CEDIS:{modo:'matriz',suc:'CEDIS',nombre:'Matriz Dimor CEDIS',id:'demo-matriz'},TOL:{modo:'sucursal',suc:'TOL',nombre:'Flacos Toluca',id:'demo-tol'},MET:{modo:'sucursal',suc:'MET',nombre:'Flacos Metepec',id:'demo-met'}};
const MATRIZ=['productos','precios','sucursales','usuarios','perfiles','config'],SUCURSAL=['inventario','ventas','abonos','movimientos','entradas','cierres','turnos','devoluciones','apartados','cotizaciones','clientes'],LOCAL=['sync'];
const RANGO={solicitado:1,en_transito:2,recibido:3,cancelado:3,rechazado:3};
const LS={get(k,d){try{const v=localStorage.getItem('enkildemo_'+k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('enkildemo_'+k,JSON.stringify(v));return true}catch{return false}}};
const mem={};
const load=s=>mem[s]||(mem[s]=LS.get('db_'+s,null));
const save=s=>{if(!LS.set('db_'+s,mem[s]))console.warn('demo: sin almacenamiento')};
let last=0;const stamp=()=>{const t=Math.max(Date.now(),last+1);last=t;return t};
const K=(c,i)=>c+'\u0000'+i;
function put(s,col,id,data,del){const db=load(s);const p=db[K(col,id)];db[K(col,id)]={col,id,data:del?null:data,suc:del?(p&&p.suc):(data&&data.suc!=null?String(data.suc):null),upd:stamp(),deleted:del?1:0}}
async function sha(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function build(s,{tipo,destino,ids}){
  const inst=INSTS[s],rows=Object.values(load(s));let r=[];
  const tr=x=>x.col==='traspasos'&&x.data&&(x.data.origen===(tipo==='matriz'?destino:inst.suc)||x.data.destino===(tipo==='matriz'?destino:inst.suc));
  if(tipo==='sucursal')r=rows.filter(x=>(SUCURSAL.includes(x.col)&&x.suc===inst.suc)||tr(x));
  else if(tipo==='matriz')r=rows.filter(x=>MATRIZ.includes(x.col)||x.col==='inventario'||tr(x));
  else r=rows.filter(x=>x.col==='traspasos'&&ids.includes(x.id));
  r=JSON.parse(JSON.stringify(r));
  return{fmt:'enkil-pos',v:1,tipo,origen:inst.suc,modoOrigen:inst.modo,destino:destino||null,inst:inst.id,generado:Date.now(),filas:r.length,hash:await sha(JSON.stringify(r)),rows:r};
}
async function apply(s,p){
  const inst=INSTS[s];
  if(await sha(JSON.stringify(p.rows))!==p.hash)throw new Error('El paquete está dañado o fue modificado');
  if(p.inst===inst.id)throw new Error('Este paquete lo generó esta misma computadora');
  if(inst.modo==='sucursal'&&p.tipo==='matriz'&&p.destino&&p.destino!==inst.suc)throw new Error('Este paquete es para la sucursal '+p.destino);
  const db=load(s),st={aplicadas:0,omitidas:0,porCol:{}};
  for(const r of p.rows){
    if(LOCAL.includes(r.col)){st.omitidas++;continue}
    const cur=db[K(r.col,r.id)],owner=r.suc!=null?String(r.suc):(r.data&&r.data.suc)||(cur&&cur.suc);let ok=false;
    if(MATRIZ.includes(r.col))ok=inst.modo==='sucursal'&&p.modoOrigen==='matriz';
    else if(SUCURSAL.includes(r.col)){if(inst.modo==='sucursal'&&owner===inst.suc)ok=false;else if(p.tipo==='sucursal')ok=owner===p.origen;else ok=r.col==='inventario'&&p.modoOrigen==='matriz'}
    else if(r.col==='traspasos')ok=true;
    if(!ok){st.omitidas++;continue}
    if(cur){if(r.col==='traspasos'&&cur.data&&r.data){const a=RANGO[cur.data.estado]||0,b=RANGO[r.data.estado]||0;if(b<a||(b===a&&r.upd<=cur.upd)){st.omitidas++;continue}}else if(r.upd<=cur.upd){st.omitidas++;continue}}
    db[K(r.col,r.id)]={...r,suc:owner||null};last=Math.max(last,r.upd);st.aplicadas++;st.porCol[r.col]=(st.porCol[r.col]||0)+1;
  }
  save(s);return{pkg:{tipo:p.tipo,origen:p.origen,modoOrigen:p.modoOrigen,destino:p.destino,generado:p.generado,filas:p.filas},...st};
}
/* datos iniciales: la Matriz arma la red y "manda" sus paquetes a Toluca y Metepec */
async function seed(){
  if(LS.get('v',0)===2&&load('CEDIS'))return;
  for(const s of Object.keys(INSTS))mem[s]={};
  const M='CEDIS',now=Date.now();
  [['CEDIS','Matriz Dimor CEDIS',true],['TOL','Flacos Toluca',false],['MET','Flacos Metepec',false]].forEach(([id,n,c])=>put(M,'sucursales',id,{nombre:n,dir:'',cedis:c}));
  put(M,'config','general',{negocio:'Flacos Refaccionaría',rfc:'',dir:'',tel:'',pie:'Gracias por su compra · Cambios con ticket en 7 días',iva:16,incluyeIva:true,descTaller:10,descMayoreo:15,pagos:{Efectivo:true,Tarjeta:true,Transferencia:true,'Crédito':true},sinExistencia:false,fondo:500,horasCancel:24,bloqueoMin:0,requerirTurno:true,apartadoMin:20,apartadoDias:30,cotizaDias:7,claveSAT:'01010101',unidadSAT:'H87',formaTarjeta:'04',proveedores:['Dimor','Nasaki','Alessia'],iaNotas:''});
  SEED.prods.forEach(p=>put(M,'productos',p.sku,{...p,prov:'Dimor',claveSAT:'',unidadSAT:'H87'}));
  [['TOL','BAL-IT-FT150',155],['TOL','LLA-300-18',650],['MET','BAL-IT-FT150',139],['MET','BUJ-D8TC',59]].forEach(([s,k,v])=>put(M,'precios',s+'__'+k,{suc:s,sku:k,precio:v}));
  const U=[['U-DEMO-1','Efrén Mendoza','admin',[],'#0E9AA7','demo1','3292ac9c544b4f10dcd0cf14e7d79058562497e8daef95b05f3d53c74db32fd2'],['U-DEMO-2','Ana López','cajero',['TOL'],'#7c3aed','demo2','a30b89cc8b4f8114ea275980904d8dd3af44ec80b1dd9e1939fbce152f7f2a41'],['U-DEMO-3','Luis Pérez','encargado',['MET'],'#d97706','demo3','a4c921d4db4054f06adb779bfe95a4e91fb046973bd2759ef5499e46d33ae2fa']];
  U.forEach(([id,n,p,s,c,salt,pin])=>put(M,'usuarios',id,{nombre:n,perfil:p,sucursales:s,activo:true,color:c,salt,pin,pinLen:4,ts:now}));
  SEED.inv.filter(r=>r.suc==='CEDIS').forEach(r=>put(M,'inventario',r.suc+'__'+r.sku,{...r,qty:r.qty*4}));
  for(const s of ['TOL','MET']){SEED.inv.filter(r=>r.suc===s).forEach(r=>put(s,'inventario',r.suc+'__'+r.sku,r));put(s,'sucursales',s,{nombre:INSTS[s].nombre,dir:''})}
  put('TOL','clientes','C-TOL-DEMO1',{nombre:'Taller Moto Express',tipo:'taller',tel:'',rfc:'TME010101AB1',razon:'TALLER MOTO EXPRESS',regimen:'612',cp:'50000',usoCfdi:'G03',limite:5000,saldo:0,suc:'TOL',ts:now});
  for(const s of ['TOL','MET']){const t=await build('TOL'===s?'TOL':'MET',{tipo:'sucursal'});await apply(M,t)}
  for(const s of ['TOL','MET']){const p=await build(M,{tipo:'matriz',destino:s});await apply(s,p)}
  for(const s of Object.keys(INSTS))save(s);
  LS.set('v',2);LS.set('pkgs',[]);
}
const ready=seed();
let S0=LS.get('inst','TOL');if(!INSTS[S0])S0='TOL';
try{if(!localStorage.getItem('enkilpos_suc'))localStorage.setItem('enkilpos_suc',JSON.stringify(S0))}catch{}
const inv=async(f)=>{await ready;return f()};
/* bandeja de paquetes de la demo */
function pick(){return new Promise(res=>{
  const pk=LS.get('pkgs',[]).filter(x=>x.para===S0||x.para==='*');
  const o=document.createElement('div');o.className='demo-ov';
  o.innerHTML='<div class="demo-box"><h3>Bandeja de paquetes de la demo</h3><p>En la app real aquí eliges el archivo .enkil que te llegó por USB, correo o WhatsApp.</p>'+(pk.length?pk.map((x,i)=>'<button data-i="'+i+'"><b>'+x.nombre+'</b><span>'+x.desc+'</span></button>').join(''):'<p><i>No hay paquetes para '+INSTS[S0].nombre+'. Genera uno desde otra computadora en Sincronizar.</i></p>')+'<button class="demo-x">Cancelar</button></div>';
  document.body.append(o);
  o.onclick=e=>{const b=e.target.closest('button');if(!b)return;o.remove();if(b.dataset.i!=null){res(pk[+b.dataset.i])}else res(null)};
})}
window.enkil={
  get:(c,id)=>inv(()=>{const r=load(S0)[K(c,id)];return r&&!r.deleted?JSON.parse(JSON.stringify(r.data)):null}),
  set:(c,id,d)=>inv(()=>{put(S0,c,id,d);save(S0);return true}),
  del:(c,id)=>inv(()=>{put(S0,c,id,null,true);save(S0);return true}),
  query:(c,opt={})=>inv(()=>{let r=Object.values(load(S0)).filter(x=>x.col===c&&!x.deleted);
    for(const[f,op,v]of opt.where||[])r=r.filter(x=>{const a=x.data[f];return op==='=='?a===v:op==='>='?a>=v:op==='<='?a<=v:op==='<'?a<v:op==='>'?a>v:a!==v});
    if(opt.order){const[f,d]=opt.order;r.sort((a,b)=>((a.data[f]??0)>(b.data[f]??0)?1:-1)*(d==='desc'?-1:1))}
    if(opt.limit)r=r.slice(0,opt.limit);return JSON.parse(JSON.stringify(r.map(x=>({id:x.id,data:x.data}))))}),
  inst:()=>INSTS[S0],
  setInst:async()=>INSTS[S0],
  info:()=>({version:'1.0.0 · demo en navegador',datos:'(en la app real: %APPDATA%\\Enkil POS)'}),
  localGet:async()=>({...LS.get('local',{}),aiConfigured:false}),
  localSet:async v=>{LS.set('local',{...LS.get('local',{}),...v});return true},
  aiSetKey:async()=>true,aiReady:async()=>false,ai:async()=>({error:'En la demo el asistente no está disponible',code:'not_granted'}),
  exportPkg:spec=>inv(async()=>{const p=await build(S0,spec),pk=LS.get('pkgs',[]);
    const para=spec.tipo==='matriz'?spec.destino:spec.tipo==='sucursal'?'CEDIS':'*';
    const nombre='ENKIL_'+spec.tipo+'_'+p.origen+(p.destino?'-a-'+p.destino:'')+'_'+new Date().toTimeString().slice(0,5)+'.enkil';
    pk.unshift({nombre,para,desc:(spec.tipo==='matriz'?'Catálogo y red para '+INSTS[spec.destino].nombre:spec.tipo==='sucursal'?'Operación de '+INSTS[S0].nombre+' para la Matriz':'Traspaso '+spec.ids.join(', '))+' · '+p.filas+' registros',p});
    LS.set('pkgs',pk.slice(0,30));return{...p,rows:undefined,archivo:nombre+' (en la bandeja de la demo)',bytes:JSON.stringify(p).length}}),
  importPkg:()=>inv(async()=>{const x=await pick();if(!x)return null;const r=await apply(S0,x.p);return{...r,archivo:x.nombre}}),
  saveFile:async(name,content)=>{try{await navigator.clipboard.writeText(content)}catch{}return name+' (en la demo se copió al portapapeles)'},
  backupNow:async()=>null,restore:async()=>{throw new Error('Solo disponible en la app instalada')},openData:async()=>null,
  printers:async()=>[{name:'Impresora térmica (demo)',isDefault:true}],
  printText:async t=>{const o=document.createElement('div');o.className='demo-ov';o.innerHTML='<div class="demo-box"><h3>Así sale el ticket en la impresora térmica</h3><pre></pre><button class="demo-x">Cerrar</button></div>';o.querySelector('pre').textContent=t;document.body.append(o);o.onclick=e=>{if(e.target.closest('button'))o.remove()};return{ok:true}},
};
/* barra de la demo */
addEventListener('DOMContentLoaded',()=>{
  const b=document.createElement('div');b.className='demo-bar';
  b.innerHTML='<b>Demo</b><span>Estás en la computadora:</span>'+Object.entries(INSTS).map(([k,v])=>'<button data-di="'+k+'" aria-pressed="'+(k===S0)+'">'+v.nombre+'</button>').join('')+'<span class="demo-pin">PIN: Efrén 1111 · Ana 2222 (Toluca) · Luis 3333 (Metepec)</span><button data-dr>Reiniciar demo</button>';
  document.body.prepend(b);
  b.onclick=e=>{const x=e.target.closest('button');if(!x)return;if(x.dataset.di){LS.set('inst',x.dataset.di);try{localStorage.setItem('enkilpos_suc',JSON.stringify(x.dataset.di));localStorage.removeItem('enkilpos_uid')}catch{}location.reload()}if(x.dataset.dr!=null){try{Object.keys(localStorage).filter(k=>k.startsWith('enkildemo_')||k.startsWith('enkilpos_')).forEach(k=>localStorage.removeItem(k))}catch{}location.reload()}};
});
})();
