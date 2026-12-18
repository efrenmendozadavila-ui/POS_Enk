/* ---------- arranque ---------- */
let bootCli=null;
const boot=data=>{if(Array.isArray(data?.ticket))ticket=data.ticket;bootCli=data?.cli||null;route()};
try{window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{})}catch{boot({})}

const st=$('#estado');
if(DESK){drawSetup();document.body.classList.toggle('suc-mode',isSuc());window.enkil.localGet().then(l=>{LOCAL=l}).catch(()=>{})}
const timer=setTimeout(()=>{if(!db){st.textContent='Modo local: no se guarda';loaded=true;usrLoaded=true;drawLock();schedule()}},10000);
(async()=>{
  let d=null;try{d=await window.claude?.use?.('db')}catch{}
  if(!d){clearTimeout(timer);st.textContent='Modo local: no se guarda';loaded=true;usrLoaded=true;drawLock();schedule();return}
  db=d;
  const sub=(col,q)=>{try{(q||db.collection(col)).onSnapshot(sn=>{S[COLS[col]]=sn.docs.map(x=>({...x.data(),id:x.id}));reindex();if(!sn.metadata?.fromCache)loaded=true;
      if(col==='usuarios'&&!usrLoaded&&!sn.metadata?.fromCache){usrLoaded=true;tryAuto()}
      if(bootCli&&cmap.has(bootCli)){tkCli=cmap.get(bootCli);bootCli=null}
      clearTimeout(timer);st.textContent=DESK?(INST?(INST.modo==='matriz'?'Matriz · ':'Sucursal · ')+INST.suc:'Sin configurar'):'En línea · compartido';st.classList.add('on');schedule()},()=>{st.textContent='Sin conexión a datos';st.classList.remove('on')})}catch{st.textContent='Sin conexión a datos'}};
  const lim=(col,n)=>{try{return db.collection(col).orderBy('ts','desc').limit(n)}catch{return null}};
  ['usuarios','perfiles','sucursales','productos','precios','inventario','clientes','config'].forEach(c=>sub(c));
  if(DESK)sub('sync',lim('sync',200));
  sub('turnos',lim('turnos',200));sub('devoluciones',lim('devoluciones',500));sub('apartados',lim('apartados',800));sub('cotizaciones',lim('cotizaciones',500));
  sub('traspasos',lim('traspasos',400));sub('ventas',lim('ventas',DESK?3000:600));sub('abonos',lim('abonos',400));sub('movimientos',lim('movimientos',500));sub('entradas',lim('entradas',200));sub('cierres',lim('cierres',150));
})();
(async()=>{try{sample=await window.claude?.use?.('sample')}catch{sample=null}if(view==='asistente')drawChat()})();

