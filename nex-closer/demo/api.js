/* DEMOSTRACIÓN: la misma base de datos y las mismas reglas del servidor, corriendo en el navegador con clientes inventados.
   Solo se imitan aquí la cuenta, el equipo, las empresas y el envío por WhatsApp. */
import * as D from './nucleo/datos.js';
import {atender} from './nucleo/rutas.js';
import {atiende,guardaAuto} from './nucleo/asistente.js';
import {PLANTILLAS} from './nucleo/plantillas.js';
export const DEMO=true;
const H=D.HORA,DIA=D.DIA,T0=Date.now();
const SQL=await window.initSqlJs({locateFile:()=>'sql-wasm.wasm'});
function base(plantilla){
  const db=new SQL.Database(),sql=(q,...p)=>{const s=db.prepare(q),R=[];try{s.bind(p);while(s.step())R.push(s.getAsObject())}finally{s.free()}return R};
  D.iniciar(sql,{plantilla});return sql;
}
const PERSONAS=[{id:1,nombre:'Robert Aguilar',correo:'robert@ejemplo.com',rol:'admin',montos:'todos',activo:true},{id:2,nombre:'Claudia de ejemplo',correo:'claudia@ejemplo.com',rol:'vendedor',montos:'propios',activo:true}];
const EMP=[{id:'fly',nombre:'Fly & Explore',plantilla:'viajes',equipo:PERSONAS,sql:base('viajes'),activa:true,creado:T0-100*DIA},{id:'demo2',nombre:'Empresa de ejemplo',plantilla:'general',equipo:[PERSONAS[0]],sql:base('general'),activa:true,creado:T0-20*DIA}];
let dentro=false,E=EMP[0],n=0,YO=PERSONAS[0];const mia=e=>e.equipo.find(u=>u.id===YO.id);

