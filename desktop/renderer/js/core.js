const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+(Number(n)||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
const r2=n=>Math.round((+n||0)*100)/100;
const sid=s=>String(s??'').trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'_');
const ls={get(k,d){try{const v=localStorage.getItem('enkilpos_'+k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('enkilpos_'+k,JSON.stringify(v))}catch{}}};
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoy=()=>ymd(new Date());
const pdate=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const fh=ts=>ts?new Date(ts).toLocaleString('es-MX',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'';
const fd=d=>d.toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'});
const folio=p=>{const d=new Date();return p+'-'+(DESK?INST?.suc:cur||'X')+'-'+String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'-'+Math.random().toString(36).slice(2,6).toUpperCase()};
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const num=v=>+String(v??'').replace(/[$,\s]/g,'')||0;

const DESK=!!window.enkil;
let INST=DESK?window.enkil.inst():null,LOCAL={};
const COLS={sync:'syn',precios:'pre',turnos:'tur',devoluciones:'dev',apartados:'apa',cotizaciones:'cot',usuarios:'usr',perfiles:'perf',sucursales:'suc',productos:'prod',inventario:'inv',traspasos:'tr',ventas:'ven',clientes:'cli',abonos:'abo',movimientos:'mov',entradas:'ent',cierres:'cie',config:'cfgd'};
const S={syn:[],pre:[],tur:[],dev:[],apa:[],cot:[],usr:[],perf:[],suc:[],prod:[],inv:[],tr:[],ven:[],cli:[],abo:[],mov:[],ent:[],cie:[],cfgd:[]};
const DEF={negocio:'Enkil Refaccionaría',rfc:'',dir:'',tel:'',pie:'Gracias por su compra',iva:16,incluyeIva:true,descTaller:10,descMayoreo:15,pagos:{Efectivo:true,Tarjeta:true,Transferencia:true,'Crédito':true},sinExistencia:false,pedirCajero:false,fondo:500,horasCancel:24,bloqueoMin:15,requerirTurno:true,apartadoMin:20,apartadoDias:30,cotizaDias:7,claveSAT:'01010101',unidadSAT:'H87',formaTarjeta:'04',proveedores:['Nasaki','Alessia'],iaNotas:''};
let cfg={...DEF};
let prmap=new Map(),pmap=new Map(),imap=new Map(),smap=new Map(),cmap=new Map();
let db=null,sample=null,cur=ls.get('suc',''),ticket=[],tkCli=null,trFilter='enviar',invFilter='exist',view='vender',loaded=false,cliSel=null;

const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2800)};
const who=()=>USER?.nombre||'Sin usuario';
const sucName=c=>c==='TODAS'?'Todas las sucursales':smap.get(c)?.nombre||c;
const ivaR=()=>(+cfg.iva||0)/100;

