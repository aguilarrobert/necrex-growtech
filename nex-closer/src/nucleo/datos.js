/* BASE DE DATOS DE UNA EMPRESA: leads, contactos, etapas, actividades y mensajes.
   No sabe de Cloudflare ni de internet: recibe `sql(consulta,...valores)`, que devuelve una lista de filas.
   Así corre igual en el servidor, en las pruebas y en la vista de demostración.
   La forma de los datos sigue la de Krayin CRM (licencia MIT); el código es propio. El dinero va en centavos. */
import {PLANTILLAS} from './plantillas.js';
import {activa,INICIAL,ajusteAuto,avanza,callar} from './asistente.js';
export const MIN=6e4,HORA=36e5,DIA=864e5;

export class Falla extends Error{constructor(codigo,estado=400,campo=''){super(codigo);Object.assign(this,{codigo,estado,campo})}}

const TABLAS=[
  `CREATE TABLE IF NOT EXISTS ajustes(clave TEXT PRIMARY KEY,valor TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS etapas(id INTEGER PRIMARY KEY AUTOINCREMENT,nombre TEXT NOT NULL,orden INTEGER NOT NULL,prob INTEGER NOT NULL,tipo TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS personas(id INTEGER PRIMARY KEY AUTOINCREMENT,nombre TEXT NOT NULL,telefono TEXT UNIQUE,wa_id TEXT UNIQUE,correo TEXT NOT NULL DEFAULT '',negocio TEXT NOT NULL DEFAULT '',asesor INTEGER,creado INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY AUTOINCREMENT,titulo TEXT NOT NULL,detalle TEXT NOT NULL DEFAULT '',valor INTEGER NOT NULL DEFAULT 0,etapa INTEGER NOT NULL REFERENCES etapas(id),persona INTEGER NOT NULL REFERENCES personas(id),origen TEXT NOT NULL DEFAULT '',responsable INTEGER,motivo TEXT NOT NULL DEFAULT '',creado INTEGER NOT NULL,movido INTEGER NOT NULL,cerrado INTEGER)`,
  `CREATE INDEX IF NOT EXISTS leads_etapa ON leads(etapa)`,`CREATE INDEX IF NOT EXISTS leads_persona ON leads(persona)`,`CREATE INDEX IF NOT EXISTS leads_creado ON leads(creado)`,`CREATE INDEX IF NOT EXISTS leads_cerrado ON leads(cerrado)`,`CREATE INDEX IF NOT EXISTS leads_movido ON leads(movido)`,
  `CREATE TABLE IF NOT EXISTS actividades(id INTEGER PRIMARY KEY AUTOINCREMENT,lead INTEGER NOT NULL REFERENCES leads(id),tipo TEXT NOT NULL,texto TEXT NOT NULL,para INTEGER,hecha INTEGER NOT NULL DEFAULT 0,autor INTEGER,creado INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS actividades_lead ON actividades(lead)`,
  `CREATE TABLE IF NOT EXISTS mensajes(id INTEGER PRIMARY KEY AUTOINCREMENT,persona INTEGER NOT NULL REFERENCES personas(id),wa TEXT UNIQUE,de TEXT NOT NULL,tipo TEXT NOT NULL,texto TEXT NOT NULL,estado TEXT NOT NULL DEFAULT '',autor INTEGER,creado INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS mensajes_persona ON mensajes(persona,creado)`,
  `CREATE TABLE IF NOT EXISTS asistente(lead INTEGER PRIMARY KEY,estado TEXT NOT NULL,paso TEXT NOT NULL,datos TEXT NOT NULL,intentos INTEGER NOT NULL,preguntado INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS saberes(id INTEGER PRIMARY KEY AUTOINCREMENT,pregunta TEXT NOT NULL,respuesta TEXT NOT NULL DEFAULT '',lead INTEGER,creado INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS gasto(mes TEXT PRIMARY KEY,micros INTEGER NOT NULL,veces INTEGER NOT NULL)`
];
export const TIPOS=['nota','llamada','tarea','reunion'];

const uno=(sql,...p)=>sql(...p)[0]||null;
const nuevoId=sql=>uno(sql,'SELECT last_insert_rowid() id').id;
const guarda=(sql,k,v)=>sql('INSERT INTO ajustes VALUES(?,?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor',k,JSON.stringify(v));

