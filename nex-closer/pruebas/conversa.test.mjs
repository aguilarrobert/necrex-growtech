import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import * as D from '../src/nucleo/datos.js';
import * as C from '../src/nucleo/conversa.js';
import {atiende,guardaAuto,INICIAL} from '../src/nucleo/asistente.js';
import {pendientes} from '../src/nucleo/metricas.js';
import {SABER_FLY} from '../src/saber-fly.js';
const T=Date.UTC(2026,11,29,18),YO={id:1,rol:'admin',equipo:[1]};let k=0;
const base=(auto={})=>{const db=new DatabaseSync(':memory:'),sql=(q,...p)=>db.prepare(q).all(...p).map(r=>({...r}));D.iniciar(sql,{plantilla:'viajes'});D.siembra(sql,SABER_FLY);D.cambiarAjustes(sql,YO,{auto:{...INICIAL,activo:true,ia:true,asesor:'Robert',...auto}});return sql};
const V={servicio:'',destino:'',zona:'',origen:'',fechas:'',dias:'',viajeros:'',edades:'',pais:'',antes:'',nombre:'',notas:''},di=(mensaje,datos={},x={})=>({mensaje,datos:{...V,...datos},accion:'seguir',motivo:'',sin_respuesta:'',...x});
const chat=sql=>{let t=T,lead;const entra=(texto,o={})=>{t+=60000;const m={wa:'c'+ ++k,de:'cliente',telefono:'50499990000',waId:'',nombre:'Isaac',tipo:'text',texto,creado:t,anuncio:'',...o},x=D.recibir(sql,m,t);lead=x.lead;return{m,x}};
  return{entra,ahora:()=>t,lead:()=>lead,dice(texto,r,o){const{m,x}=entra(texto,o);if(!C.toca(sql,m,x,t))return null;const p=C.turno(sql,lead,m.wa,'Fly & Explore',t+5000),s=C.responde(sql,lead,m.wa,r,t+6000);if(s)guardaAuto(sql,s.lead,s.texto,'r'+ ++k,t+6000);return{p,s}}}};
