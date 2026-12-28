/* PANTALLAS DEL CRM. Las reglas están en nucleo.js y lo propio del negocio en empresa/fly.js. */
import {EMPRESA as E} from './empresa/fly.js';
import {ejemplos} from './empresa/ejemplos.js';
import * as N from './nucleo.js';
const $=(s,r=document)=>r.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),LLAVE='crm-fly-v1',vista=$('#vista');
const VISTAS=[['chats','Chats'],['hoy','Pendientes'],['embudo','Embudo'],['resultados','Resultados'],['informacion','Información']];
/* los datos de prueba viven solo en este navegador */
const inicio=()=>({chats:ejemplos(),info:E.informacion,abierto:'c2',borradores:{}});
let S;try{S=JSON.parse(localStorage.getItem(LLAVE))}catch{}if(!S||!Array.isArray(S.chats))S=inicio();
let ver='chats',F={q:'',et:'',as:''},modo='asesor',dentro=false,avisos={},pensando='',ia=null;
/* con un solo asesor sobran el filtro, el selector y el reporte por asesor */
const equipo=E.asesores.length>1;
const guarda=()=>{try{localStorage.setItem(LLAVE,JSON.stringify(S))}catch{}};
const C=(id=S.abierto)=>S.chats.find(c=>c.id===id);
const emp=()=>({...E,informacion:S.info});
let rn=0;const nota=t=>{const n=$('#nota');n.textContent=t;n.classList.add('si');clearTimeout(rn);rn=setTimeout(()=>n.classList.remove('si'),3200)};
const hace=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'ahora':m<60?m+' min':m<1440?Math.floor(m/60)+' h':Math.floor(m/1440)+' d'};
const hora=t=>new Date(t).toLocaleString('es-HN',{timeZone:'America/Tegucigalpa',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const opc=(L,v,vacio)=>(vacio!==undefined?`<option value="">${vacio}</option>`:'')+L.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
const et=e=>`<span class="et ${e.split(' ')[0]}">${e}</span>`,nombre=c=>c.cliente.nombre||'Cliente nuevo';

function pintaNav(){const n=N.pendientes(S.chats).length;$('#nav').innerHTML=VISTAS.map(([k,t])=>`<button type="button" data-ver="${k}" ${k===ver?'aria-current="page"':''}>${t}${k==='hoy'&&n?`<i>${n}</i>`:''}</button>`).join('')}
function pinta(){pintaNav();({chats:vChats,hoy:vHoy,embudo:vEmbudo,resultados:vResultados,informacion:vInfo})[ver]();guarda()}
const abrir=id=>{S.abierto=id;ver='chats';dentro=true;modo='asesor';pinta();if(matchMedia('(min-width:701px)').matches)$('#txt')?.focus()};

/* ---------- chats ---------- */
function vChats(){
  vista.innerHTML=`<div class="mesa ${dentro?'en':''}"><section class="lista" aria-label="Lista de chats"><div class="filtros"><input id="q" type="search" placeholder="Buscar cliente o destino" aria-label="Buscar" value="${esc(F.q)}"><div><select id="fEt" aria-label="Etiqueta">${opc(N.ETIQUETAS,F.et,'Todas')}</select>${equipo?`<select id="fAs" aria-label="Asesor">${opc(['Sin asignar',...E.asesores],F.as,'Todo el equipo')}</select>`:''}</div></div><ul id="filas"></ul><button type="button" class="b2 nuevo" id="crea">Simular cliente nuevo</button></section><section class="chat" id="chat"></section><aside class="ficha" id="ficha" aria-label="Ficha del cliente"></aside></div>`;
  pintaFilas();pintaChat();pintaFicha();
}
function pintaFilas(){
  const u=$('#filas');if(!u)return;const q=F.q.toLowerCase();
  const L=N.ordenar(S.chats).filter(c=>[nombre(c),c.viaje.destino,c.cliente.telefono,c.cotizacion?.numero].join(' ').toLowerCase().includes(q)&&(!F.et||N.etiquetaDe(c).etiqueta===F.et)&&(!F.as||(c.asesor||'Sin asignar')===F.as));
  u.innerHTML=L.map(c=>{const e=N.etiquetaDe(c),m=c.mensajes.at(-1);return`<li><button type="button" class="fila" data-abre="${c.id}" ${c.id===S.abierto?'aria-current="true"':''}><b>${esc(nombre(c))}</b><time>${m?hace(m.t):''}</time><span class="m">${m?(m.de==='asesor'?'Tú: ':'')+esc(m.texto.replace(/[*_\n]+/g,' ').slice(0,90)):'Sin mensajes'}</span><span class="x">${et(e.etiqueta)}<small>${esc(e.motivo)}</small>${N.espera(c)?'<span class="punto" style="margin-left:auto" title="Espera respuesta"></span>':''}</span></button></li>`}).join('')||'<li class="vacio">Ningún chat coincide con la búsqueda.</li>';
}
function pintaChat(){
  const c=C(),caja=$('#chat');if(!caja)return;if(!c){caja.innerHTML='<p class="vacio">Elige un chat de la lista.</p>';return}
  const e=N.etiquetaDe(c);
  caja.innerHTML=`<div class="cab"><button type="button" class="bl volver">Chats</button><div><h1>${esc(nombre(c))}</h1>${et(e.etiqueta)} <small>${esc(e.motivo)}</small></div><select id="etapa" aria-label="Etapa">${opc(E.etapas,c.etapa)}</select>${equipo?`<select id="asesor" aria-label="Asesor">${opc(E.asesores,c.asesor,'Sin asignar')}</select>`:''}<button type="button" class="b2 abre">Ficha</button></div><div class="msjs" id="msjs">${c.mensajes.map(m=>`<div class="msj ${m.de}">${esc(m.texto.replace(/[*]|(?<!\w)_|_(?!\w)/g,''))}<small>${m.plantilla?'Plantilla, ':''}${hora(m.t)}</small></div>`).join('')||'<p class="vacio">Escribe abajo como si fueras el cliente.</p>'}</div><div class="redacta" id="redacta"></div>`;
  $('#msjs').scrollTop=1e6;pintaRedacta();
}
function pintaRedacta(){
  const c=C(),r=$('#redacta');if(!r||!c)return;const v=N.ventana(c),cli=modo==='cliente',cerrada=!cli&&!v.abierta,a=avisos[c.id],p=pensando===c.id;
  r.innerHTML=`<div class="quien">Escribir como <button type="button" data-modo="asesor" aria-pressed="${!cli}">Asesor</button><button type="button" data-modo="cliente" aria-pressed="${cli}">Cliente (prueba)</button><span>${v.abierta?`Respuesta libre por ${v.horas} h`:'Pasaron más de 24 h'}</span></div>
  ${cerrada?`<p class="aviso">WhatsApp ya no permite escribir libremente aquí. Elige una plantilla aprobada; cada envío cuesta unos US$ 0.074.</p><div class="acc">${E.plantillas.map(([n],i)=>`<button type="button" class="b2" data-plant="${i}">${n}</button>`).join('')}</div>`
  :`${a?`<div class="aviso ${a.mal?'':'info'}">${a.lineas.map(esc).join('<br>')}</div>`:''}${cli?'':`<div class="rap">${E.rapidas.map(([n],i)=>`<button type="button" data-rap="${i}">${n}</button>`).join('')}</div>`}
  <textarea id="txt" aria-label="Mensaje" placeholder="${cli?'Escribe lo que diría el cliente':'Escribe tu respuesta o pide un borrador'}">${esc(cli?'':S.borradores[c.id]||'')}</textarea>
  <div class="acc">${cli?'':`<button type="button" class="b2" id="sugiere" ${p?'disabled':''}>${p?'Pensando…':'Sugerir respuesta'}</button>${p?'<button type="button" class="bl" id="para">Detener</button>':''}`}<button type="button" class="b1" id="envia">${cli?'Enviar como cliente':'Enviar'}</button></div>`}`;
}
function recibe(c,texto){
  c.mensajes.push({de:'cliente',t:Date.now(),texto});Object.assign(c,N.clasificar(texto));
  const h=N.completar(c,N.leerMensaje(texto),E.servicios);const s=N.etapaSugerida(c);if(s)c.etapa=s;
  avisos[c.id]=h.length?{lineas:['Leí del mensaje: '+h.join(', ')+'. Revísalo en la ficha.']}:null;
}
function envia(){
  const c=C(),t=$('#txt').value.trim();if(!t)return;
  if(modo==='cliente'){recibe(c,t);modo='asesor'}
  else{const A=N.revisar(t,c);if(A.length&&!(avisos[c.id]?.mal&&avisos[c.id].texto===t)){S.borradores[c.id]=t;avisos[c.id]={mal:1,texto:t,lineas:[...A,'Si es correcto, presiona Enviar otra vez.']};pintaRedacta();guarda();return}
    c.mensajes.push({de:'asesor',t:Date.now(),texto:t});delete S.borradores[c.id];avisos[c.id]=null}
  pintaNav();pintaFilas();pintaChat();pintaFicha();guarda();$('#txt')?.focus();
}
let corta=null;
async function sugiere(){
  const c=C(),id=c.id,n=c.mensajes.length;if(!n)return nota('Primero escribe un mensaje como cliente.');
  let lineas=[],texto='';
  if(ia){
    pensando=id;corta=new AbortController();pintaRedacta();
    try{const r=await ia.json(N.pedido(c,emp()),{modelTier:'default',cache:false,signal:corta.signal});
      if(c.mensajes.length!==n){pensando='';pintaRedacta();return nota('Llegó otro mensaje. Pide el borrador de nuevo.')}
      if(N.ETIQUETAS.includes(r?.etiqueta)){c.etiqueta=r.etiqueta;c.motivo=String(r.motivo||'').slice(0,40)}
      const h=N.completar(c,r?.datos||{},E.servicios),s=N.etapaSugerida(c);if(s)c.etapa=s;texto=String(r?.respuesta||'').slice(0,1200);lineas.push('Borrador de la IA. Revísalo antes de enviar.');if(h.length)lineas.push('Completó la ficha: '+h.join(', ')+'.');
    }catch(e){pensando='';pintaRedacta();if(e?.code==='cancelled')return;lineas.push({not_granted:'No se dio permiso para usar la IA.',rate_limited:'La IA llegó a su límite por ahora.'}[e?.code]||'La IA no respondió.')}
    pensando='';
  }else lineas.push('La IA no está disponible en esta vista.');
  if(!texto){texto=N.borrador(c);lineas.push('Este borrador sale de reglas fijas.')}
  const A=N.revisar(texto,c);avisos[id]=A.length?{mal:1,lineas:[...lineas,...A]}:{lineas};S.borradores[id]=texto;guarda();
  if(S.abierto===id&&ver==='chats'){modo='asesor';pintaFilas();pintaChat();pintaFicha();$('#txt')?.focus()}else nota('El borrador de '+nombre(c)+' está listo.');
}

/* ---------- ficha ---------- */
function pintaFalta(){
  const c=C(),x=$('#falta');if(!x)return;const L=N.faltantes(c),visa=c.viaje.servicio==='Visa';
  x.innerHTML=L.length?`<p class="aviso"><b>Falta:</b> ${esc(L.join(', '))}.</p>`:visa?'<p class="aviso info">Datos listos para la asesoría de visa.</p>':'<p class="aviso info">Datos completos para cotizar.</p>';
  if(!visa)x.innerHTML+='<button type="button" class="b2" id="cab">Copiar para la cabina</button>';
}
const plata=c=>{const q=c.cotizacion;return`<p class="plata"><span>Total</span><b>${N.usd(q.total)}, ${N.lps(q.total,q.tasa)}</b></p><p class="plata"><span>Saldo</span><b>${N.usd(N.saldo(c))}, ${N.lps(N.saldo(c),q.tasa)}</b></p><p class="plata"><span>Vence</span><b>${N.fechaDMA(N.vence(c))}</b></p>`};
function pintaFicha(){
  const c=C(),x=$('#ficha');if(!x)return;if(!c){x.innerHTML='';return}
  const v=c.viaje,q=c.cotizacion,i=(k,l,val,t='text',cl='')=>`<label class="${cl}">${l}<input id="f_${k.replace('.','_')}" data-k="${k}" type="${t}" value="${esc(val)}" ${t==='number'?'min="0" inputmode="decimal" step="any"':''}></label>`,s=(k,l,L,val,cl='')=>`<label class="${cl}">${l}<select data-k="${k}" id="f_${k.replace('.','_')}">${opc(L,val,'Elegir')}</select></label>`,a=(k,l,val)=>`<label class="t">${l}<textarea rows="2" data-k="${k}" id="f_${k.replace('.','_')}">${esc(val)}</textarea></label>`;
  x.innerHTML=`<button type="button" class="bl cierra">Cerrar ficha</button><div id="falta"></div>
  <h2>Cliente</h2><div class="dos">${i('cliente.nombre','Nombre',c.cliente.nombre,'text','t')}${i('cliente.telefono','Teléfono',c.cliente.telefono)}${s('origen','Origen',E.origenes,c.origen)}${i('cliente.correo','Correo',c.cliente.correo)}${i('cliente.documento','ID o RTN',c.cliente.documento)}</div>
  <h2>Viaje</h2><div class="dos">${s('viaje.servicio','Servicio',E.servicios,v.servicio)}${s('viaje.tipo','Tipo',['Ida y vuelta','Solo ida','Multidestino'],v.tipo)}${i('viaje.salida','Sale de',v.salida)}${i('viaje.destino','Destino',v.destino)}${i('viaje.ida','Ida',v.ida,'date')}${i('viaje.regreso','Regreso',v.regreso,'date')}<div class="cuatro t">${i('viaje.adultos','Adultos',v.adultos,'number')}${i('viaje.ninos','Niños',v.ninos,'number')}${i('viaje.bebes','Bebés',v.bebes,'number')}${i('viaje.mayores','60 o más',v.mayores,'number')}</div>${v.ninos?i('viaje.edades','Edades de los niños',v.edades,'text','t'):''}${a('viaje.notas','Comentarios',v.notas)}${a('pasajeros','Pasajeros, como en el pasaporte',c.pasajeros)}</div>
  ${v.servicio==='Visa'||c.visa.pais?`<h2>Visa</h2><div class="dos">${i('visa.pais','País',c.visa.pais)}${i('visa.tipo','Tipo de visa',c.visa.tipo)}${a('visa.pendientes','Documentos pendientes',c.visa.pendientes)}${i('visa.estado','Estado del trámite',c.visa.estado,'text','t')}</div>`:''}
  <h2>Cotización</h2>${q?`<div id="plata">${plata(c)}</div><div class="dos" style="margin-top:10px">${i('cotizacion.numero','Número',q.numero)}${i('cotizacion.fecha','Fecha',q.fecha,'date')}${i('cotizacion.total','Total en US$',q.total,'number')}${i('cotizacion.pagado','Pagado en US$',q.pagado,'number')}${i('cotizacion.tasa','Tasa',q.tasa,'number')}<label>Vigencia<select data-k="cotizacion.vigencia" id="f_vig">${[1,2,3].map(n=>`<option value="${n}" ${+q.vigencia===n?'selected':''}>${n} día${n>1?'s':''}</option>`).join('')}</select></label></div>`:'<p>Todavía no tiene cotización.</p><button type="button" class="b2" id="cotiza" style="margin-top:8px">Anotar la cotización de la cabina</button>'}
  <h2>Seguimiento</h2><div class="dos">${i('proxima','Próxima fecha',c.proxima,'date')}${c.etapa==='Perdida'?s('perdida','Motivo de pérdida',E.motivosPerdida,c.perdida):''}${a('notas','Notas internas',c.notas)}</div>`;pintaFalta();
}
function cambia(e){
  const c=C(),k=e.target.dataset.k;let x=e.target.value;if(['number'].includes(e.target.type)||k==='cotizacion.vigencia'){x=Math.max(0,+x||0);if(/^viaje/.test(k))x=Math.min(30,Math.round(x))}
  const[a,b]=k.split('.');if(b)c[a][b]=x;else c[a]=x;
  const s=N.etapaSugerida(c);if(s){c.etapa=s;$('#etapa').value=s}
  pintaFalta();pintaFilas();pintaNav();if(/nombre$/.test(k))$('.cab h1').textContent=nombre(c);if(k==='cotizacion.tasa'&&!x)e.target.value=c.cotizacion.tasa=E.tasa;
  if(a==='cotizacion')$('#plata').innerHTML=plata(c);
  // se redibuja después de que el foco pasó al siguiente campo, para no perderlo
  if(/viaje\.(ninos|servicio)/.test(k))setTimeout(()=>{const f=$('#ficha');if(!f)return;const y=f.scrollTop,q=document.activeElement?.id;pintaFicha();f.scrollTop=y;q&&document.getElementById(q)?.focus()});
  guarda();
}
function ponEtapa(c,x){c.etapa=x;const hoy=N.hoyHN();if(x==='Cotizada'&&!c.proxima)c.proxima=N.masDias(hoy,1);if(['Pagada','Viaje realizado','Perdida'].includes(x))c.proxima=''}

/* ---------- otras vistas ---------- */
function vHoy(){
  const P=N.pendientes(S.chats);vista.innerHTML=`<div class="pag"><h1>Pendientes</h1><p>Lo que alguien debe atender ahora: chats sin respuesta, cotizaciones por vencer, saldos y seguimientos.</p>${P.length?`<ul class="pend">${P.map(p=>`<li class="${p.urge?'urge':''}"><b>${p.tipo}</b><span><b>${esc(nombre(C(p.id)))}</b>, ${esc(C(p.id).viaje.destino||C(p.id).viaje.servicio||'sin destino')}. ${esc(p.detalle)}.</span><button type="button" class="b2" data-abre="${p.id}">Abrir chat</button></li>`).join('')}</ul>`:'<p class="vacio">No hay nada pendiente.</p>'}</div>`;
}
function vEmbudo(){
  const y=$('.embudo')?.scrollLeft||0;vista.innerHTML=`<div class="pag" style="padding-bottom:0"><h1>Embudo</h1><p>Arrastra una tarjeta o cambia su etapa desde la lista.</p></div><div class="embudo">${E.etapas.map(e=>{const L=S.chats.filter(c=>c.etapa===e),m=L.reduce((a,c)=>a+(c.cotizacion?.total||0),0);return`<section class="col" data-col="${e}"><h2>${e}<span>${L.length}</span></h2><small>${m?N.usd(m)+' cotizado':'Sin monto'}</small>${N.ordenar(L).map(c=>`<article class="tar" draggable="true" data-tar="${c.id}"><button type="button" class="nom" data-abre="${c.id}">${esc(nombre(c))}</button><small>${esc(c.viaje.destino||c.viaje.servicio||'Sin destino')}${c.cotizacion?', '+N.usd(c.cotizacion.total):''}</small><small>${[equipo?c.asesor||'Sin asignar':'',c.etapa==='Perdida'?c.perdida||'Sin motivo':''].filter(Boolean).map(esc).join(', ')}</small><select data-mueve="${c.id}" aria-label="Etapa de ${esc(nombre(c))}">${opc(E.etapas,c.etapa)}</select></article>`).join('')}</section>`}).join('')}</div>`;$('.embudo').scrollLeft=y;
}
function vResultados(){
  const r=N.resultados(S.chats,E.ganadas),mx=L=>Math.max(1,...L.map(x=>x.consultas)),B=L=>L.map(x=>`<div class="bar"><span>${esc(x.nombre)}</span><div><i style="width:${x.consultas/mx(L)*100}%"><i style="width:${x.consultas?x.ventas/x.consultas*100:0}%"></i></i></div><small>${x.ventas} de ${x.consultas}</small></div>`).join('');
  vista.innerHTML=`<div class="pag"><h1>${r.ventas} de ${r.consultas} consultas terminaron en venta</h1><p>Cuentan como venta las etapas Confirmada, Pagada y Viaje realizado. La utilidad y la comisión se quedan en la cabina.</p><dl class="cifras"><div><dd>${Math.round(r.tasa*100)}%</dd><dt>Tasa de cierre</dt></div><div><dd>${r.cotizadas}</dd><dt>Con cotización</dt></div><div><dd>${N.usd(r.monto)}</dd><dt>Vendido</dt></div><div><dd>${r.respuesta===null?'Sin datos':r.respuesta<90?Math.round(r.respuesta)+' min':(r.respuesta/60).toFixed(1)+' h'}</dd><dt>Primera respuesta, mediana</dt></div></dl><div class="pares"><section class="panel"><h2>Ventas según de dónde llegó el cliente</h2>${B(r.origen)}</section>${equipo?`<section class="panel"><h2>Ventas por asesor</h2>${B(r.asesor)}</section>`:''}</div></div>`;
}
function vInfo(){
  vista.innerHTML=`<div class="pag"><h1>Lo que la IA puede decir</h1><p>La IA solo usa este texto y los datos del chat. Edítalo y pide un borrador para ver el cambio. No escribas aquí cargos, utilidad ni comisión.</p><div class="pares"><section class="panel"><h2>Información del negocio</h2><textarea id="info" aria-label="Información del negocio" maxlength="8000">${esc(S.info)}</textarea><button type="button" class="bl" id="infoR">Volver al texto original</button></section><section class="panel reg"><h2>Reglas fijas</h2><ul>${E.reglas.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></section></div></div>`;
}

/* ---------- eventos ---------- */
async function copia(t){try{await navigator.clipboard.writeText(t);return true}catch{const x=document.createElement('textarea');x.value=t;document.body.append(x);x.select();const ok=document.execCommand('copy');x.remove();return ok}}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset,c=C();
  if(d.ver){ver=d.ver;dentro=false;pinta();vista.scrollTop=0}
  else if(d.abre)abrir(d.abre);
  else if(d.modo){const t=$('#txt');if(modo==='asesor'&&t)S.borradores[c.id]=t.value;modo=d.modo;pintaRedacta();$('#txt')?.focus()}
  else if(d.rap){S.borradores[c.id]=E.rapidas[d.rap][1];avisos[c.id]=null;pintaRedacta();$('#txt').focus()}
  else if(d.plant){const t=E.plantillas[d.plant][1].replace('{nombre}',c.cliente.nombre.split(' ')[0]||'').replace('{destino}',c.viaje.destino||'tu destino').replace('Hola ,','Hola,');c.mensajes.push({de:'asesor',t:Date.now(),texto:t,plantilla:1});pintaNav();pintaFilas();pintaChat();guarda()}
  else if(b.classList.contains('volver')){dentro=false;vChats()}
  else if(b.classList.contains('abre'))$('#ficha').classList.add('ve');
  else if(b.classList.contains('cierra'))$('#ficha').classList.remove('ve');
  else switch(b.id){
    case'envia':envia();break;case'sugiere':sugiere();break;case'para':corta?.abort();break;
    case'crea':{const n={...ejemplos()[0],id:'n'+Date.now(),cliente:{nombre:'',telefono:'',correo:'',documento:''},viaje:N.viajeVacio(),mensajes:[],etapa:'Nuevo',etiqueta:'Duda',motivo:'recién llegado',origen:'Directo',asesor:equipo?'':E.asesores[0],cotizacion:null};S.chats.push(n);F={q:'',et:'',as:''};S.abierto=n.id;dentro=true;modo='cliente';pinta();$('#txt').focus();break}
    case'cab':nota(await copia(N.textoCabina(c))?'Copiado. Pégalo en la cabina, en el cuadro del mensaje.':'No se pudo copiar en este navegador.');break;
    case'cotiza':c.cotizacion={numero:'',fecha:N.hoyHN(),vigencia:E.vigenciaDias,total:0,tasa:E.tasa,pagado:0};if(['Nuevo','Datos incompletos','Por cotizar'].includes(c.etapa))ponEtapa(c,'Cotizada');pinta();$('#ficha').classList.add('ve');$('#f_cotizacion_numero').focus();break;
    case'infoR':S.info=E.informacion;vInfo();guarda();break;
    case'reinicia':if(d.seguro){S=inicio();avisos={};delete d.seguro;b.textContent='Reiniciar ejemplos';pinta();nota('Volviste a los ejemplos.')}else{d.seguro=1;b.textContent='Se borran tus cambios. Presiona otra vez';setTimeout(()=>{delete d.seguro;b.textContent='Reiniciar ejemplos'},4000)}
  }
});
document.addEventListener('input',e=>{const i=e.target.id;if(i==='q'){F.q=e.target.value;pintaFilas()}else if(i==='txt'&&modo==='asesor'){S.borradores[S.abierto]=e.target.value;guarda()}else if(i==='info'){S.info=e.target.value;guarda()}});
document.addEventListener('change',e=>{const t=e.target,c=C();
  if(t.dataset.k)cambia(e);else if(t.id==='fEt'){F.et=t.value;pintaFilas()}else if(t.id==='fAs'){F.as=t.value;pintaFilas()}
  else if(t.id==='etapa'){ponEtapa(c,t.value);pintaNav();pintaFilas();pintaChat();pintaFicha();guarda()}else if(t.id==='asesor'){c.asesor=t.value;pintaFilas();guarda()}
  else if(t.dataset.mueve){ponEtapa(C(t.dataset.mueve),t.value);pinta()}});
document.addEventListener('keydown',e=>{if(e.target.id==='txt'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();envia()}if(e.key==='Escape')$('#ficha')?.classList.remove('ve')});
document.addEventListener('dragstart',e=>{const t=e.target.closest?.('[data-tar]');if(t)e.dataTransfer.setData('text/plain',t.dataset.tar)});
document.addEventListener('dragover',e=>{const k=e.target.closest?.('[data-col]');document.querySelectorAll('.sobre').forEach(x=>x!==k&&x.classList.remove('sobre'));if(k){e.preventDefault();k.classList.add('sobre')}});
document.addEventListener('drop',e=>{const k=e.target.closest?.('[data-col]'),c=C(e.dataTransfer.getData('text/plain'));if(k&&c){e.preventDefault();ponEtapa(c,k.dataset.col);pinta()}});
document.addEventListener('dragend',()=>document.querySelectorAll('.sobre').forEach(x=>x.classList.remove('sobre')));
pinta();
window.claude?.use?.('sample').then(f=>{ia=f}).catch(()=>{});