/* también corre al abrir una base ya creada, para que reciba las tablas nuevas */
export const tablas=sql=>TABLAS.forEach(t=>sql(t));
export function iniciar(sql,{plantilla='general'}={}){
  tablas(sql);if(uno(sql,'SELECT 1 x FROM etapas'))return;
  const P=PLANTILLAS[plantilla]||PLANTILLAS.general;
  P.etapas.forEach((e,i)=>sql('INSERT INTO etapas(nombre,orden,prob,tipo) VALUES(?,?,?,?)',e.nombre,i,e.prob,e.tipo));
  for(const[k,v]of Object.entries({origenes:P.origenes,motivos:P.motivos,moneda:P.moneda,prefijo:'504',diasFrio:5,desfase:-6}))guarda(sql,k,v);
}
export const ajustes=sql=>{const G=Object.fromEntries(sql('SELECT clave,valor FROM ajustes').map(a=>[a.clave,JSON.parse(a.valor)]));return{tasa:26.98,saber:'',...G,auto:{...INICIAL,...G.auto},etapas:sql('SELECT id,nombre,prob,tipo FROM etapas ORDER BY orden')}};

/* ---------- revisar lo que llega ---------- */
export const texto=(x,n)=>typeof x==='string'||typeof x==='number'?String(x).replace(/[\u0000-\u0009\u000b-\u001f]/g,' ').trim().slice(0,n):'';
export function telefono(x,prefijo='504'){
  const d=texto(x,40).replace(/\D/g,'').replace(/^00/,'');if(!d)return null;
  const t=d.length===8?prefijo+d:d;if(t.length<10||t.length>15)throw new Falla('telefono',400,'telefono');return t;
}
const correo=x=>{const c=texto(x,120).toLowerCase();if(c&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c))throw new Falla('correo',400,'correo');return c};
const centavos=x=>{const n=Math.round(Number(x||0)*100);if(!(n>=0&&n<=1e13))throw new Falla('valor',400,'valor');return n};
const momento=x=>{if(x===null||x===undefined||x==='')return null;const n=+x;if(!(n>1e12&&n<1e13))throw new Falla('fecha',400,'para');return Math.round(n)};
const deLista=(x,L,campo)=>{const v=texto(x,60);if(v&&!L.includes(v))throw new Falla('opcion',400,campo);return v};
const soloAdmin=yo=>{if(yo.rol!=='admin')throw new Falla('permiso',403)};

/* MONTOS: el administrador decide qué dinero ve cada vendedor: 'todos', 'propios' (solo sus ventas) o 'ninguno'. A quien no puede verlos no se le envían. */
export const MONTOS=['todos','propios','ninguno'];
export const veDinero=yo=>yo.rol==='admin'||yo.montos!=='ninguno',veTodo=yo=>yo.rol==='admin'||yo.montos==='todos';
const valorDe=(yo,d)=>{if('valor'in d&&!veDinero(yo))throw new Falla('permiso',403);return centavos(d.valor)};
/* CHAT: cada cliente tiene un asesor y solo esa persona le escribe. El administrador puede leerlo; para escribir, primero lo toma. */
const ajeno=(yo,asesor)=>asesor!==null&&asesor!==yo.id,leeChat=(yo,asesor)=>yo.rol==='admin'||!ajeno(yo,asesor);
const noAjeno=(yo,asesor)=>{if(!leeChat(yo,asesor))throw new Falla('clienteAjeno',409)};
const asesorDe=(sql,persona)=>uno(sql,'SELECT asesor FROM personas WHERE id=?',persona).asesor;

/* un vendedor ve lo suyo y lo que nadie ha tomado; el administrador ve todo */
const VE='(?1 OR l.responsable=?2 OR l.responsable IS NULL)',ve=yo=>[yo.rol==='admin'?1:0,yo.id];
function leadDe(sql,yo,id){const l=uno(sql,`SELECT l.* FROM leads l WHERE l.id=?3 AND ${VE}`,...ve(yo),+id||0);if(!l)throw new Falla('noExiste',404);return l}
function encargado(yo,x){
  if(x===null||x===''||x===undefined)return null;const id=+x;
  if(!yo.equipo.includes(id))throw new Falla('responsable',400,'responsable');if(yo.rol!=='admin'&&id!==yo.id)throw new Falla('permiso',403);return id;
}