(function llena(){
  const sql=EMP[0].sql,et=x=>D.ajustes(sql).etapas.find(e=>e.nombre===x).id,yo=id=>({id,rol:'admin',equipo:[1,2]});
  /* días desde que llegó, nombre, qué quiere, valor, origen, responsable, etapa, días desde que se movió, motivo */
  const L=[[52,'Sofía Martínez','Paquete Roatán para 4',1320,'Referido',1,'Viaje realizado',44],[47,'Mario Euceda','Vuelo a Miami',610,'Instagram',2,'Viaje realizado',41],[45,'Lucía Banegas','Vuelo a Madrid',1980,'Anuncio',1,'Perdida',36,'Precio'],[39,'Héctor Pavón','Cancún, 4 días',1450,'Anuncio',2,'Pagada',33],
    [27,'Gabriela Funes','Vuelo a Houston',760,'Web',2,'Pagada',21],[25,'Ramón Castellanos','Vuelo a Nueva York',2100,'Facebook',1,'Perdida',18,'Precio'],[22,'Diana Rosales','Punta Cana para 2',1890,'Anuncio',1,'Pagada',15],[19,'Iván Maradiaga','Asesoría de visa',120,'TikTok',2,'Perdida',12,'No contestó'],[17,'José Bú','Vuelo y hotel en Panamá',1640,'Directo',1,'Confirmada',6],[13,'Paola Reyes','Paquete Roatán para 2',690,'Anuncio',2,'Confirmada',3],
    [12,'Familia Andino','Tour por Europa',7400,'Instagram',1,'En seguimiento',2],[11,'Luis Zelaya','Paquete Roatán para 4',940,'TikTok',2,'En seguimiento',8],[8,'Óscar Pineda','Dos boletos a Miami',1180,'Referido',1,'Cotizada',1],[6,'Carmen Villeda','Cancún en Semana Santa',2350,'Anuncio',2,'Cotizada',3],[4,'Karla Mejía','Cancún con hotel, 3 personas',1720,'Web',1,'Por cotizar',1],[3,'Nelson Aguilera','Vuelo a Los Ángeles',0,'Facebook',2,'Por cotizar',2],[2,'Marta Lobo','Asesoría de visa',120,'Facebook',1,'Datos incompletos',1]];
  L.forEach(([a,nombre,titulo,valor,origen,resp,etapa,b,motivo],i)=>{const id=D.crear(sql,yo(resp),{persona:{nombre,telefono:'5555-01'+String(i+10)},titulo,valor,origen},T0-a*DIA);if(etapa!=='Nuevo')D.cambiar(sql,yo(resp),id,{etapa:et(etapa),motivo},T0-b*DIA)});
  const id=x=>D.lista(sql,yo(1)).find(l=>l.nombre===x),chat=(tel,nombre,M,anuncio='')=>M.forEach(([de,h,texto])=>D.recibir(sql,{wa:'d'+ ++n,de,telefono:tel,waId:'',nombre,tipo:'text',texto,creado:T0-h*H,anuncio},T0-h*H));
  const de=x=>id(x).telefono;
  chat(de('Óscar Pineda'),'',[['cliente',190,'Buenas, me recomendó mi primo. Quiero dos boletos a Miami.'],['equipo',189.4,'Hola Óscar, con gusto. ¿Qué fechas tienes en mente?'],['cliente',188,'Del 27 de enero al 3 de febrero'],['equipo',26,'Te envié la cotización en PDF.'],['cliente',.6,'Me parece bien. ¿Cómo hago el depósito para apartar?']]);
  chat(de('Marta Lobo'),'',[['cliente',46,'Hola, ¿ayudan con la visa americana?'],['equipo',45.2,'Hola Marta, sí. Te orientamos con los documentos. La decisión es del consulado.'],['cliente',1.3,'Ya me la negaron una vez, ¿puedo volver a intentar?']]);
  chat(de('Luis Zelaya'),'',[['cliente',260,'Precio del paquete a Roatán para 4'],['equipo',258,'Hola Luis, claro. ¿Desde qué ciudad salen?'],['cliente',210,'De Tegucigalpa. Lo voy a pensar'],['equipo',200,'Con gusto, quedo atento.']]);
  chat('50455550191','Daniela Rivas',[['cliente',4.8,'¡Hola! Vi el anuncio de Punta Cana, ¿cuánto cuesta para dos?']],'Punta Cana todo incluido');
  chat('50455550192','Kevin Orellana',[['cliente',.2,'Buenas, ¿tienen vuelos a San Salvador?']]);
  /* dos chats atendidos por el asistente: uno a medias y otro listo para cotizar */
  D.cambiarAjustes(sql,yo(1),{saber:'QUIÉNES SOMOS: agencia de viajes en San Pedro Sula (ejemplo).\nTOURS POR EUROPA: España, Francia e Italia. Un solo país o varios.\nCÓMO SE COMPRA: el asesor manda la cotización por WhatsApp y vale 3 días.'});
  D.cambiarAjustes(sql,yo(1),{auto:{activo:true,asesor:'Robert',saludo:D.ajustes(sql).auto.saludo.replace('{empresa}','Fly & Explore').replace('{asesor}','Robert'),cierre:D.ajustes(sql).auto.cierre.replace('{asesor}','Robert')}});
  const bot=(telefono,nombre,h,T)=>T.forEach((texto,i)=>{const t=T0-h*H+i*6e4,m={wa:'d'+ ++n,de:'cliente',telefono,waId:'',nombre,tipo:'text',texto,creado:t,anuncio:''},x=D.recibir(sql,m,t),r=x&&atiende(sql,m,x,t);if(r)guardaAuto(sql,r.lead,r.texto,'d'+ ++n,t+1000)});
  bot('50455550193','Andrea Mejía',.5,['Hola, quiero info de Roatán','Paquete o tour','San Pedro Sula','Del 15 al 18 de marzo','2 adultos y 1 niño de 7 años','Andrea Mejía']);
  bot('50455550194','Carlos Interiano',.1,['Buenas, quiero viajar a Medellín','Vuelo u hotel']);
  const hoy=(x,tipo,texto,para)=>D.actividad(sql,yo(1),id(x).id,{tipo,texto,para},T0-20*H);
  hoy('Familia Andino','llamada','Llamar para resolver dudas del itinerario',T0-2*H);hoy('Karla Mejía','tarea','Enviar cotización con dos hoteles',T0+3*H);hoy('José Bú','tarea','Cobrar el saldo antes de emitir',T0+2*DIA);hoy('Familia Andino','nota','Viajan 4 adultos y prefieren salir en junio');
  D.crear(EMP[1].sql,{id:1,rol:'admin',equipo:[1]},{persona:{nombre:'Cliente de ejemplo',telefono:'5555-0199'},titulo:'Primera compra',valor:2500,origen:'Instagram'},T0-DIA);
})();

