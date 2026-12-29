import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import * as D from '../src/nucleo/datos.js';
import {atiende,falloAuto,falloEntrega,guardaAuto,INICIAL,rotulos} from '../src/nucleo/asistente.js';
import {pendientes,metricas} from '../src/nucleo/metricas.js';
import {leer} from './lector-cabina.mjs';
const T=Date.UTC(2026,11,29,18),YO={id:1,rol:'admin',equipo:[1,2]};let k=0;
const arma=(activo=true,plantilla='viajes')=>{
  const db=new DatabaseSync(':memory:'),sql=(q,...p)=>db.prepare(q).all(...p).map(r=>({...r}));D.iniciar(sql,{plantilla});if(activo)D.cambiarAjustes(sql,YO,{auto:{...INICIAL,activo:true,asesor:'Robert'}});
  let t=T;const dice=(texto,o={})=>{t+=o.pasa??60000;const m={wa:'w'+ ++k,de:'cliente',telefono:'50499990000',waId:'',nombre:'Kary 🌸',tipo:'text',texto,creado:t,anuncio:'',...o},x=D.recibir(sql,m,o.llega||t),r=x&&atiende(sql,m,x,o.llega||t);if(r)guardaAuto(sql,r.lead,r.texto,'a'+ ++k,t);return r};
  return{sql,dice,lead:()=>D.lista(sql,YO)[0],etapa:()=>D.ajustes(sql).etapas.find(e=>e.id===D.lista(sql,YO)[0].etapa).nombre,pend:(m=0)=>pendientes(sql,YO,t+m)};
};
test('pregunta todo, deja el lead por cotizar y avisa',()=>{
  const c=arma();let r=c.dice('Hola, vi el anuncio');assert.match(r.texto,/asistente automático[\s\S]*Qué necesitas/);assert.deepEqual(r.botones,['Vuelo u hotel','Paquete o tour','Asesoría de visa']);assert.ok(r.botones.every(b=>b.length<=20));assert.equal(c.etapa(),'Datos incompletos');assert.equal(c.pend().length,0);
  assert.match(c.dice('Vuelo u hotel',{tipo:'interactive'}).texto,/dónde quieres viajar/);assert.match(c.dice('Cancún').texto,/qué ciudad sales/);assert.match(c.dice('sps').texto,/Qué día sales/);assert.match(c.dice('15 de marzo al 19 de marzo').texto,/Cuántas personas/);assert.match(c.dice('2 adultos y 1 niño de 7 años').texto,/A nombre de quién/);
  r=c.dice('Karla Mejía');assert.match(r.texto,/Gracias, Karla/);assert.match(r.texto,/Robert revisa/);assert.doesNotMatch(r.texto,/\$|L \d/);
  const l=c.lead();assert.equal(c.etapa(),'Por cotizar');assert.equal(l.nombre,'Karla Mejía');assert.equal(l.titulo,'Cancún, 15 de marzo al 19 de marzo');assert.deepEqual(c.pend().map(p=>p.tipo),['cotizar']);assert.equal(c.dice('gracias'),null);assert.deepEqual(c.pend().map(p=>p.tipo),['cotizar']);
  /* la cabina de Fly entiende los detalles tal como quedan */
  const x=leer(D.detalle(c.sql,YO,l.id,T).lead.detalle,'2026-12-29');assert.deepEqual([x.nombre,x.destino,x.origen,x.salida,x.regreso,x.adultos,x.ninos],['Karla Mejía','CUN','SAP','2027-03-15','2027-03-19',2,[7]]);
  D.cotizada(c.sql,YO,l.id,{valor:900},T+9e6);assert.equal(c.etapa(),'Cotizada');assert.equal(c.lead().valor,90000);assert.ok(D.detalle(c.sql,YO,l.id,T).actividades.some(a=>a.tipo==='tarea'&&a.texto.includes('seguimiento')));assert.equal(metricas(c.sql,YO,30,T+9e6).respuesta,null);
});
test('aprovecha lo que el cliente ya dijo',()=>{
  let c=arma(),r=c.dice('Info del paquete a Roatán');assert.match(r.texto,/qué ciudad sales/);
  c=arma();r=c.dice('Más información',{anuncio:'Punta Cana todo incluido'});assert.match(r.texto,/qué ciudad sales/);
  c=arma();r=c.dice('*NUEVA SOLICITUD DE COTIZACIÓN*\nFly & Explore\n\n👤 *Cliente:* Ana Paz\n📱 *Teléfono:* +504 9999-0000\n\n🌎 *Destino:* Miami\n*Tipo de viaje:* Ida y vuelta\n📍 *Sale de:* San Pedro Sula\n📅 *Salida:* 10/02/2027\n📅 *Regreso:* 15/02/2027\n\n👥 *Viajeros:* 2\n• Adultos (18-59): 2');
  assert.match(r.texto,/Gracias, Ana/);assert.equal(c.etapa(),'Por cotizar');assert.equal(leer(c.sql('SELECT detalle FROM leads')[0].detalle,'2026-12-29').destino,'MIA');
  c=arma();r=c.dice('Nombre: Luis Paz\nDestino: Cancún\nSale de:\nSalida: 3 de abril\nRegreso: 7 de abril\nAdultos: 2\nNiños:\nEdades:');assert.match(r.texto,/qué ciudad sales/);assert.match(c.dice('Tegucigalpa').texto,/Gracias, Luis/);
  assert.equal(rotulos('hola: quiero viajar'),null);
});
test('precios, dudas y personas',()=>{
  let c=arma();c.dice('Hola');let r=c.dice('¿Cuánto cuesta?');assert.match(r.texto,/Robert te responde eso con tu cotización/);r=c.dice('pero cuánto cuesta');assert.match(r.texto,/Robert sigue contigo/);assert.equal(c.dice('ok'),null);assert.equal(c.pend()[0].tipo,'chat');
  c=arma();c.dice('Hola');assert.match(c.dice('asesor').texto,/le avisé a Robert/);assert.equal(c.pend()[0].tipo,'chat');
  c=arma();c.dice('Hola');assert.match(c.dice('[Audio]',{tipo:'audio'}).texto,/Recibido/);assert.equal(c.dice('hola'),null);
  c=arma();c.dice('Hola, quiero hablar con alguien');assert.equal(c.dice('Cancún'),null);
  c=arma();r=c.dice('Necesito la visa americana');assert.match(r.texto,/qué país/);c.dice('Estados Unidos');c.dice('No');r=c.dice('Mario Paz');assert.match(r.texto,/aprobación la decide el consulado/);assert.equal(c.lead().titulo,'Visa: Estados Unidos');assert.equal(c.pend()[0].tipo,'cotizar');
});
test('se calla cuando escribe una persona, y no toca a quien no debe',()=>{
  let c=arma();c.dice('Hola');c.dice('Te atiendo yo',{de:'equipo'});assert.equal(c.dice('Cancún'),null);
  c=arma();c.dice('Hola');const l=c.lead().id;D.enviado(c.sql,YO,D.porEnviar(c.sql,YO,l,{texto:'Hola'},T+61000),'z1',T+61000);assert.equal(c.dice('Cancún'),null);
  c=arma();c.dice('Hola');D.pausar(c.sql,YO,c.lead().id);assert.equal(c.dice('Cancún'),null);
  c=arma();D.crear(c.sql,YO,{persona:{nombre:'Kary',telefono:'9999-0000'}},T);assert.equal(c.dice('Hola'),null);
  c=arma(false);assert.equal(c.dice('Hola'),null);assert.equal(c.pend()[0].tipo,'chat');
  c=arma();c.dice('Hola');assert.equal(c.pend(3*D.HORA)[0].tipo,'medias');
});
test('atiende leads de antes que nadie contestó, y se activa a mano en los demás',()=>{
  let c=arma(false);c.dice('Hola');D.cambiarAjustes(c.sql,YO,{auto:{...INICIAL,activo:true,asesor:'Robert'}});assert.match(c.dice('Hola').texto,/Qué necesitas/);
  c=arma(false);c.dice('Hola');let l=c.lead().id;assert.throws(()=>D.activar(c.sql,YO,l,T+7e4),e=>e.codigo==='autoApagado');D.enviado(c.sql,YO,D.porEnviar(c.sql,YO,l,{texto:'Hola'},T+61000),'y'+ ++k,T+61000);D.cambiarAjustes(c.sql,YO,{auto:{...INICIAL,activo:true,asesor:'Robert'}});assert.equal(c.dice('Hola'),null);
  assert.match(D.activar(c.sql,YO,l,T+121000).texto,/Qué necesitas/);assert.match(c.dice('Vuelo').texto,/dónde quieres/);assert.throws(()=>D.activar(c.sql,YO,l,T+2*D.DIA),e=>e.codigo==='fueraDeVentana');
  D.tomar(c.sql,YO,l,T+3e5);assert.equal(c.dice('Cancún'),null);
});
test('si Meta no deja contestar, dice por qué y reintenta con el siguiente mensaje',()=>{
  const c=arma();c.dice('Hola');const l=c.lead().id;falloAuto(c.sql,l,T,'metaDestino');assert.equal(D.detalle(c.sql,YO,l,T).autoFallo,'metaDestino');assert.equal(c.pend()[0].tipo,'chat');assert.match(c.dice('Hola').texto,/Qué necesitas/);assert.equal(D.detalle(c.sql,YO,l,T).autoFallo,'');
  const wa=c.sql("SELECT wa FROM mensajes WHERE tipo='auto' ORDER BY id DESC")[0].wa;falloEntrega(c.sql,wa,'metaPago',T);assert.equal(D.detalle(c.sql,YO,l,T).autoFallo,'metaPago');
});
test('varios mensajes seguidos no se toman como respuestas',()=>{
  const c=arma();c.dice('Hola',{creado:T,llega:T+5000});assert.equal(c.dice('quiero ir a Roatán',{creado:T+1000,llega:T+6000}),null);const r=c.dice('Paquete o tour',{creado:T+20000,llega:T+20500});assert.match(r.texto,/qué ciudad sales/);
});
test('otras empresas usan preguntas generales',()=>{const c=arma(true,'general');assert.match(c.dice('Hola').texto,/Qué producto/);assert.match(c.dice('Zapatos').texto,/nombre/);assert.match(c.dice('Ana Paz').texto,/Gracias, Ana/);assert.equal(c.pend()[0].tipo,'cotizar')});
