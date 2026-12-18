const {Store}=require(require('path').join(__dirname,'..','store.js'));
const M=new Store(':memory:'),A=new Store(':memory:'),B=new Store(':memory:');
const iM={modo:'matriz',suc:'CEDIS',id:'m'},iA={modo:'sucursal',suc:'TOL',id:'a'},iB={modo:'sucursal',suc:'MET',id:'b'};
const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exitCode=1}else console.log('ok',m)};
M.set('productos','P1',{sku:'P1',nombre:'Balata',precio:100});
M.set('precios','TOL__P1',{suc:'TOL',sku:'P1',precio:110});
M.set('usuarios','U1',{nombre:'Ana',perfil:'cajero'});
M.set('inventario','CEDIS__P1',{suc:'CEDIS',sku:'P1',qty:50});
// matriz -> A
let {buffer}=M.buildPackage({tipo:'matriz',inst:iM,destino:'TOL'});
let r=A.applyPackage(buffer,iA);ok(A.get('productos','P1')&&A.get('precios','TOL__P1').precio===110&&A.get('usuarios','U1'),'A recibe catálogo, precio y usuario');
// wrong destino
try{B.applyPackage(buffer,iB);ok(false,'B rechaza paquete de TOL')}catch(e){ok(/TOL/.test(e.message),'B rechaza paquete de TOL')}
// A vende y crea inventario
A.set('inventario','TOL__P1',{suc:'TOL',sku:'P1',qty:9});
A.set('ventas','V-TOL-1',{suc:'TOL',folio:'V-TOL-1',total:110,ts:1});
A.set('productos','P1',{sku:'P1',nombre:'HACK',precio:1}); // sucursal no debe poder cambiar catálogo de la matriz
A.set('traspasos','TR-1',{folio:'TR-1',origen:'MET',destino:'TOL',estado:'solicitado',items:[]});
({buffer}=A.buildPackage({tipo:'sucursal',inst:iA}));
r=M.applyPackage(buffer,iM);
ok(M.get('ventas','V-TOL-1')&&M.get('inventario','TOL__P1').qty===9,'Matriz recibe ventas e inventario de TOL');
ok(M.get('productos','P1').nombre==='Balata','Matriz ignora cambios de catálogo de la sucursal');
ok(M.get('traspasos','TR-1').estado==='solicitado','Matriz recibe traspaso');
// paquete de A intentando escribir datos de MET
A.set('ventas','V-MET-X',{suc:'MET',folio:'X',ts:1});
({buffer}=A.buildPackage({tipo:'sucursal',inst:iA}));M.applyPackage(buffer,iM);
ok(!M.get('ventas','V-MET-X'),'Sucursal no puede mandar datos de otra sucursal');
// matriz -> B: B ve existencias de TOL y el traspaso
({buffer}=M.buildPackage({tipo:'matriz',inst:iM,destino:'MET'}));B.applyPackage(buffer,iB);
ok(B.get('inventario','TOL__P1').qty===9&&B.get('traspasos','TR-1'),'MET ve existencias de TOL y el traspaso pedido');
ok(!B.get('ventas','V-TOL-1'),'MET no recibe ventas de TOL');
// B envía traspaso (en_transito), archivo directo a A
B.set('traspasos','TR-1',{folio:'TR-1',origen:'MET',destino:'TOL',estado:'en_transito',items:[]});
({buffer}=B.buildPackage({tipo:'traspaso',inst:iB,ids:['TR-1']}));A.applyPackage(buffer,iA);
ok(A.get('traspasos','TR-1').estado==='en_transito','TOL recibe traspaso en tránsito por archivo');
// A recibe; luego llega paquete viejo de matriz con 'solicitado' -> no debe retroceder
A.set('traspasos','TR-1',{folio:'TR-1',origen:'MET',destino:'TOL',estado:'recibido',items:[]});
({buffer}=M.buildPackage({tipo:'matriz',inst:iM,destino:'TOL'}));A.applyPackage(buffer,iA);
ok(A.get('traspasos','TR-1').estado==='recibido','Estado de traspaso no retrocede');
// A's own inventory not overwritten by matriz network view
M.set('inventario','TOL__P1',{suc:'TOL',sku:'P1',qty:999});
({buffer}=M.buildPackage({tipo:'matriz',inst:iM,destino:'TOL'}));A.applyPackage(buffer,iA);
ok(A.get('inventario','TOL__P1').qty===9,'La sucursal manda en su propio inventario');
// borrado en matriz viaja
M.del('productos','P1');({buffer}=M.buildPackage({tipo:'matriz',inst:iM,destino:'TOL'}));A.applyPackage(buffer,iA);
ok(!A.get('productos','P1'),'Borrado de producto llega a la sucursal');
// tampering
const zlib=require('zlib');const j=JSON.parse(zlib.gunzipSync(buffer));j.rows[0].data={x:1};
try{A.applyPackage(zlib.gzipSync(JSON.stringify(j)),iA);ok(false,'detecta alteración')}catch(e){ok(/dañado/.test(e.message),'detecta alteración')}
// own package
({buffer}=A.buildPackage({tipo:'sucursal',inst:iA}));try{A.applyPackage(buffer,iA);ok(false,'rechaza propio')}catch(e){ok(true,'rechaza paquete propio')}
console.log(A.query('ventas',{where:[['ts','>=',0]],order:['ts','desc'],limit:5}).length,'query ok');