/* ---------- leads ---------- */
const FILA=`SELECT l.id,l.titulo,l.valor,l.etapa,l.origen,l.responsable,l.motivo,l.creado,l.movido,l.cerrado,p.id persona,p.nombre,p.telefono,p.correo,p.negocio,p.asesor,
  (SELECT MIN(a.para) FROM actividades a WHERE a.lead=l.id AND a.hecha=0 AND a.para IS NOT NULL) proxima,
  (SELECT a.estado FROM asistente a WHERE a.lead=l.id) auto,(SELECT a.preguntado FROM asistente a WHERE a.lead=l.id) autoEn,
  (SELECT m.de FROM mensajes m WHERE m.persona=p.id AND m.tipo<>'auto' ORDER BY m.creado DESC,m.id DESC LIMIT 1) ultimoDe,
  (SELECT m.texto FROM mensajes m WHERE m.persona=p.id AND m.tipo<>'auto' ORDER BY m.creado DESC,m.id DESC LIMIT 1) ultimoTexto,
  (SELECT m.creado FROM mensajes m WHERE m.persona=p.id AND m.tipo<>'auto' ORDER BY m.creado DESC,m.id DESC LIMIT 1) ultimoEn
  FROM leads l JOIN personas p ON p.id=l.persona`;
export const lista=(sql,yo)=>sql(`${FILA} WHERE ${VE} ORDER BY l.movido DESC,l.id DESC LIMIT 2000`,...ve(yo))
  .map(l=>({...l,valor:veDinero(yo)?l.valor:null,...(leeChat(yo,l.asesor)?{}:{ultimoDe:null,ultimoTexto:null,ultimoEn:null})}));

export function detalle(sql,yo,id,ahora){
  const l=leadDe(sql,yo,id),persona=uno(sql,'SELECT id,nombre,telefono,correo,negocio,asesor,wa_id IS NOT NULL porId FROM personas WHERE id=?',l.persona),
    leer=leeChat(yo,persona.asesor),plata=x=>({...x,valor:veDinero(yo)?x.valor:null}),
    mensajes=!leer?[]:sql('SELECT * FROM (SELECT id,de,tipo,texto,estado,autor,creado FROM mensajes WHERE persona=? ORDER BY creado DESC,id DESC LIMIT 200) ORDER BY creado,id',l.persona);
  return{lead:plata(l),persona,mensajes,auto:(a=>a?a.estado:null)(uno(sql,'SELECT estado FROM asistente WHERE lead=?',l.id)),autoFallo:(a=>a&&a.paso.startsWith('fallo:')?a.paso.slice(6):'')(uno(sql,'SELECT paso FROM asistente WHERE lead=?',l.id)),chat:{leer,escribir:!ajeno(yo,persona.asesor)},ventana:leer?ventana(sql,l.persona,ahora):0,actividades:sql('SELECT id,tipo,texto,para,hecha,autor,creado FROM actividades WHERE lead=? ORDER BY creado DESC,id DESC LIMIT 300',l.id),
    otros:sql(`SELECT l.id,l.titulo,l.etapa,l.valor FROM leads l WHERE l.persona=?3 AND l.id<>?4 AND ${VE} ORDER BY l.creado DESC LIMIT 20`,...ve(yo),l.persona,l.id).map(plata)};
}
export const anota=(sql,lead,tipo,texto,autor,ahora,para=null)=>{sql('INSERT INTO actividades(lead,tipo,texto,para,autor,creado) VALUES(?,?,?,?,?,?)',lead,tipo,texto,para,autor,ahora);return nuevoId(sql)};
const primera=A=>A.etapas.find(e=>e.tipo==='abierta');

