import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../crm/nucleo.js';
import {EMPRESA} from '../crm/empresa/fly.js';
import {ejemplos} from '../crm/empresa/ejemplos.js';
import {leer} from '../crm/cabina/lector.js';
const T=Date.parse('2026-12-28T18:00:00Z'),L=()=>ejemplos(T),de=n=>L().find(c=>c.cliente.nombre===n);

test('clasifica los cuatro casos',()=>{
  for(const[t,e]of[['¿Cómo hago el depósito?','Comprar'],['Quiero reservar para dos','Comprar'],['¿Cuánto cuesta Cancún?','Duda'],['Lo voy a pensar y te aviso','Se enfrió'],['Me negaron la visa','Persona'],['Quiero mi reembolso','Persona'],['¿Puedo hablar con una persona?','Persona']])assert.equal(N.clasificar(t).etiqueta,e,t);
});
test('un chat sin respuesta se enfría a los 2 días, y uno cerrado no',()=>{assert.equal(N.etiquetaDe(de('Luis Zelaya'),T).etiqueta,'Se enfrió');assert.equal(N.etiquetaDe(de('José Bú'),T).etiqueta,'Comprar')});
test('primero lo que espera respuesta y necesita una persona',()=>assert.deepEqual(N.ordenar(L(),T).slice(0,2).map(c=>c.cliente.nombre),['Marta Lobo','Óscar Pineda']));
test('la ventana de 24 horas se cierra',()=>{assert.equal(N.ventana(de('Óscar Pineda'),T).abierta,true);assert.equal(N.ventana(de('Luis Zelaya'),T).abierta,false)});
test('sabe qué datos faltan',()=>{assert.deepEqual(N.faltantes(de('Karla Mejía')),[]);assert.deepEqual(N.faltantes(de('Daniela Rivas')),['ciudad de salida','fecha de ida','fecha de regreso','cuántas personas viajan']);assert.equal(N.etapaSugerida(de('Karla Mejía')),'')});
test('lee la solicitud de la página web',()=>{
  const d=N.leerMensaje(de('Karla Mejía').mensajes[0].texto,'2026-12-28');
  assert.deepEqual([d.nombre,d.telefono,d.salida,d.destino,d.tipo,d.ida,d.regreso,d.adultos,d.ninos,d.edades],['Karla Mejía','5555-0101','San Pedro Sula','Cancún','Ida y vuelta','2027-02-11','2027-02-15',2,1,'6']);
});
test('la cabina entiende el texto que copia el CRM',()=>{
  const c=de('Luis Zelaya'),r=leer(N.textoCabina(c),'2026-12-28');
  assert.deepEqual([r.nombre,r.telefono,r.origen,r.destino,r.viaje,r.salida,r.regreso,r.adultos,r.ninos],['Luis Zelaya','5555-0105','XPL','RTB','redondo',c.viaje.ida,c.viaje.regreso,2,[4,9]]);
  const m=de('Familia Andino');assert.equal(leer(N.textoCabina(m),'2026-12-28').mayores,2);
});
test('completar no pisa lo escrito ni acepta datos raros',()=>{
  const c=de('Daniela Rivas');const h=N.completar(c,{destino:'Madrid',ida:'mañana',adultos:'2',salida:'San Pedro Sula',ninos:-1,servicio:'Crucero'},EMPRESA.servicios);
  assert.equal(c.viaje.destino,'Punta Cana');assert.deepEqual(h,['ciudad de salida']);
});
test('avisa montos, promesas y datos internos',()=>{
  const c=de('Óscar Pineda');assert.deepEqual(N.revisar('El total es $1,180 (L 31,836).',c),[]);assert.equal(N.revisar('Te lo dejo en $900',c).length,1);assert.equal(N.revisar('Son 1200 dólares',de('Daniela Rivas')).length,1);
  assert.equal(N.revisar('Te garantizamos la visa',c).length,1);assert.equal(N.revisar('Nuestra comisión es aparte',c).length,1);assert.deepEqual(N.revisar('Somos 4 y salimos el 12',c),[]);
});
test('la IA nunca recibe la información interna',()=>{for(const c of L())assert.doesNotMatch(N.pedido(c,EMPRESA,'2026-12-28'),/utilidad|comisi[oó]n|35 ?%|cargo|\$80|\$70/i)});
test('no ofrece una cotización vencida',()=>assert.match(N.pedido(de('Luis Zelaya'),EMPRESA,'2026-12-28'),/Cotización vigente: ninguna/));
test('pendientes y resultados cuadran',()=>{
  const P=N.pendientes(L(),T),de2=t=>P.filter(p=>p.tipo===t).length;assert.deepEqual([de2('Sin contestar'),de2('Cotización por vencer'),de2('Saldo pendiente'),de2('Seguimiento')],[3,1,1,2]);
  const r=N.resultados(L(),EMPRESA.ganadas);assert.deepEqual([r.consultas,r.cotizadas,r.ventas,r.monto],[10,6,3,3720]);assert.equal(r.origen.reduce((a,x)=>a+x.consultas,0),10);
});
