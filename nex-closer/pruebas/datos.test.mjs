import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import * as D from '../src/nucleo/datos.js';
import {atender} from '../src/nucleo/rutas.js';
import {leerAviso} from '../src/whatsapp.js';
const T=Date.UTC(2026,11,28,18),DIA=D.DIA;
const base=(plantilla='general')=>{const db=new DatabaseSync(':memory:'),sql=(q,...p)=>{const s=db.prepare(q);return s.all(...p).map(r=>({...r}))};D.iniciar(sql,{plantilla});return sql};
const ADMIN={id:1,rol:'admin',equipo:[1,2,3]},ANA={id:2,rol:'vendedor',equipo:[1,2,3]},LUIS={id:3,rol:'vendedor',equipo:[1,2,3]};
const falla=(f,codigo)=>assert.throws(f,e=>e instanceof D.Falla&&e.codigo===codigo,codigo);
const nuevo=(sql,yo,d={},t=T)=>D.crear(sql,yo,{persona:{nombre:'Karla Mejía',...d.persona},...d},t);
const etapa=(sql,n)=>D.ajustes(sql).etapas.find(e=>e.nombre===n).id;

test('mismo teléfono, misma persona, dos leads',()=>{
  const sql=base(),a=nuevo(sql,ADMIN,{persona:{nombre:'Karla',telefono:'9999-0000'}}),b=nuevo(sql,ADMIN,{persona:{nombre:'Otra',telefono:'+504 9999 0000'}});
  assert.notEqual(a,b);assert.equal(D.detalle(sql,ADMIN,a,T).persona.telefono,'50499990000');assert.equal(D.detalle(sql,ADMIN,a,T).otros.length,1);
  falla(()=>nuevo(sql,ADMIN,{persona:{nombre:'K'}}),'nombre');falla(()=>nuevo(sql,ADMIN,{persona:{nombre:'Kar',telefono:'123'}}),'telefono');falla(()=>nuevo(sql,ADMIN,{valor:-1}),'valor');falla(()=>nuevo(sql,ADMIN,{origen:'Radio'}),'opcion');
});
test('un vendedor no ve ni toca lo de otro',()=>{
  const sql=base(),a=nuevo(sql,ANA),libre=nuevo(sql,ADMIN,{responsable:null});
  assert.deepEqual(D.lista(sql,LUIS).map(l=>l.id),[libre]);falla(()=>D.detalle(sql,LUIS,a,T),'noExiste');falla(()=>D.cambiar(sql,LUIS,a,{titulo:'x'},T),'noExiste');falla(()=>D.actividad(sql,LUIS,a,{tipo:'nota',texto:'x'},T),'noExiste');
  D.cambiar(sql,LUIS,libre,{responsable:3},T);falla(()=>D.cambiar(sql,LUIS,libre,{responsable:2},T),'permiso');falla(()=>D.borrar(sql,LUIS,libre),'permiso');falla(()=>D.cambiarAjustes(sql,LUIS,{moneda:'USD'}),'permiso');falla(()=>D.cambiar(sql,ADMIN,a,{responsable:99},T),'responsable');
  const t=D.actividad(sql,ANA,a,{tipo:'tarea',texto:'Llamar',para:T},T);falla(()=>D.marcar(sql,LUIS,t,true,T),'noExiste');
});
test('ganar, cobrar y perder',()=>{
  const sql=base('viajes'),a=nuevo(sql,ADMIN,{valor:1180.5});D.cambiar(sql,ADMIN,a,{etapa:etapa(sql,'Confirmada')},T);D.cambiar(sql,ADMIN,a,{etapa:etapa(sql,'Pagada')},T+DIA);
  let l=D.detalle(sql,ADMIN,a,T).lead;assert.equal(l.cerrado,T);assert.equal(l.valor,118050);
  falla(()=>D.cambiar(sql,ADMIN,a,{etapa:etapa(sql,'Perdida')},T),'motivo');D.cambiar(sql,ADMIN,a,{etapa:etapa(sql,'Perdida'),motivo:'Visa'},T+2*DIA);l=D.detalle(sql,ADMIN,a,T).lead;assert.equal(l.cerrado,T+2*DIA);
  D.cambiar(sql,ADMIN,a,{etapa:etapa(sql,'Nuevo')},T);l=D.detalle(sql,ADMIN,a,T).lead;assert.equal(l.cerrado,null);assert.equal(l.motivo,'');
});
test('las métricas cuadran y comparan con el periodo anterior',()=>{
  const sql=base(),G=etapa(sql,'Ganado'),P=etapa(sql,'Perdido');
  const a=nuevo(sql,ANA,{valor:100,origen:'Anuncio'},T-4*DIA);D.cambiar(sql,ANA,a,{etapa:G},T);
  const b=nuevo(sql,LUIS,{valor:50,origen:'Anuncio'},T-3*DIA);D.cambiar(sql,LUIS,b,{etapa:P,motivo:'Precio'},T-DIA);
  nuevo(sql,ANA,{valor:200,etapa:etapa(sql,'Interesado')},T);const v=nuevo(sql,ANA,{valor:70},T-40*DIA);D.cambiar(sql,ANA,v,{etapa:G},T-35*DIA);
  const m=atender(sql,ADMIN,'GET','metricas/30',null,T);assert.deepEqual([m.ahora.nuevos,m.ahora.ganados,m.ahora.perdidos,m.ahora.vendido,m.ahora.tasa,m.ahora.cierre],[3,1,1,10000,.5,4]);
  assert.deepEqual([m.antes.nuevos,m.antes.vendido],[1,7000]);assert.equal(m.serie.length,30);assert.equal(m.serie.reduce((s,x)=>s+x.nuevos,0),3);assert.equal(m.serie.at(-1).ganados,1);
  assert.deepEqual([m.abierto.leads,m.abierto.valor,m.abierto.esperado],[1,20000,10000]);assert.deepEqual(m.origenes[0],{clave:'Anuncio',leads:2,ganados:1,vendido:10000});assert.deepEqual(m.motivos,[{nombre:'Precio',n:1}]);
  assert.equal(atender(sql,LUIS,'GET','metricas/30',null,T).ahora.nuevos,1);assert.equal(atender(sql,ADMIN,'GET','metricas/91',null,T).serie.length,13);falla(()=>atender(sql,ADMIN,'GET','metricas/5000',null,T),'opcion');
});
const aviso=(m,c={},campo='messages')=>({object:'whatsapp_business_account',entry:[{id:'1',changes:[{field:campo,value:{messaging_product:'whatsapp',metadata:{phone_number_id:'777'},contacts:[{profile:{name:'Daniela'},wa_id:'50488880000',...c}],...m}}]}]});
test('un mensaje de WhatsApp crea el lead una sola vez y respeta las 24 horas',()=>{
  const sql=base('viajes'),[x]=leerAviso(aviso({messages:[{from:'50488880000',id:'w1',timestamp:String(T/1000),type:'text',text:{body:'Hola'},referral:{source_type:'ad',headline:'Roatán'}}]}));
  assert.equal(x.numero,'777');assert.equal(D.recibir(sql,x.mensajes[0],T),true);assert.equal(D.recibir(sql,x.mensajes[0],T),false);
  const[l]=D.lista(sql,ADMIN);assert.deepEqual([l.nombre,l.origen,l.ultimoDe,l.responsable],['Daniela','Anuncio','cliente',null]);
  assert.equal(atender(sql,ADMIN,'GET','inicio',null,T).pendientes[0].tipo,'chat');
  const e=D.porEnviar(sql,ADMIN,l.id,{texto:'Hola, Daniela'},T+6e5);assert.equal(e.telefono,'50488880000');D.enviado(sql,ADMIN,e,'w2',T+6e5);D.estadoMensaje(sql,'w2','leido');D.estadoMensaje(sql,'w2','entregado');
  assert.equal(D.detalle(sql,ADMIN,l.id,T).mensajes[1].estado,'leido');assert.equal(atender(sql,ADMIN,'GET','inicio',null,T+6e5).pendientes.length,0);assert.equal(atender(sql,ADMIN,'GET','metricas/7',null,T+6e5).respuesta,10);
  falla(()=>D.porEnviar(sql,ADMIN,l.id,{texto:'x'},T+DIA),'fueraDeVentana');
  D.cambiar(sql,ADMIN,l.id,{etapa:etapa(sql,'Pagada')},T);D.recibir(sql,{...x.mensajes[0],wa:'w3',anuncio:''},T);assert.equal(D.lista(sql,ADMIN).length,2);
});
test('cliente sin teléfono visible, respuesta desde el celular y archivos',()=>{
  const sql=base(),[x]=leerAviso(aviso({messages:[{from_user_id:'HN.1',id:'a1',timestamp:'1',type:'image',image:{caption:'mi pasaporte'}}]},{wa_id:undefined,user_id:'HN.1'}));assert.equal(x.mensajes[0].texto,'[Foto] mi pasaporte');D.recibir(sql,x.mensajes[0],T);
  D.recibir(sql,leerAviso(aviso({messages:[{from:'50477770000',from_user_id:'HN.1',id:'a2',timestamp:'2',type:'text',text:{body:'x'}}]}))[0].mensajes[0],T);const L=D.lista(sql,ADMIN);assert.equal(L.length,1);assert.equal(L[0].telefono,'50477770000');
  const[y]=leerAviso(aviso({message_echoes:[{to:'50477770000',id:'a3',timestamp:String(T/1000),type:'text',text:{body:'Buenas'}}]},{},'smb_message_echoes'));D.recibir(sql,y.mensajes[0],T);assert.equal(D.lista(sql,ADMIN)[0].ultimoDe,'equipo');
  assert.deepEqual(leerAviso({object:'otro'}),[]);assert.deepEqual(leerAviso(null),[]);
});
test('ajustes: no deja etapas sin salida ni borra una con leads',()=>{
  const sql=base(),E=D.ajustes(sql).etapas;nuevo(sql,ADMIN);falla(()=>D.cambiarAjustes(sql,ADMIN,{etapas:E.slice(1)}),'etapaConLeads');falla(()=>D.cambiarAjustes(sql,ADMIN,{etapas:E.filter(e=>e.tipo!=='ganada')}),'etapas');
  const r=atender(sql,ADMIN,'PUT','ajustes',{etapas:[E[0],{nombre:'Visita',prob:40,tipo:'abierta'},...E.slice(2)]},T);assert.deepEqual(r.etapas.map(e=>e.nombre).slice(0,3),['Nuevo','Visita','Interesado']);
});
test('borrar un lead quita también sus datos personales si era el único',()=>{const sql=base(),a=nuevo(sql,ADMIN,{persona:{nombre:'Ana',telefono:'99990000'}});D.borrar(sql,ADMIN,a);assert.equal(sql('SELECT COUNT(*) n FROM personas')[0].n,0)});
const con=(yo,montos)=>({...yo,montos}),claves=(x,k)=>[...JSON.stringify(x).matchAll(new RegExp(`"${k}":([^,}]+)`,'g'))].map(m=>m[1]);
test('montos: todos, solo los propios o ninguno',()=>{
  const sql=base(),G=etapa(sql,'Ganado'),a=nuevo(sql,ANA,{valor:100});D.cambiar(sql,ANA,a,{etapa:G},T);const b=nuevo(sql,LUIS,{valor:40});D.cambiar(sql,LUIS,b,{etapa:G},T);nuevo(sql,ANA,{valor:30});
  const m=(x)=>atender(sql,con(ANA,x),'GET','metricas/30',null,T).ahora;assert.equal(m('todos').vendido,14000);assert.equal(m('propios').vendido,10000);assert.equal(m('ninguno').vendido,null);assert.equal(m('ninguno').ganados,1);
  const N=con(ANA,'ninguno');for(const r of['inicio','metricas/30','metricas/91','leads','leads/'+a]){const x=atender(sql,N,'GET',r,null,T);for(const k of['valor','vendido','esperado'])assert.ok(claves(x,k).every(v=>v==='null'),r+' '+k)}
  falla(()=>D.cambiar(sql,N,a,{valor:5},T),'permiso');falla(()=>nuevo(sql,N,{valor:5}),'permiso');assert.ok(nuevo(sql,N));
  assert.equal(D.lista(sql,con(ANA,'todos')).some(l=>l.id===b),false);   // ver el total no abre los leads ajenos
});
test('a un cliente asignado solo le escribe su asesor',()=>{
  const sql=base(),tel='50499990000',llega=(wa,t=T)=>D.recibir(sql,{wa,de:'cliente',telefono:tel,nombre:'Karla',tipo:'text',texto:'Hola '+wa,creado:t},t),env=(yo,id)=>D.porEnviar(sql,yo,id,{texto:'Hola'},T);
  llega('c1');const id=D.lista(sql,ADMIN)[0].id;env(ANA,id);assert.equal(D.detalle(sql,ANA,id,T).lead.responsable,2);          // contestar lo deja a su nombre
  falla(()=>env(LUIS,id),'noExiste');falla(()=>env(ADMIN,id),'chatAjeno');assert.equal(D.detalle(sql,ADMIN,id,T).mensajes.length,1);assert.equal(D.detalle(sql,ADMIN,id,T).chat.escribir,false);
  falla(()=>nuevo(sql,LUIS,{persona:{nombre:'Karla',telefono:tel}}),'clienteAjeno');                                             // ni creando otro lead con el mismo teléfono
  const libre=nuevo(sql,ADMIN,{persona:{nombre:'Karla',telefono:tel},responsable:null});assert.equal(D.detalle(sql,LUIS,libre,T).mensajes.length,0);assert.equal(D.lista(sql,LUIS)[0].ultimoTexto,null);
  falla(()=>env(LUIS,libre),'chatAjeno');falla(()=>D.cambiar(sql,LUIS,libre,{responsable:3},T),'clienteAjeno');falla(()=>D.cambiar(sql,LUIS,libre,{persona:{telefono:'99991111'}},T),'clienteAjeno');falla(()=>D.tomar(sql,LUIS,libre,T),'permiso');
  D.cambiar(sql,ANA,id,{etapa:etapa(sql,'Ganado')},T);D.borrar(sql,ADMIN,libre);llega('c2');const otro=D.lista(sql,ADMIN).find(l=>l.id!==id);assert.equal(otro.responsable,2);   // el que vuelve le llega a su asesor
  D.tomar(sql,ADMIN,otro.id,T);assert.ok(env(ADMIN,otro.id));assert.equal(D.detalle(sql,ADMIN,id,T).lead.responsable,2);falla(()=>env(ANA,id),'chatAjeno');assert.equal(D.detalle(sql,ANA,id,T).mensajes.length,0);   // la venta cerrada sigue siendo de Ana
  D.cambiar(sql,ADMIN,otro.id,{responsable:3},T);assert.ok(env(LUIS,otro.id));falla(()=>env(ADMIN,otro.id),'chatAjeno');
});
