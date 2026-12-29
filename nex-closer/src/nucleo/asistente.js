/* ASISTENTE AUTOMÁTICO: saluda, pregunta los datos y deja el lead listo para cotizar. Son reglas fijas, sin IA: no cuesta por uso.
   Nunca da precios, no promete visas y se calla en cuanto una persona del equipo escribe.
   Solo atiende a clientes que nadie tiene asignados y a los que nadie ha contestado, o donde alguien del equipo lo activa. Estados: 'pregunta' (está preguntando), 'listo' (falta cotizar), 'persona' (lo sigue el equipo). */
import {ajustes,anota,Falla,texto} from './datos.js';
const limpio=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[*_~]/g,'').trim();
const mayus=x=>x.charAt(0).toUpperCase()+x.slice(1);
const DESTINOS=['Roatán','Utila','Guanaja','Cancún','Punta Cana','Panamá','Medellín','Bogotá','Cartagena','Colombia','Río de Janeiro','Brasil','Buenos Aires','Argentina','Santiago de Chile','Chile','Machu Picchu','Lima','Perú','Ciudad de México','Guadalajara','México','Houston','Miami','Nueva York','Los Ángeles','Orlando','Las Vegas','San Francisco','Washington','Chicago','Boston','Estados Unidos','España','Madrid','Portugal','Francia','París','Italia','Roma','Países Bajos','Bélgica','Alemania','Europa','China','Japón','Corea del Sur','Tailandia','Singapur','San Salvador','Guatemala','Costa Rica','Suramérica','Asia','Caribe'];
const destinoEn=t=>{const s=` ${limpio(t).replace(/[^a-z0-9]+/g,' ')} `;let r=s;const L=[...DESTINOS].sort((a,b)=>b.length-a.length).filter(d=>{const x=` ${limpio(d)} `,i=r.indexOf(x);if(i<0)return false;r=r.replace(x,' | ');return true});return L.sort((a,b)=>s.indexOf(limpio(a))-s.indexOf(limpio(b))).slice(0,6).join(', ').replace(/, ([^,]+)$/,' y $1')};
/* de una frase deja solo el lugar: "Quiero ver qué tours tiene para Europa" es Europa */
const lugar=t=>{const d=destinoEn(t);if(d&&t.split(/\s+/).length>3)return d;return mayus(t.replace(/^.*\b(quiero|quisiera|queremos|gustar[ií]a|pens[aá]\w*|planea\w*)\b.*?\b(ir|viajar|conocer|visitar)\b\s*(a|al|para|hacia)?\s*/i,'').replace(/^(a|para|hacia)\s+/i,'')||t)};
const REGION=/^(Europa|Asia|Suramérica|Caribe)$/,PREGUNTA=/[?¿]|\b(que|cuales)\b.*\b(tours?|paquetes?|opciones|destinos|ofertas?|promocion\w*)\b|\b(tienen?|hay|ofrecen?)\b.*\b(tours?|paquetes?|opciones|destinos|ofertas?|promocion\w*)\b/;
/* "yo con mi novia, mi mamá y mi hermano pequeño" son 4 personas */
const PAR='novi[oa]|espos[oa]|marido|mujer|pareja|mama|papa|madre|padre|herman[oa]|hermanit[oa]|hij[oa]|hijit[oa]|abuel[oa]|ti[oa]|prim[oa]|amig[oa]|suegr[oa]|sobrin[oa]|cunad[oa]|niet[oa]|bebe';
const viajan=(s,t)=>{const n=(s.match(new RegExp(`\\b(${PAR})\\b`,'g'))||[]).length;return n&&!/\d|\b(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b|\b(hijos|hermanos|papas|padres|amig[oa]s|primos|tios|abuelos|sobrinos)\b/.test(s)?`${n+1} personas: ${t}`:t};
const DUDA=/[?¿]|\b(precios?|cuanto|cuesta|costos?|vale|valor|tarifas?)\b/,PIDE=/\b(asesora?|humano|agente)\b|hablar con|que me (llamen|llame)|\bllam(ame|enme)\b/;
const MES='ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic',CANT='\\d|\\b(un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|solo yo|sola|pareja|yo)\\b';
/* pregunta: lo que se envía. vale: devuelve el dato si la respuesta sirve, o '' si no se entiende */
const P={
  servicio:{pregunta:'¿Qué necesitas?',botones:['Vuelo u hotel','Paquete o tour','Asesoría de visa'],vale:s=>/\bvisa/.test(s)?'Asesoría de visa':/paquete|tour|todo incluido/.test(s)?'Paquete o tour':/vuelo|hotel|boleto|pasaje|hosped/.test(s)?'Vuelo u hotel':''},
  destino:{pregunta:'¿A dónde quieres viajar?',vale:(s,t)=>DUDA.test(s)||/^(hola|buenas|buenos dias|ok|si|no)\W*$/.test(s)||s.length>60?destinoEn(t):lugar(t)},
  zona:{pregunta:'¡Buen destino! ¿Qué países o ciudades te gustaría conocer? Si todavía no sabes, no hay problema.',vale:(s,t)=>/^(hola|buenas|ok)\W*$/.test(s)||s.length>200?'':mayus(t)},
  origen:{pregunta:'¿De qué ciudad sales?',botones:['San Pedro Sula','Tegucigalpa'],vale:(s,t)=>/san pedro|\bsps\b/.test(s)?'San Pedro Sula':/teguci|\btgu\b|palmerola|comayagua/.test(s)?'Tegucigalpa':DUDA.test(s)||s.length>60||s.length<3?'':mayus(t)},
  fechas:{pregunta:'¿Qué día sales y qué día regresas? Si es solo ida, dime solo la salida.',vale:(s,t)=>new RegExp(`\\d|\\b(${MES})|flexible|no se|todavia|aun no|semana|fin de|proxim|navidad|fin de ano|verano`).test(s)&&s.length<200?t.replace(/^.*?(?=semana santa|fin de año|navidad)/i,'').replace(/^./,x=>x.toUpperCase()):''},
  dias:{pregunta:'¿Como cuántos días te gustaría viajar? ¿Tus fechas son flexibles?',vale:(s,t)=>s.length<200&&!/^(hola|ok)\W*$/.test(s)?t:''},
  viajeros:{pregunta:'¿Cuántas personas viajan? Cuéntame cuántos adultos y cuántos niños, con sus edades.',vale:(s,t)=>(new RegExp(CANT).test(s)||new RegExp(`\\b(${PAR})s?\\b`).test(s))&&s.length<200?viajan(s,t):''},
  edades:{pregunta:'¿Qué edad tiene el menor? Si viajan varios, dime la edad de cada uno.',vale:(s,t)=>/\d|\b(un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|adult)/.test(s)&&s.length<200?t:''},
  pais:{pregunta:'¿Para qué país necesitas la visa?',vale:(s,t)=>/americana|\busa\b|\beeuu\b/.test(s)?'Estados Unidos':destinoEn(t)||(DUDA.test(s)||s.length>60||s.length<3?'':mayus(t))},
  antes:{pregunta:'¿Has tenido esa visa antes?',botones:['Sí','No'],vale:s=>/^si\b|negaron|vencid/.test(s)?'Sí':/^no\b|nunca|primera vez/.test(s)?'No':''},
  interes:{pregunta:'¿Qué producto o servicio te interesa?',vale:(s,t)=>/^(hola|buenas|buenos dias|ok)\W*$/.test(s)||s.length>200?'':mayus(t)},
  nombre:{pregunta:'¿A nombre de quién lo preparo?',vale:(s,t)=>/^[\p{L}][\p{L}\p{M}'. -]{1,59}$/u.test(t)&&!/^(hola|ok|si|no|gracias)$/.test(s)?t.replace(/^(soy|me llamo|a nombre de)\s+/i,''):''}
};
const FLUJO={viajes:d=>d.servicio==='Asesoría de visa'?['servicio','pais','antes','nombre']:['servicio','destino',REGION.test(d.destino||'')&&'zona','origen','fechas',d.fechas&&!/\d/.test(d.fechas)&&!/solo ida/i.test(d.fechas)&&'dias','viajeros',/ni[ñn]|hij|beb[eé]|peque|menor|hermanit/i.test(d.viajeros||'')&&!/\d+\s*(a[ñn]|mes)|edad/i.test(d.viajeros)&&'edades','nombre'].filter(Boolean),general:()=>['interes','nombre']};
const ROTULO={servicio:'Servicio',destino:'Destino',zona:'Quiere conocer',origen:'Sale de',fechas:'Fechas',dias:'Días',viajeros:'Viajeros',edades:'Edad de menores',pais:'País de la visa',antes:'Tuvo visa antes',interes:'Le interesa',notas:'Notas',nombre:'Nombre'};
export const INICIAL={activo:false,ia:false,tope:5,asesor:'',saludo:'¡Hola! Gracias por escribir a {empresa}. Soy el asistente automático. Te hago unas preguntas cortas y {asesor} te prepara la cotización. Si prefieres hablar con una persona, escribe "asesor".',cierre:'{asesor} revisa tus datos y te contesta por aquí. Si algo no está bien, escríbelo y lo corregimos.'};
export const tipoDe=A=>A.etapas.some(e=>e.nombre==='Por cotizar')?'viajes':'general';

/* datos escritos con rótulos: el formulario de la web de la agencia o el mensaje de bienvenida que el cliente completa */
export function rotulos(t){
  const x=String(t||'').replace(/[*_\r]/g,''),c=k=>{const m=new RegExp(`(?:^|\\n)[^\\n\\p{L}\\d]*(?:${k})[^\\S\\n]*(?:\\([^)\\n]*\\))?[^\\S\\n]*:[^\\S\\n]*([^\\n]+)`,'iu').exec(x);return m?m[1].trim():''},d={},web=/NUEVA SOLICITUD DE COTIZACI/i.test(x);
  d.nombre=c('Cliente|Nombre');d.destino=c('Destinos?|Paquete todo incluido')||(web&&/Tour por Europa/i.test(x)?'Tour por Europa':web&&/Multidestino/i.test(x)?'Multidestino':'');d.origen=c('Sale de|Origen');
  const s=c('Salida'),r=c('Regreso');d.fechas=[s,r].filter(Boolean).join(' al ')||c('Fechas?');
  const a=c('Adultos?'),n=c('Ni[ñn][oa]s?'),e=c('Edades(?: de los ni[ñn]os)?'),m=c('Tercera edad'),hay=v=>v&&!/^(0|no|ninguno?)\b/i.test(v);
  d.viajeros=[hay(a)&&`${a} ${a==='1'?'adulto':'adultos'}`,hay(m)&&`${m} de tercera edad`,hay(n)&&`${n} ${n==='1'?'niño':'niños'}${hay(e)?` (edades: ${e})`:''}`].filter(Boolean).join(', ')||c('Viajeros');
  for(const k in d)if(!d[k])delete d[k];else d[k]=d[k].slice(0,200);
  return web||Object.keys(d).length>=3?{datos:{servicio:/paquete todo incluido|tour por europa/i.test(x)?'Paquete o tour':'Vuelo u hotel',...d},web}:null;
}
export const faltan=(A,d)=>FLUJO[tipoDe(A)](d).filter(k=>!d[k]),preguntaDe=k=>P[k].pregunta;
export const fila=(sql,lead)=>{const f=sql('SELECT * FROM asistente WHERE lead=?',lead)[0];return f?{...f,datos:JSON.parse(f.datos)}:null};
export const pone=(sql,lead,estado,paso,datos,intentos,ahora)=>sql('INSERT INTO asistente(lead,estado,paso,datos,intentos,preguntado) VALUES(?,?,?,?,?,?) ON CONFLICT(lead) DO UPDATE SET estado=excluded.estado,paso=excluded.paso,datos=excluded.datos,intentos=excluded.intentos,preguntado=excluded.preguntado',lead,estado,paso,JSON.stringify(datos),intentos,ahora);
export const callar=(sql,persona)=>sql("UPDATE asistente SET estado='persona',paso='' WHERE lead IN (SELECT id FROM leads WHERE persona=?)",persona);
/* solo avanza, y solo si la empresa tiene una etapa con ese nombre */
export function avanza(sql,lead,nombre,autor,ahora){
  const E=ajustes(sql).etapas,l=sql('SELECT etapa FROM leads WHERE id=?',lead)[0],i=E.findIndex(e=>e.id===l.etapa),j=E.findIndex(e=>e.nombre===nombre);
  if(j<0||j<=i||E[i].tipo!=='abierta'||E[j].tipo!=='abierta')return;sql('UPDATE leads SET etapa=?,movido=? WHERE id=?',E[j].id,ahora,lead);anota(sql,lead,'etapa',`De ${E[i].nombre} a ${E[j].nombre}`,autor,ahora);
}
const resumen=d=>Object.keys(ROTULO).filter(k=>d[k]).map(k=>`${ROTULO[k]}: ${d[k]}`).join('\n');
const ficha=(d,tel)=>{const r=resumen(d);return r&&[r,tel&&`Teléfono: +${tel}`].filter(Boolean).join('\n')};
const tituloDe=d=>d.pais?`Visa: ${d.pais}`:d.destino?[d.destino,d.fechas].filter(Boolean).join(', '):d.interes||'';
/* el resumen, dicho como lo diría una persona */
const frase=d=>d.pais?`Entonces te ayudamos con la visa de ${d.pais}.`:d.destino?`Entonces sería ${{'Vuelo u hotel':'tu viaje','Paquete o tour':'un paquete'}[d.servicio]||'tu viaje'} a ${d.destino}${d.zona?` (${d.zona})`:''}${d.origen?`, saliendo de ${d.origen}`:''}${d.fechas?`. Fechas: ${d.fechas}${d.dias?`, ${d.dias}`:''}`:''}${d.viajeros?`. Viajan: ${d.viajeros}${d.edades?` (${d.edades})`:''}`:''}.`:d.interes?`Entonces te interesa: ${d.interes}.`:'';
const rellena=(t,A,d={})=>t.replace(/\{asesor\}/g,A.auto.asesor||'Un asesor').replace(/\{nombre\}/g,(d.nombre||'').split(' ')[0]).replace(/\{empresa\}/g,'nuestro equipo');

/* un lead abierto que sigue en las primeras etapas y al que ninguna persona del equipo le ha escrito */
export const sinAtender=(sql,x)=>{const E=ajustes(sql).etapas,i=E.findIndex(e=>e.id===sql('SELECT etapa FROM leads WHERE id=?',x.lead)[0].etapa);return(i===0||E[i].nombre==='Datos incompletos')&&!sql("SELECT 1 x FROM mensajes WHERE persona=? AND de='equipo' AND tipo<>'auto' LIMIT 1",x.persona)[0]};
/* alguien del equipo pide que el asistente atienda este chat: saluda y empieza a preguntar */
export function activa(sql,lead,ahora){
  if(!ajustes(sql).auto.activo)throw new Falla('autoApagado',409);
  const p=sql('SELECT p.id,p.telefono,p.wa_id waId,p.asesor FROM leads l JOIN personas p ON p.id=l.persona WHERE l.id=?',lead)[0],u=sql("SELECT tipo,texto,creado FROM mensajes WHERE persona=? AND de='cliente' ORDER BY creado DESC,id DESC LIMIT 1",p.id)[0]||{tipo:'',texto:'',creado:0};
  return{...atiende(sql,{de:'cliente',tipo:'text',texto:u.tipo==='text'?u.texto:'',creado:u.creado,anuncio:''},{persona:p.id,lead,nuevo:true,asesor:p.asesor},ahora,true),telefono:p.telefono,waId:p.waId};
}
/* m: el mensaje que acaba de entrar. x: {persona,lead,nuevo,asesor} de recibir(). Devuelve {lead,texto,botones} o null si no hay nada que contestar */
export function atiende(sql,m,x,ahora,pedido=false){
  if(m.de==='equipo'){callar(sql,x.persona);return null}
  const A=ajustes(sql);if(!A.auto.activo||!x.lead)return null;
  let f=pedido?null:fila(sql,x.lead);if(!pedido&&x.asesor!==null&&!(f&&f.estado==='pregunta')){callar(sql,x.persona);return null}
  /* si la vez pasada no se pudo contestar, vuelve a intentarlo */
  if(f&&f.estado==='persona'&&f.paso.startsWith('fallo:')&&sinAtender(sql,x))f=null;
  const sale=(t,botones)=>({lead:x.lead,texto:t,...(botones?{botones}:{})}),libre=['text','button','interactive'].includes(m.tipo),t=texto(m.texto,1000),s=limpio(t);
  const pasa=t=>{pone(sql,x.lead,'persona','',f?f.datos:{},0,ahora);anota(sql,x.lead,'sistema','El asistente le pasó el chat al equipo',null,ahora);return sale(t)};
  const sigue=(d,antes='',intentos=0)=>{
    const paso=faltan(A,d)[0];
    if(paso){pone(sql,x.lead,'pregunta',paso,d,intentos,ahora);return sale([antes,P[paso].pregunta].filter(Boolean).join('\n\n'),P[paso].botones)}
    pone(sql,x.lead,'listo','',d,0,ahora);completa(sql,x,d,f?f.datos:{},m,ahora,true);
    return sale([antes,`Gracias${d.nombre?', '+d.nombre.split(' ')[0]:''}. ${frase(d)}`,d.servicio==='Asesoría de visa'?'Te orientamos con los documentos. La aprobación la decide el consulado.':'',rellena(A.auto.cierre,A,d)].filter(Boolean).join('\n\n'));
  };
  if(!f){
    if(m.tipo==='reaction'||!pedido&&!x.nuevo&&!sinAtender(sql,x))return null;
    const saludo=rellena(A.auto.saludo,A);avanza(sql,x.lead,'Datos incompletos',null,ahora);
    if(!pedido&&(!libre||PIDE.test(s)))return pasa(`${saludo.split(/(?<=[.!])\s/).slice(0,2).join(' ')}\n\nYa le avisé a ${A.auto.asesor||'un asesor'}. Te contesta por aquí.`);
    const r=tipoDe(A)==='viajes'&&rotulos(t);if(r)return sigue(r.datos,saludo);
    const d={},dest=tipoDe(A)==='viajes'&&(destinoEn(t)||destinoEn(m.anuncio));if(dest)d.destino=dest;if(tipoDe(A)==='viajes'){const v=P.servicio.vale(limpio(`${t} ${m.anuncio||''}`));if(v)d.servicio=v;if(v==='Asesoría de visa'&&dest){d.pais=dest;delete d.destino}}
    return sigue(d,saludo);
  }
  if(m.tipo==='reaction'){sql('UPDATE asistente SET preguntado=? WHERE lead=?',ahora,x.lead);return null}
  /* ya tiene los datos y falta cotizar: lo que el cliente agregue se anota y se le confirma una vez */
  if(f.estado==='listo'){
    if(PIDE.test(s))return pasa(`Listo, ya le avisé a ${A.auto.asesor||'un asesor'}. Te contesta por aquí.`);
    if(!libre||f.paso==='nota'||/^(ok|okey|vale|listo|gracias|muchas gracias|perfecto|esta bien|bueno|si|no|dale|excelente)\W*$/.test(s))return null;
    const d={...f.datos,notas:[f.datos.notas,t].filter(Boolean).join('. ').slice(0,400)};completa(sql,x,d,f.datos,m,ahora);pone(sql,x.lead,'listo','nota',d,0,ahora);return sale(`¡Anotado! ${A.auto.asesor||'Un asesor'} lo toma en cuenta para tu cotización.`);
  }
  if(f.estado!=='pregunta')return null;
  if(!libre)return pasa(`Recibido. ${A.auto.asesor||'Un asesor'} lo revisa y te contesta por aquí.`);
  const r=tipoDe(A)==='viajes'&&rotulos(t);if(r)return sigue({...f.datos,...r.datos});
  if(PIDE.test(s))return pasa(`Listo, ya le avisé a ${A.auto.asesor||'un asesor'}. Te contesta por aquí.`);
  /* lo escribió antes de ver la pregunta (varios mensajes seguidos): no es la respuesta. Si trae el destino, se aprovecha */
  if(m.creado&&m.creado+1000<=f.preguntado){const z=tipoDe(A)==='viajes'&&f.paso!=='destino'&&!f.datos.destino&&destinoEn(t);if(z)pone(sql,x.lead,'pregunta',f.paso,{...f.datos,destino:z},f.intentos,f.preguntado);return null}
  /* venía conversando la IA y no pudo seguir: continúa con lo que falte */
  if(f.paso==='ia'){const z=!f.datos.destino&&tipoDe(A)==='viajes'&&destinoEn(t);return sigue(z?{...f.datos,destino:z}:f.datos)}
  const v=P[f.paso].vale(s,t);
  if(v){const d={...f.datos,[f.paso]:v.slice(0,200)};return sigue(d,f.paso!=='nombre'&&PREGUNTA.test(s)?`¡Claro! ${A.auto.asesor||'Un asesor'} te cuenta las opciones${d.destino?' de '+d.destino:''} con tu cotización.`:'')}
  if(f.intentos>=1)return pasa(`Para ayudarte mejor, ${A.auto.asesor||'un asesor'} sigue contigo por aquí.`);
  return sigue(f.datos,DUDA.test(s)?`Buena pregunta. ${A.auto.asesor||'Un asesor'} te responde eso con tu cotización.`:'Perdona, no te entendí bien.',1);
}
/* deja el lead listo: nombre, título, detalles que la cabina de Fly sabe leer, y la etapa */
export function completa(sql,x,d,antes,m,ahora,listo=false){
  const l=sql('SELECT l.titulo,l.detalle,p.nombre,p.telefono FROM leads l JOIN personas p ON p.id=l.persona WHERE l.id=?',x.lead)[0],n=texto(d.nombre,80);
  const titulo=tituloDe(d)||l.titulo,viejo=ficha(antes,l.telefono),web=rotulos(m.texto),datos=web&&web.web?texto(m.texto,1500):ficha(d,l.telefono);
  if(n.length>1)sql('UPDATE personas SET nombre=? WHERE id=?',n,x.persona);
  sql('UPDATE leads SET titulo=?,detalle=?,movido=? WHERE id=?',l.titulo===l.nombre||l.titulo===tituloDe(antes).slice(0,120)?titulo.slice(0,120):l.titulo,(viejo&&l.detalle.includes(viejo)?l.detalle.replace(viejo,()=>datos):[l.detalle,datos].filter(Boolean).join('\n\n')).slice(0,2000),ahora,x.lead);
  if(!listo)return;anota(sql,x.lead,'sistema','El asistente completó los datos',null,ahora);if(!d.pais)avanza(sql,x.lead,'Por cotizar',null,ahora);
}
/* lo que mandó el asistente queda en el chat, marcado como automático */
export function guardaAuto(sql,lead,t,wa,ahora){const l=sql('SELECT persona FROM leads WHERE id=?',lead)[0];if(l&&!sql('SELECT 1 x FROM mensajes WHERE wa=?',wa)[0])sql("INSERT INTO mensajes(persona,wa,de,tipo,texto,estado,creado) VALUES(?,?,'equipo','auto',?,'enviado',?)",l.persona,wa,t,ahora)}
/* Meta aceptó el mensaje y después avisó que no lo entregó */
export function falloEntrega(sql,wa,motivo,ahora){const l=sql("SELECT a.lead FROM mensajes m JOIN leads l ON l.persona=m.persona JOIN asistente a ON a.lead=l.id WHERE m.wa=? AND m.tipo='auto' AND a.estado<>'persona' ORDER BY a.lead DESC LIMIT 1",wa)[0];if(l)falloAuto(sql,l.lead,ahora,motivo)}
/* si no se pudo enviar, el chat queda pendiente para una persona */
export function falloAuto(sql,lead,ahora,motivo='interno'){const f=fila(sql,lead);sql("UPDATE asistente SET estado='persona',paso=? WHERE lead=?",'fallo:'+motivo,lead);if(!(f&&f.paso==='fallo:'+motivo)&&sql('SELECT 1 x FROM leads WHERE id=?',lead)[0])anota(sql,lead,'sistema','El asistente no pudo contestar. Contéstale tú',null,ahora)}
export function ajusteAuto(d,viejo){
  const tope=Math.round(+(d.tope??INICIAL.tope)*100)/100;if(!(tope>=1&&tope<=200))throw new Falla('opcion',400,'tope');
  const a={activo:!!d.activo,ia:!!d.ia,tope,asesor:texto(d.asesor,40),saludo:texto(d.saludo,600),cierre:texto(d.cierre,400)};
  if(!a.saludo)throw new Falla('texto',400,'saludo');if(!a.cierre)throw new Falla('texto',400,'cierre');return a;
}