export function crear(sql,yo,d,ahora){
  const A=ajustes(sql),P=d.persona||{},nombre=texto(P.nombre,80),tel=telefono(P.telefono,A.prefijo),mail=correo(P.correo);
  if(nombre.length<2)throw new Falla('nombre',400,'nombre');
  const e=d.etapa?A.etapas.find(x=>x.id===+d.etapa):primera(A);if(!e||e.tipo==='perdida')throw new Falla('etapa',400,'etapa');
  const valor=valorDe(yo,d),origen=deLista(d.origen,A.origenes,'origen'),titulo=texto(d.titulo,120)||nombre;
  /* el mismo teléfono es la misma persona: se le suma otro lead, no se duplica el contacto */
  let p=tel&&uno(sql,'SELECT id,asesor FROM personas WHERE telefono=?',tel);
  if(!p){sql('INSERT INTO personas(nombre,telefono,correo,negocio,creado) VALUES(?,?,?,?,?)',nombre,tel,mail,texto(P.negocio,80),ahora);p={id:nuevoId(sql),asesor:null}}
  noAjeno(yo,p.asesor);const resp='responsable'in d?encargado(yo,d.responsable):p.asesor||yo.id;
  if(resp&&resp!==p.asesor)sql('UPDATE personas SET asesor=? WHERE id=?',resp,p.id);
  sql('INSERT INTO leads(titulo,detalle,valor,etapa,persona,origen,responsable,creado,movido,cerrado) VALUES(?,?,?,?,?,?,?,?,?,?)',titulo,texto(d.detalle,2000),valor,e.id,p.id,origen,resp,ahora,ahora,e.tipo==='ganada'?ahora:null);
  const id=nuevoId(sql);anota(sql,id,'sistema','Lead creado',yo.id,ahora);return id;
}

export function cambiar(sql,yo,id,d,ahora){
  const l=leadDe(sql,yo,id),A=ajustes(sql),s={},P=d.persona;let nota='';
  if('titulo'in d){s.titulo=texto(d.titulo,120);if(!s.titulo)throw new Falla('titulo',400,'titulo')}
  if('detalle'in d)s.detalle=texto(d.detalle,2000);if('valor'in d)s.valor=valorDe(yo,d);
  if('origen'in d&&d.origen!==l.origen)s.origen=deLista(d.origen,A.origenes,'origen');
  if('responsable'in d&&(d.responsable===''?null:d.responsable)!==l.responsable){noAjeno(yo,asesorDe(sql,l.persona));s.responsable=encargado(yo,d.responsable);s.movido=ahora}
  if('etapa'in d&&+d.etapa!==l.etapa){
    const a=A.etapas.find(e=>e.id===l.etapa),b=A.etapas.find(e=>e.id===+d.etapa);if(!b)throw new Falla('etapa',400,'etapa');
    s.motivo='';if(b.tipo==='perdida'){s.motivo=deLista(d.motivo,A.motivos,'motivo');if(!s.motivo)throw new Falla('motivo',400,'motivo')}
    /* de Confirmada a Pagada sigue siendo la misma venta: conserva la fecha en que se ganó */
    s.etapa=b.id;s.movido=ahora;s.cerrado=b.tipo==='abierta'?null:a.tipo===b.tipo&&l.cerrado?l.cerrado:ahora;nota=`De ${a.nombre} a ${b.nombre}${s.motivo?`. Motivo: ${s.motivo}`:''}`;
  }
  const q={};
  /* en una venta abierta, quien queda de responsable pasa a ser el asesor del cliente; en una cerrada solo cambia a quién se le cuenta */
  if('responsable'in s&&A.etapas.find(e=>e.id===(s.etapa||l.etapa)).tipo==='abierta'){q.asesor=s.responsable;if(s.responsable)callar(sql,l.persona)}
  if(P&&typeof P==='object'){
    noAjeno(yo,asesorDe(sql,l.persona));
    if('nombre'in P){q.nombre=texto(P.nombre,80);if(q.nombre.length<2)throw new Falla('nombre',400,'nombre')}
    if('telefono'in P){q.telefono=telefono(P.telefono,A.prefijo);if(q.telefono&&uno(sql,'SELECT 1 x FROM personas WHERE telefono=? AND id<>?',q.telefono,l.persona))throw new Falla('telefonoExiste',409,'telefono')}
    if('correo'in P)q.correo=correo(P.correo);if('negocio'in P)q.negocio=texto(P.negocio,80);
  }
  for(const[t,o,i]of[['leads',s,l.id],['personas',q,l.persona]]){const k=Object.keys(o);if(k.length)sql(`UPDATE ${t} SET ${k.map(x=>x+'=?').join(',')} WHERE id=?`,...k.map(x=>o[x]),i)}
  if(nota)anota(sql,l.id,'etapa',nota,yo.id,ahora);
}
/* el administrador toma al cliente: pasa a ser su asesor y responsable de sus ventas abiertas. Las cerradas quedan a nombre de quien las hizo */
export function tomar(sql,yo,id,ahora){soloAdmin(yo);const l=leadDe(sql,yo,id);asigna(sql,yo,l.persona,true,ahora);anota(sql,l.id,'sistema','Tomó la atención del cliente',yo.id,ahora)}
function asigna(sql,yo,persona,todas,ahora){
  sql('UPDATE personas SET asesor=? WHERE id=?',yo.id,persona);callar(sql,persona);
  sql("UPDATE leads SET responsable=?,movido=? WHERE persona=? AND (?=1 OR responsable IS NULL) AND etapa IN (SELECT id FROM etapas WHERE tipo='abierta')",yo.id,ahora,persona,todas?1:0);
}
export function borrar(sql,yo,id){
  soloAdmin(yo);const l=leadDe(sql,yo,id);sql('DELETE FROM actividades WHERE lead=?',l.id);sql('DELETE FROM asistente WHERE lead=?',l.id);sql('DELETE FROM leads WHERE id=?',l.id);
  if(!uno(sql,'SELECT 1 x FROM leads WHERE persona=?',l.persona)){sql('DELETE FROM mensajes WHERE persona=?',l.persona);sql('DELETE FROM personas WHERE id=?',l.persona)}
}
export function actividad(sql,yo,id,d,ahora){
  const l=leadDe(sql,yo,id),t=texto(d.texto,1000),para=momento(d.para);if(!TIPOS.includes(d.tipo))throw new Falla('opcion',400,'tipo');if(!t)throw new Falla('texto',400,'texto');
  sql('UPDATE leads SET movido=? WHERE id=?',ahora,l.id);return anota(sql,l.id,d.tipo,t,yo.id,ahora,d.tipo==='nota'?null:para);
}
export function marcar(sql,yo,id,hecha,ahora){
  const a=uno(sql,'SELECT id,lead FROM actividades WHERE id=? AND para IS NOT NULL',+id||0);if(!a)throw new Falla('noExiste',404);leadDe(sql,yo,a.lead);
  sql('UPDATE actividades SET hecha=? WHERE id=?',hecha?1:0,a.id);if(hecha)sql('UPDATE leads SET movido=? WHERE id=?',ahora,a.lead);
}