function reindex(){
  prmap=new Map(S.pre.map(p=>[p.id,p]));pmap=new Map(S.prod.map(p=>[p.id,p]));imap=new Map(S.inv.map(r=>[r.id,r]));smap=new Map(S.suc.map(s=>[s.id,s]));cmap=new Map(S.cli.map(c=>[c.id,c]));
  const g=S.cfgd.find(d=>d.id==='general');cfg={...DEF,...(g||{}),pagos:{...DEF.pagos,...(g?.pagos||{})}};
  buildPerf();
  if(USER){const u=S.usr.find(x=>x.id===USER.id);if(!u||u.activo===false){USER=null;setTimeout(showLock)}else USER=u}
}
const qty=(s,k)=>Number(imap.get(s+'__'+k)?.qty)||0;
const minOf=(s,k)=>Number(imap.get(s+'__'+k)?.min)||0;
const transit=(s,k)=>S.tr.filter(t=>t.estado==='en_transito'&&t.destino===s).reduce((a,t)=>a+(t.items||[]).filter(i=>i.sku===k).reduce((b,i)=>b+(+i.qty||0),0),0);
const cliDesc=c=>!c?0:(c.desc!=null&&c.desc!==''?+c.desc:c.tipo==='taller'?+cfg.descTaller:c.tipo==='mayoreo'?+cfg.descMayoreo:0);
const TIPOS={publico:'Público',taller:'Taller',mayoreo:'Mayoreo'};
const isMatriz=()=>!DESK||INST?.modo==='matriz';
const isSuc=()=>DESK&&INST?.modo==='sucursal';
const canOperate=()=>!DESK||!INST||cur===INST.suc;
const needE=m=>canE(m)||sinPermiso(m);
const sinPermiso=m=>{toast('Tu perfil solo puede consultar '+(MODS.find(x=>x.id===m)?.n||m));return false};
const needOp=()=>{if(canOperate())return true;toast('Estás viendo '+sucName(cur)+'. Solo puedes operar '+sucName(INST.suc)+'.');return false};
const precioDe=(s,k)=>{const p=pmap.get(k);if(!p)return 0;const x=prmap.get(s+'__'+k);return x&&x.precio!==''&&x.precio!=null?+x.precio:+p.precio||0};
const turnoAct=()=>S.tur.find(t=>t.suc===cur&&t.estado==='abierto')||null;
const csvCell=v=>{v=v==null?'':String(v);return /[",\n;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const toCSV=rows=>rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
async function saveText(name,content,ext){if(DESK){const r=await window.enkil.saveFile(name,content,ext);if(r)toast('Guardado: '+r);return r}try{await navigator.clipboard.writeText(content);toast('Copiado al portapapeles')}catch{toast('No se pudo copiar')}}
async function printText(txt){if(DESK){const r=await window.enkil.printText(txt,{ancho:+LOCAL.ancho||80,impresora:LOCAL.impresora||'',silent:!!LOCAL.impresora});if(r&&!r.ok&&r.err&&!/cancel/i.test(r.err))toast('No se pudo imprimir: '+r.err);return}try{await navigator.clipboard.writeText(txt);toast('Ticket copiado')}catch{}}

/* ---------- datos ---------- */
async function setDoc(path,data){
  if(db){await db.doc(path).set(data);return}
  const [c,id]=path.split('/'),a=S[COLS[c]],i=a.findIndex(x=>x.id===id),o={id,...data};
  i>=0?a[i]=o:a.push(o);reindex();schedule();
}
async function delDoc(path){
  if(db){await db.doc(path).delete();return}
  const [c,id]=path.split('/'),a=S[COLS[c]],i=a.findIndex(x=>x.id===id);
  if(i>=0)a.splice(i,1);reindex();schedule();
}
async function getDoc(path){
  if(db){const sn=await db.doc(path).get();return sn.exists?sn.data():null}
  const [c,id]=path.split('/');const o=S[COLS[c]].find(x=>x.id===id);return o?{...o}:null;
}
let qq=Promise.resolve();
const queue=fn=>{const j=qq.catch(()=>{}).then(fn);qq=j;return j};
function adj(suc,sku,delta,abs,mov){
  return queue(async()=>{
    const id=suc+'__'+sku,d=await getDoc('inventario/'+id),q=+d?.qty||0,min=+d?.min||0;
    const nq=abs&&abs.qty!=null?abs.qty:q+delta;
    await setDoc('inventario/'+id,{suc,sku,qty:nq,min:abs&&abs.min!=null?abs.min:min});
    if(mov&&nq!==q)await logMov({...mov,suc,sku,qty:nq-q,antes:q,despues:nq});
  });
}
function logMov(m){const id=folio('M')+Math.random().toString(36).slice(2,4).toUpperCase();return setDoc('movimientos/'+id,{...m,nombre:pmap.get(m.sku)?.nombre||m.sku,por:who(),ts:Date.now(),dia:hoy()})}
function adjSaldo(cid,delta){
  return queue(async()=>{const c=await getDoc('clientes/'+cid);if(!c)return;const o=clean(c);delete o.id;o.saldo=r2((+c.saldo||0)+delta);await setDoc('clientes/'+cid,o)});
}
async function range(col,a,b){
  if(db){try{const sn=await db.collection(col).where('ts','>=',a).where('ts','<',b).get();return sn.docs.map(d=>({...d.data(),id:d.id}))}catch(e){}}
  return S[COLS[col]].filter(x=>x.ts>=a&&x.ts<b);
}
const clean=o=>JSON.parse(JSON.stringify(o));

/* ---------- búsqueda ---------- */
function find(q,lim=60){
  const t=norm(q).split(/\s+/).filter(Boolean);if(!t.length)return[];
  const ex=sid(q),out=S.prod.filter(p=>{const h=norm([p.sku,p.nombre,p.marca,p.cat,p.compat].join(' '));return t.every(x=>h.includes(x))});
  out.sort((a,b)=>(b.id===ex)-(a.id===ex)||String(a.nombre).localeCompare(b.nombre));
  return out.slice(0,lim);
}
const others=k=>S.suc.filter(s=>s.id!==cur).map(s=>({s,q:qty(s.id,k)})).filter(x=>x.q>0).sort((a,b)=>b.q-a.q);