test('la conversación de Isaac, con reglas',()=>{
  const sql=base({ia:false}),c=chat(sql),d=(x,o)=>{const{m,x:y}=c.entra(x,o),s=atiende(sql,m,y,c.ahora());if(s)guardaAuto(sql,s.lead,s.texto,'a'+ ++k,c.ahora()+1);return s&&s.texto};
  d('Hola');assert.match(d('Paquete o tour'),/dónde/);let r=d('Quiero ver qué tours tiene para europa');assert.match(r,/te cuenta las opciones de Europa/);assert.match(r,/países o ciudades/);
  assert.match(d('España e Italia'),/ciudad sales/);assert.match(d('San Pedro Sula'),/Qué día/);assert.match(d('Quiero salir en semana santa'),/cuántos días/);assert.match(d('10 días'),/Cuántas personas/);
  assert.match(d('Pues de momento saldré yo con mi novia, mi mamá y mi hermano pequeño'),/Qué edad/);assert.match(d('9 años'),/nombre/);r=d('Isaac Aguilar');assert.match(r,/un paquete a Europa \(España e Italia\), saliendo de San Pedro Sula/);assert.match(r,/4 personas/);
  const l=D.lista(sql,YO)[0];assert.equal(l.titulo,'Europa, Semana santa');assert.match(d('Me gustaría conocer Roma sin falta'),/Anotado/);assert.match(D.detalle(sql,YO,l.id,T).lead.detalle,/Notas: Me gustaría conocer Roma/);assert.equal(D.detalle(sql,YO,l.id,T).lead.detalle.match(/Destino/g).length,1);assert.equal(d('gracias'),null);assert.equal(pendientes(sql,YO,c.ahora())[0].tipo,'cotizar');
});
test('la conversación de Isaac, con IA: guarda datos limpios y sigue contestando después de tenerlos',()=>{
  const sql=base(),c=chat(sql);let r=c.dice('Quiero ver qué tours tiene para europa',di('¡Hola! Soy el asistente virtual de Fly & Explore. Sí armamos recorridos por España, Italia y Francia. ¿Cuáles te llaman la atención?',{servicio:'Paquete o tour',destino:'Europa'}));
  assert.match(r.p.fijo,/TOURS POR EUROPA/);assert.doesNotMatch(r.p.fijo,/\$80|35%/);assert.match(r.p.ahora,/21 de marzo al 28 de marzo de 2027/);assert.equal(r.p.mensajes[0].role,'user');
  r=c.dice('Italia. Salimos en semana santa de SPS, yo con mi novia, mi mamá y mi hermano pequeño',di('Me gusta el plan, son 4. ¿Qué edad tiene tu hermano?',{zona:'Italia',origen:'San Pedro Sula',fechas:'Semana Santa, del 21 al 28 de marzo de 2027',viajeros:'3 adultos y 1 menor'}));assert.match(r.p.ahora,/destino: Europa/);assert.equal(r.p.mensajes.length,3);
  r=c.dice('9, soy Isaac Aguilar',di('¡Listo, Isaac! Robert prepara la cotización.',{edades:'9 años',nombre:'Isaac Aguilar'},{accion:'listo'}));let l=D.lista(sql,YO)[0];assert.equal(l.auto,'listo');assert.equal(l.nombre,'Isaac Aguilar');assert.equal(D.ajustes(sql).etapas.find(e=>e.id===l.etapa).nombre,'Por cotizar');assert.equal(pendientes(sql,YO,c.ahora())[0].tipo,'cotizar');
  r=c.dice('Queremos ver el Coliseo. ¿Incluye guía?',di('Buenísimo, lo anoto. Lo del guía te lo confirma Robert.',{notas:'Quieren ver el Coliseo'},{sin_respuesta:'¿Los tours incluyen guía?'}));assert.ok(r.s);const det=D.detalle(sql,YO,l.id,T).lead.detalle;assert.match(det,/Coliseo/);assert.equal(det.match(/Destino/g).length,1);assert.equal(C.saberes(sql)[0].pregunta,'¿Los tours incluyen guía?');
  C.ensena(sql,YO,{id:C.saberes(sql)[0].id,pregunta:'¿Los tours incluyen guía?',respuesta:'Depende del tour, Robert te lo confirma.'},T);assert.match(C.armar(sql,{empresa:'Fly',historia:[{de:'cliente',texto:'hola'}]},T).fijo,/Depende del tour/);
  D.enviado(sql,YO,D.porEnviar(sql,YO,l.id,{texto:'Hola Isaac, soy Robert'},c.ahora()),'h1',c.ahora());assert.equal(c.dice('gracias',di('x')),null);
});
test('lo que no puede decir',()=>{
  const m=(t,c='')=>C.reparo(t,c,SABER_FLY);
  for(const t of['Cuesta US$ 850','Desde $700 por persona','Son L 21,000','unos 900 dólares','como mil dólares'])assert.equal(m(t),'precio',t);
  for(const t of['Tu visa será aprobada','Te garantizamos la visa'])assert.equal(m(t),'visa',t);assert.equal(m('Tu reserva queda confirmada'),'reserva');assert.equal(m('Mira https://estafa.com'),'enlace');
  for(const t of['Son 4 días y 3 noches','No podemos garantizar la visa, eso lo decide el consulado','Salen el 21 de marzo y son 4 viajeros','La reserva se confirma con un anticipo'])assert.equal(m(t),'',t);assert.equal(m('Anoto tu presupuesto de $1,500','tengo $1500'),'');
  const sql=base(),z=C.revisa(sql,di('Sale en $500',{destino:'Cancún'},{accion:'listo'}),{});assert.equal(z.accion,'seguir');assert.match(z.mensaje,/Robert/);assert.doesNotMatch(z.mensaje,/500/);assert.equal(z.reparo,'precio');
});
test('tope de gasto, límite por cliente, caída y persona',()=>{
  let sql=base({tope:1}),c=chat(sql);C.suma(sql,999999,T);assert.ok(c.dice('Hola',di('¡Hola!')));C.suma(sql,1,T);assert.equal(c.dice('Cancún',di('x')),null);assert.equal(C.gasto(sql,T+40*D.DIA).usd,0);assert.equal(C.gasto(sql,T).veces,2);
  sql=base();c=chat(sql);for(let i=0;i<40;i++)assert.ok(c.dice('hola '+i,di('ok '+i)),i);assert.equal(c.dice('otra',di('x')),null);
  sql=base();c=chat(sql);let r=c.dice('Hola',null);assert.match(r.s.texto,/Qué necesitas/);r=c.dice('Quiero ir a Cancún',di('¡Buenísimo! ¿De dónde sales?',{destino:'Cancún',servicio:'Paquete o tour'}));r=c.dice('de Tegus',null);assert.match(r.s.texto,/ciudad sales/);
  r=c.dice('pásame con alguien',di('Robert sigue contigo.',{},{accion:'persona',motivo:'Pide una persona'}));assert.equal(D.lista(sql,YO)[0].auto,'persona');assert.equal(pendientes(sql,YO,c.ahora())[0].tipo,'chat');assert.equal(c.dice('hola?',di('x')),null);
  sql=base();c=chat(sql);const{m,x}=c.entra('Hola');C.toca(sql,m,x,c.ahora());assert.equal(pendientes(sql,YO,c.ahora()+6e4).length,0);assert.equal(pendientes(sql,YO,c.ahora()+4*6e4)[0].tipo,'chat');c.entra('otra cosa');assert.equal(C.turno(sql,x.lead,m.wa,'Fly',c.ahora()),null);
});
test('Semana Santa',()=>{assert.equal(C.semanaSanta(T),'del 21 de marzo al 28 de marzo de 2027');assert.equal(C.semanaSanta(Date.UTC(2027,3,5)),'del 9 de abril al 16 de abril de 2028')});