/* ---------- ajustes ---------- */
export function cambiarAjustes(sql,yo,d){
  soloAdmin(yo);const limpia=(L,campo)=>{const x=[...new Set((Array.isArray(L)?L:[]).map(v=>texto(v,40)).filter(Boolean))].slice(0,30);if(!x.length)throw new Falla('vacio',400,campo);return x},s={};
  if('origenes'in d)s.origenes=limpia(d.origenes,'origenes');if('motivos'in d)s.motivos=limpia(d.motivos,'motivos');
  if('moneda'in d){if(!['HNL','USD'].includes(d.moneda))throw new Falla('opcion',400,'moneda');s.moneda=d.moneda}
  if('diasFrio'in d){s.diasFrio=Math.round(+d.diasFrio);if(!(s.diasFrio>=1&&s.diasFrio<=60))throw new Falla('opcion',400,'diasFrio')}
  if('auto'in d)s.auto=ajusteAuto(d.auto&&typeof d.auto==='object'?d.auto:{});
  if('saber'in d)s.saber=texto(d.saber,15000);
  if('tasa'in d){s.tasa=Math.round(+d.tasa*1e4)/1e4;if(!(s.tasa>0&&s.tasa<1e4))throw new Falla('opcion',400,'tasa')}
  if('etapas'in d){
    const hay=sql('SELECT id,tipo,(SELECT COUNT(*) FROM leads WHERE etapa=etapas.id) usos FROM etapas'),L=(Array.isArray(d.etapas)?d.etapas:[]).slice(0,20).map(e=>({id:+e.id||0,nombre:texto(e.nombre,40),tipo:e.tipo,prob:e.tipo==='ganada'?100:e.tipo==='perdida'?0:Math.min(99,Math.max(0,Math.round(+e.prob||0)))}));
    if(L.some(e=>!e.nombre||!['abierta','ganada','perdida'].includes(e.tipo)||e.id&&!hay.some(h=>h.id===e.id))||new Set(L.map(e=>e.nombre.toLowerCase())).size!==L.length||['abierta','ganada','perdida'].some(t=>!L.some(e=>e.tipo===t)))throw new Falla('etapas',400,'etapas');
    if(new Set(L.filter(e=>e.id).map(e=>e.id)).size!==L.filter(e=>e.id).length)throw new Falla('etapas',400,'etapas');
    for(const h of hay){const e=L.find(x=>x.id===h.id);if(h.usos&&(!e||e.tipo!==h.tipo))throw new Falla('etapaConLeads',409,'etapas');if(!e)sql('DELETE FROM etapas WHERE id=?',h.id)}
    L.forEach((e,i)=>e.id?sql('UPDATE etapas SET nombre=?,orden=?,prob=?,tipo=? WHERE id=?',e.nombre,i,e.prob,e.tipo,e.id):sql('INSERT INTO etapas(nombre,orden,prob,tipo) VALUES(?,?,?,?)',e.nombre,i,e.prob,e.tipo));
  }
  for(const k in s)guarda(sql,k,s[k]);
}

