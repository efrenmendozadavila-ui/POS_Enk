/* Puente de escritorio: expone la misma API de datos e IA que usa el POS, sobre SQLite local. */
(()=>{
  if(!window.enkil)return;
  const E=window.enkil,subs=new Map(),pend=new Set();
  const snap=rows=>({docs:rows.map(r=>({id:r.id,data:()=>r.data})),metadata:{fromCache:false}});
  function Q(col,opt={}){return{
    where:(f,op,v)=>Q(col,{...opt,where:[...(opt.where||[]),[f,op,v]]}),
    orderBy:(f,d)=>Q(col,{...opt,order:[f,d||'asc']}),
    limit:n=>Q(col,{...opt,limit:n}),
    get:async()=>snap(await E.query(col,opt)),
    onSnapshot(cb,err){const s={opt,cb,err};if(!subs.has(col))subs.set(col,[]);subs.get(col).push(s);
      E.query(col,opt).then(r=>cb(snap(r))).catch(e=>err&&err(e));return()=>{const l=subs.get(col);l.splice(l.indexOf(s),1)}}
  }}
  async function refresh(col){for(const s of subs.get(col)||[]){try{s.cb(snap(await E.query(col,s.opt)))}catch(e){s.err&&s.err(e)}}}
  const later=col=>{if(pend.has(col))return;pend.add(col);queueMicrotask(()=>{pend.delete(col);refresh(col)})};
  const db={collection:c=>Q(c),doc:p=>{const[c,id]=p.split('/');return{
    async get(){const d=await E.get(c,id);return{exists:!!d,data:()=>d}},
    async set(d){await E.set(c,id,JSON.parse(JSON.stringify(d)));later(c)},
    async delete(){await E.del(c,id);later(c)}}}};
  window.enkilRefreshAll=()=>Promise.all([...subs.keys()].map(refresh));

  async function sample(input,opts={}){
    const msgs=typeof input==='string'?[{role:'user',content:input}]:input.map(m=>({role:m.role,content:m.content}));
    const tools=(opts.tools||[]).map(t=>({name:t.name,description:t.description,input_schema:t.inputSchema||{type:'object',properties:{}}}));
    let text='';
    for(let i=0;i<8;i++){
      if(opts.signal?.aborted)throw Object.assign(new Error('Detenido'),{name:'AbortError'});
      const r=await E.ai({messages:msgs,tools});
      if(r.error)throw{code:r.code,message:r.error};
      text=r.content.filter(c=>c.type==='text').map(c=>c.text).join('');
      if(text&&opts.onText)opts.onText({text,delta:text});
      if(r.stop_reason!=='tool_use')return{text,truncated:r.stop_reason==='max_tokens'};
      msgs.push({role:'assistant',content:r.content});
      const res=[];
      for(const c of r.content.filter(c=>c.type==='tool_use')){
        const t=(opts.tools||[]).find(x=>x.name===c.name);let out;
        try{out=t?await t.execute(c.input||{}):{error:'Herramienta desconocida'}}catch(e){out={error:String(e?.message||e)}}
        res.push({type:'tool_result',tool_use_id:c.id,content:JSON.stringify(out??null)});
      }
      msgs.push({role:'user',content:res});
    }
    return{text:text||'No pude terminar la consulta.',truncated:true};
  }
  window.claude={use:async n=>n==='db'?db:n==='sample'?((await E.aiReady())?sample:null):null};
})();