const copia=x=>JSON.parse(JSON.stringify(x));let wa=false;
const estadoWa=()=>({conectado:wa,numero:'+504 5555-0100',nombre:'Número de ejemplo',ultimo:T0-12*6e4,aviso:'https://tu-dominio.com/webhooks/whatsapp',faltan:[]});
const sesion=()=>({yo:{...mia(E),plataforma:YO.id===1,temporal:false},empresa:{id:E.id,nombre:E.nombre},empresas:EMP.filter(e=>e.activa&&mia(e)).map(e=>({id:e.id,nombre:e.nombre})),equipo:E.equipo,whatsapp:wa||E.id==='fly'?{numero:estadoWa().numero,prueba:false}:null});
function responde(ruta,m,d){
  const[a,b,c]=ruta.split('/');
  if(a==='sesion')return dentro?sesion():{yo:null};
  if(a==='entrar'){dentro=true;YO=PERSONAS[0];return{}}if(a==='como'){YO=E.equipo.find(u=>u.id===d.id);return{}}   // 'como' solo existe aquí, para probar los permisos
  if(a==='salir'){dentro=false;return{}}if(a==='clave')return{};
  if(a==='empresa'){E=EMP.find(e=>e.id===d.id);return{}}
  if((a==='whatsapp'||a==='equipo'&&m!=='GET')&&mia(E).rol!=='admin'||a==='empresas'&&YO.id!==1)throw new D.Falla('permiso',403);
  if(a==='empresas'){
    if(m==='POST'){if(EMP.some(e=>e.nombre.toLowerCase()===d.nombre.toLowerCase()))throw new D.Falla('empresaExiste');const ya=d.admin.correo.toLowerCase()===PERSONAS[0].correo;EMP.push({id:'e'+ ++n,nombre:d.nombre,plantilla:d.plantilla,equipo:[ya?PERSONAS[0]:{id:100+n,...d.admin,clave:undefined,rol:'admin',activo:true}],sql:base(d.plantilla),activa:true,creado:Date.now()})}
    if(m==='PUT')EMP.find(e=>e.id===b).activa=d.activa;
    return{empresas:EMP.map(e=>({id:e.id,nombre:e.nombre,activa:e.activa,creado:e.creado,usuarios:e.equipo.length,whatsapp:e.id==='fly'&&wa?estadoWa().numero:null})),plantillas:Object.entries(PLANTILLAS).map(([id,p])=>({id,nombre:p.nombre}))};
  }
  if(a==='equipo'){
    if(m==='POST'){if(E.equipo.some(u=>u.correo===d.correo))throw new D.Falla('yaEsta');E.equipo.push({id:100+ ++n,nombre:d.nombre,correo:d.correo,rol:d.rol,montos:d.montos,activo:true})}
    if(m==='PUT'){const u=E.equipo.find(u=>u.id===+b);if('activo'in d)u.activo=d.activo;if(d.rol)u.rol=d.rol;if(d.montos)u.montos=d.montos}return{equipo:E.equipo};
  }
  if(a==='whatsapp'&&b==='revisar')return{pasos:['clave','cuenta','desvio','secreto','direccion','mensajes'].map(id=>({id,bien:true,arreglado:false})),numero:estadoWa().numero,ultimo:estadoWa().ultimo,avisos:[{clase:'mensaje',veces:24,ultimo:estadoWa().ultimo,detalle:''},{clase:'estado',veces:61,ultimo:estadoWa().ultimo,detalle:'leido'}]};
  if(a==='whatsapp'){if(m==='PUT')wa=true;if(m==='DELETE')wa=false;return estadoWa()}
  const yo={id:YO.id,rol:mia(E).rol,montos:mia(E).montos,equipo:E.equipo.filter(u=>u.activo).map(u=>u.id)};
  if(a==='asistente'&&b==='practica')throw new D.Falla('iaFalta');if(a==='asistente')return{...atender(E.sql,yo,m,ruta,d),clave:false};
  if(a==='leads'&&c==='mensajes'){const e=D.porEnviar(E.sql,yo,b,d,Date.now());D.enviado(E.sql,yo,e,'d'+ ++n,Date.now());return D.detalle(E.sql,yo,b,Date.now())}
  if(a==='leads'&&c==='activar'){const s=D.activar(E.sql,yo,b,Date.now());guardaAuto(E.sql,s.lead,s.texto,'d'+ ++n,Date.now());return atender(E.sql,yo,'GET',`leads/${b}`,null)}
  if(a==='leads'&&c==='documento'){const n0=d.get('pdf').name,e=D.porEnviar(E.sql,yo,b,{texto:d.get('texto')||n0},Date.now());D.enviado(E.sql,yo,{...e,texto:`[Documento] ${n0}\n${d.get('texto')}`},'d'+ ++n,Date.now());return atender(E.sql,yo,'POST',`leads/${b}/cotizada`,{pdf:true,valor:d.get('valor')||''})}
  return atender(E.sql,yo,m,ruta,d);
}
export async function api(ruta,metodo='GET',cuerpo){try{return copia(responde(ruta,metodo,cuerpo instanceof FormData?cuerpo:cuerpo&&copia(cuerpo)))}catch(e){if(e instanceof D.Falla)throw{error:e.codigo,campo:e.campo};console.error(e);throw{error:'interno'}}}