/* ---------- WhatsApp ---------- */
/* WhatsApp deja escribir libremente durante 24 horas desde el último mensaje del cliente */
export function ventana(sql,persona,ahora){const m=uno(sql,"SELECT MAX(creado) t FROM mensajes WHERE persona=? AND de='cliente'",persona);return m&&m.t?Math.max(0,m.t+DIA-ahora):0}
/* busca a la persona por teléfono o por el identificador que manda WhatsApp cuando el cliente oculta su número */
function quien(sql,m,ahora){
  let p=(m.telefono&&uno(sql,'SELECT * FROM personas WHERE telefono=?',m.telefono))||(m.waId&&uno(sql,'SELECT * FROM personas WHERE wa_id=?',m.waId));
  if(!p){sql('INSERT INTO personas(nombre,telefono,wa_id,creado) VALUES(?,?,?,?)',m.nombre||(m.telefono?'+'+m.telefono:'Cliente de WhatsApp'),m.telefono||null,m.waId||null,ahora);return{id:nuevoId(sql),asesor:null}}
  if(m.waId&&!p.wa_id&&!uno(sql,'SELECT 1 x FROM personas WHERE wa_id=?',m.waId))sql('UPDATE personas SET wa_id=? WHERE id=?',m.waId,p.id);
  if(m.telefono&&!p.telefono)sql('UPDATE personas SET telefono=? WHERE id=?',m.telefono,p.id);return p;
}
/* m: {wa,de:'cliente'|'equipo',telefono,waId,nombre,tipo,texto,creado,anuncio}. Meta repite avisos: el mismo mensaje entra una sola vez */
export function recibir(sql,m,ahora){
  if(uno(sql,'SELECT 1 x FROM mensajes WHERE wa=?',m.wa)||!(m.telefono||m.waId))return false;
  const p=quien(sql,m,ahora),t=Math.min(m.creado||ahora,ahora);
  sql('INSERT INTO mensajes(persona,wa,de,tipo,texto,estado,creado) VALUES(?,?,?,?,?,?,?)',p.id,m.wa,m.de,m.tipo,m.texto,m.de==='equipo'?'enviado':'',t);
  const A=ajustes(sql),abierto=uno(sql,"SELECT l.id FROM leads l JOIN etapas e ON e.id=l.etapa WHERE l.persona=? AND e.tipo='abierta' ORDER BY l.creado DESC LIMIT 1",p.id);
  let lead=abierto&&abierto.id,nuevo=false;
  if(abierto)sql('UPDATE leads SET movido=? WHERE id=?',ahora,abierto.id);
  else if(m.de==='cliente'){
    const o=m.anuncio&&A.origenes.includes('Anuncio')?'Anuncio':A.origenes.includes('WhatsApp')?'WhatsApp':'',n=uno(sql,'SELECT nombre FROM personas WHERE id=?',p.id).nombre;
    /* si ya tenía asesor, el cliente que vuelve le llega a la misma persona */
    sql('INSERT INTO leads(titulo,detalle,etapa,persona,origen,responsable,creado,movido) VALUES(?,?,?,?,?,?,?,?)',n,m.anuncio?`Llegó por el anuncio: ${m.anuncio}`:'',primera(A).id,p.id,o,p.asesor,t,ahora);
    lead=nuevoId(sql);nuevo=true;anota(sql,lead,'sistema','Lead creado por un mensaje de WhatsApp',null,ahora);
  }
  return{persona:p.id,lead:lead||null,nuevo,asesor:p.asesor};
}
const PASO={enviado:1,entregado:2,leido:3,fallo:4};
export function estadoMensaje(sql,wa,estado){const m=uno(sql,'SELECT id,estado FROM mensajes WHERE wa=?',wa);if(m&&PASO[estado]>(PASO[m.estado]||0))sql('UPDATE mensajes SET estado=? WHERE id=?',estado,m.id)}
export function porEnviar(sql,yo,id,d,ahora){
  const l=leadDe(sql,yo,id),t=typeof d.texto==='string'?d.texto.trim():'';if(!t||t.length>4000)throw new Falla('texto',400,'texto');
  const p=uno(sql,'SELECT id,telefono,wa_id waId,asesor FROM personas WHERE id=?',l.persona);if(ajeno(yo,p.asesor))throw new Falla('chatAjeno',403);if(!p.telefono&&!p.waId)throw new Falla('sinTelefono',409);
  if(!ventana(sql,p.id,ahora))throw new Falla('fueraDeVentana',409);
  /* si nadie lo atendía, el primero que contesta se lo queda. Se aparta antes de enviar, para que dos personas no respondan a la vez */
  if(p.asesor===null)asigna(sql,yo,p.id,false,ahora);
  return{lead:l.id,persona:p.id,telefono:p.telefono,waId:p.waId,texto:t};
}
export function enviado(sql,yo,e,wa,ahora){
  if(!uno(sql,'SELECT 1 x FROM mensajes WHERE wa=?',wa))sql("INSERT INTO mensajes(persona,wa,de,tipo,texto,estado,autor,creado) VALUES(?,?,'equipo','text',?,'enviado',?,?)",e.persona,wa,e.texto,yo.id,ahora);
  sql('UPDATE leads SET movido=? WHERE id=?',ahora,e.lead);callar(sql,e.persona);
}
/* la cotización ya salió, por aquí o desde el celular: guarda el total, avanza la etapa y deja la tarea de dar seguimiento mañana */
export function cotizada(sql,yo,id,d,ahora){
  const l=leadDe(sql,yo,id);noAjeno(yo,asesorDe(sql,l.persona));if('valor'in d&&d.valor!=='')sql('UPDATE leads SET valor=? WHERE id=?',valorDe(yo,d),l.id);
  callar(sql,l.persona);anota(sql,l.id,'nota',d.pdf?'Cotización en PDF enviada':'Cotización por mensaje enviada',yo.id,ahora);avanza(sql,l.id,'Cotizada',yo.id,ahora);
  if(!uno(sql,"SELECT 1 x FROM actividades WHERE lead=? AND hecha=0 AND para>?",l.id,ahora))anota(sql,l.id,'tarea','Dar seguimiento a la cotización',yo.id,ahora,ahora+DIA);
  sql('UPDATE leads SET movido=? WHERE id=?',ahora,l.id);
}
/* texto de partida: solo si el administrador nunca lo ha tocado */
export function siembra(sql,t){if(!uno(sql,"SELECT 1 x FROM ajustes WHERE clave='saber'"))guarda(sql,'saber',t)}
/* antes de que el asistente escriba, a pedido de alguien del equipo */
export function puedeActivar(sql,yo,id,ahora){const l=leadDe(sql,yo,id);noAjeno(yo,asesorDe(sql,l.persona));if(!ajustes(sql).auto.activo)throw new Falla('autoApagado',409);if(!ventana(sql,l.persona,ahora))throw new Falla('fueraDeVentana',409);return l.id}
export const activar=(sql,yo,id,ahora)=>activa(sql,puedeActivar(sql,yo,id,ahora),ahora);
export function pausar(sql,yo,id){callar(sql,leadDe(sql,yo,id).persona)}
