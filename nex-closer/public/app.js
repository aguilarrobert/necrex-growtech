/* PANTALLAS DE NEX CLOSER. Cada vista pide sus datos, se dibuja y responde a los botones con data-a="acción". */
import {api,DEMO} from './api.js';
const $=(s,r=document)=>r.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),V=$('#ventana');
const S={yo:null,empresa:null,empresas:[],equipo:[],ajustes:null,leads:[],vista:'inicio',modo:'tablero',dias:30,f:{q:'',origen:'',resp:''},abierto:null,lado:'chat',pulso:'',n:0};
const ERRORES={red:'No hay conexión. Revisa tu internet e intenta de nuevo.',interno:'Algo falló de nuestro lado. Intenta de nuevo.',incorrecto:'El correo o la contraseña no coinciden.',bloqueado:'Demasiados intentos. Espera 15 minutos.',sinActivar:'Falta activar la primera cuenta en el servidor.',sinEmpresa:'Tu cuenta no tiene una empresa activa.',permiso:'No tienes permiso para hacer eso.',noExiste:'Ese dato ya no existe o no es tuyo.',nombre:'Escribe el nombre completo.',telefono:'Revisa el teléfono. Si no es de Honduras, incluye el código del país.',telefonoExiste:'Otro contacto ya tiene ese teléfono.',correo:'Revisa el correo.',valor:'Revisa el valor.',titulo:'Escribe un título.',texto:'Escribe el texto.',fecha:'Elige la fecha y la hora.',motivo:'Elige por qué se perdió.',claveDebil:'La contraseña debe tener al menos 10 caracteres.',claveAjena:'Esa persona también trabaja en otra empresa. Solo ella puede cambiar su contraseña.',yaEsta:'Esa persona ya está en el equipo.',empresaExiste:'Ya hay una empresa con ese nombre.',etapas:'Cada etapa necesita un nombre distinto. Debe haber al menos una abierta, una ganada y una perdida.',etapaConLeads:'Esa etapa tiene leads. Muévelos antes de quitarla o cambiar su tipo.',vacio:'Deja al menos una opción.',sinWhatsapp:'WhatsApp todavía no está conectado. Conéctalo en Ajustes.',fueraDeVentana:'Pasaron más de 24 horas desde su último mensaje. WhatsApp ya no permite escribir libremente.',sinTelefono:'Este contacto no tiene teléfono.',numero:'Revisa el número: son solo dígitos, tal como aparece en Meta.',numeroOcupado:'Ese número ya está conectado a otra empresa.',metaClave:'Meta no aceptó la clave de acceso. Puede estar vencida.',metaRechazo:'Meta rechazó la solicitud. Revisa los permisos y los datos.',metaNoResponde:'Meta no respondió. Intenta de nuevo.',faltaServidor:'Faltan claves en el servidor. Pide a NEXCRA que las configure.'};
const mensaje=e=>{if(!e||!e.error)console.error(e);return ERRORES[e&&e.error]||ERRORES.interno};
let rn;const nota=t=>{const n=$('#nota');(V.open?V:document.body).append(n);n.textContent=t;n.classList.add('si');clearTimeout(rn);rn=setTimeout(()=>n.classList.remove('si'),3500)};
const I=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="${d}"/></svg>`;
const IC={inicio:I('M4 11 12 4l8 7v9H4z'),leads:I('M4 5h5v14H4zM15 5h5v9h-5z'),metricas:I('M5 20V11M12 20V4M19 20v-6'),ajustes:I('M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M7 14v6'),empresas:I('M4 20V5h9v15M13 10h7v10H4M7 9h3M7 13h3'),chat:I('M20 5H4v15l4-4h12z'),tarea:I('M5 12l5 5L20 6'),frio:I('M12 7v5l3 3M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18')};
const ISO=(a,b)=>`<svg viewBox="0 0 170 160" aria-hidden="true"><path d="M123.6 0H66A66 66 0 0 0 0 66V160L36 132H117.5L138 100H66A34 34 0 0 1 66 32H103.1Z" fill="${a}"/><path d="M52 46H84L96.1 64.9 137.6 0H169.6L112 90H80Z" fill="${b}"/></svg>`;

/* ---------- formatos ---------- */
const plata=(c,m=S.ajustes.moneda)=>(m==='USD'?'$':'L ')+(c/100).toLocaleString('en-US',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
const pct=x=>x===null?'Sin datos':Math.round(x*100)+'%',num=x=>x.toLocaleString('en-US'),plural=(n,a,b=a+'s')=>`${num(n)} ${n===1?a:b}`;
const hace=t=>{const m=Math.max(0,(Date.now()-t)/6e4);return m<1?'ahora':m<60?`${m|0} min`:m<1440?`${m/60|0} h`:`${m/1440|0} d`};
const dia=t=>new Date(t).toLocaleDateString('es-HN',{day:'numeric',month:'short'}),hora=t=>new Date(t).toLocaleString('es-HN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const dura=(m)=>m===null?'Sin datos':m<90?Math.round(m)+' min':m<2880?(m/60).toFixed(1).replace('.0','')+' h':(m/1440).toFixed(1).replace('.0','')+' días';
const tel=t=>t?(/^504\d{8}$/.test(t)?`+504 ${t.slice(3,7)}-${t.slice(7)}`:'+'+t):'';
const quien=id=>id===null?'Sin asignar':(S.equipo.find(u=>u.id===id)||{nombre:'Exintegrante'}).nombre,ini=id=>`<span class="ini" title="${esc(quien(id))}">${esc(quien(id).split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase())}</span>`;
const op=(L,v,vacio)=>(vacio!==undefined?`<option value="">${vacio}</option>`:'')+L.map(x=>{const[k,t]=Array.isArray(x)?x:[x,x];return`<option value="${esc(k)}" ${String(k)===String(v??'')?'selected':''}>${esc(t)}</option>`}).join('');
const activos=()=>S.equipo.filter(u=>u.activo).map(u=>[u.id,u.nombre]),etapa=id=>S.ajustes.etapas.find(e=>e.id===id)||{},admin=()=>S.yo.rol==='admin';
const demo=()=>DEMO?'<p class="demo">Demostración con clientes inventados. Puedes tocar todo; al recargar vuelve al inicio.</p>':'';

/* ---------- entrar ---------- */
function vEntrar(error=''){
  document.title='Entrar a Nex CLOSER';S.yo=null;cierra();
  $('#app').innerHTML=`<div class="entrar"><div class="cara">${ISO('#fff','#0D0D10')}</div><form id="fEntrar"><img class="logo" src="marca/${tema()==='claro'?'logo-claro':'logo-oscuro'}.svg" width="1278" height="168" alt="Nex CLOSER"><h1>Entra a tus ventas</h1><p class="error" role="alert">${esc(error)}</p><label>Correo<input name="correo" type="email" autocomplete="username" required ${DEMO?'value="robert@ejemplo.com"':''}></label><label>Contraseña<input name="clave" type="password" autocomplete="current-password" required ${DEMO?'value="demostracion"':''}></label><button class="b p">Entrar</button>${DEMO?'<p class="s">Es una demostración. Presiona Entrar, los datos ya están puestos.</p>':''}</form></div>`;
}
function vClave(){
  $('#app').innerHTML=`<div class="entrar"><div class="cara">${ISO('#fff','#0D0D10')}</div><form id="fClave"><h1>Crea tu contraseña</h1><p>La que te dieron era temporal. Usa al menos 10 caracteres.</p><p class="error" role="alert"></p><label>Contraseña temporal<input name="actual" type="password" autocomplete="current-password" required></label><label>Contraseña nueva<input name="clave" type="password" autocomplete="new-password" minlength="10" required></label><button class="b p">Guardar y entrar</button><button type="button" class="b t" data-a="salir">Salir</button></form></div>`;
}
async function arranca(){
  let s;try{s=await api('sesion')}catch(e){return vEntrar(mensaje(e))}
  if(!s.yo)return vEntrar();Object.assign(S,s,{leads:[],pulso:'',f:{q:'',origen:'',resp:''}});if(s.yo.temporal)return vClave();
  S.ajustes=await api('ajustes');marco();await ir(VISTAS.some(v=>v[0]===location.hash.slice(1)&&(v[0]!=='empresas'||S.yo.plataforma))?location.hash.slice(1):'inicio');
}
const tema=()=>document.documentElement.dataset.tema;
const guardaTema=t=>{document.documentElement.dataset.tema=t;try{localStorage.setItem('nex-tema',t)}catch{}};
try{const t=localStorage.getItem('nex-tema');if(t)document.documentElement.dataset.tema=t}catch{}

/* ---------- marco ---------- */
const VISTAS=[['inicio','Inicio'],['leads','Leads'],['metricas','Métricas'],['ajustes','Ajustes'],['empresas','Empresas']];
const yoHTML=c=>`<div class="yo ${c}"><b>${esc(S.yo.nombre)}</b><small>${esc(S.yo.correo)}</small><button class="b" data-a="tema">${tema()==='claro'?'Usar tema oscuro':'Usar tema claro'}</button><button class="b" data-a="miClave">Cambiar contraseña</button><button class="b" data-a="salir">Salir</button></div>`;
function marco(){
  $('#app').innerHTML=`<div class="marco"><div class="lado"><img src="marca/logo-oscuro.svg" width="1278" height="168" alt="Nex CLOSER">${S.empresas.length>1?`<label><select id="empresa" aria-label="Empresa">${op(S.empresas.map(e=>[e.id,e.nombre]),S.empresa.id)}</select></label>`:`<p class="emp">${esc(S.empresa.nombre)}</p>`}<nav aria-label="Secciones"></nav>${yoHTML('')}</div><main id="v" tabindex="-1"></main></div>`;
}
function nav(){$('.lado nav').innerHTML=VISTAS.filter(v=>v[0]!=='empresas'||S.yo.plataforma).map(([k,t])=>`<button data-a="ir" data-v="${k}" ${S.vista===k?'aria-current="page"':''}>${IC[k]}${t}${k==='inicio'&&S.n?`<i>${S.n}</i>`:''}</button>`).join('')}
let turno=0;
async function ir(v,silencio){
  S.vista=v;const t=++turno;document.title=VISTAS.find(x=>x[0]===v)[1]+', Nex CLOSER';if(location.hash.slice(1)!==v)history.replaceState(null,'','#'+v);nav();const m=$('#v');if(!silencio){m.innerHTML='<p class="vacio">Cargando…</p>';m.scrollTop=0}
  try{const pide={inicio:()=>api('inicio'),leads:()=>api('leads'),metricas:()=>api('metricas/'+S.dias),ajustes:async()=>[await api('equipo'),admin()?await api('whatsapp'):null],empresas:()=>api('empresas')},d=await pide[v]();if(t!==turno||!S.yo)return;({inicio:vInicio,leads:vLeads,metricas:vMetricas,ajustes:vAjustes,empresas:vEmpresas})[v](d);nav()}
  catch(e){if(t===turno)falla(e,()=>m.innerHTML=`<p class="error">${esc(mensaje(e))}</p><button class="b" data-a="ir" data-v="${v}" style="margin-top:12px">Reintentar</button>`)}
}
const falla=(e,otro)=>{if(e&&e.error==='sesion')vEntrar('Tu sesión terminó. Entra de nuevo.');else otro?otro():nota(mensaje(e))};

/* ---------- inicio ---------- */
const cambio=(a,b,f=x=>x)=>b?(a===b?'Igual que en el periodo anterior':`${a>b?'Subió':'Bajó'} desde ${f(b)} en el periodo anterior`):'Sin datos del periodo anterior';
const embudo=L=>{const x=Math.max(1,...L.map(e=>e.leads));return`<ul class="emb">${L.map(e=>`<li><button data-a="verEtapa"><span class="l"><span>${esc(e.nombre)}</span><span>${plural(e.leads,'lead')}${e.valor?', '+plata(e.valor):''}</span></span><div class="barra ${e.leads?'':'c'}" style="width:${e.leads/x*100}%"></div></button></li>`).join('')}</ul>`};
function vInicio({metricas:m,pendientes:P}){
  S.n=P.length;const Q={chat:['Contestar',p=>`Espera hace ${hace(p.desde)}: ${p.texto}`],tarea:['Hecha',p=>`${p.desde<Date.now()?'Era para':'Es para'} ${hora(p.desde)}: ${p.texto}`],frio:['Retomar',p=>`Sin movimiento hace ${hace(p.desde)}`]};
  $('#v').innerHTML=`${demo()}<div class="cab"><h1>Hola, ${esc(S.yo.nombre.split(' ')[0])}</h1><button class="b p" data-a="nuevo">Nuevo lead</button></div>
  <section class="lema">${ISO('#fff','#0D0D10')}<p>${admin()?'Vendido':'Vendiste'} en los últimos 30 días</p><p class="g">${plata(m.ahora.vendido)}</p><p>${cambio(m.ahora.vendido,m.antes.vendido,plata)}</p><dl><div><dt>leads nuevos</dt><dd>${num(m.ahora.nuevos)}</dd></div><div><dt>tasa de cierre</dt><dd>${pct(m.ahora.tasa)}</dd></div><div><dt>en ventas abiertas</dt><dd>${plata(m.abierto.valor)}</dd></div></dl></section>
  <div class="dos"><section><h2>${P.length?plural(P.length,'pendiente')+' para hoy':'Pendientes de hoy'}</h2>${P.length?`<ul class="pend">${P.slice(0,12).map(p=>`<li><span class="ic ${p.orden<2?'u':''}">${IC[p.tipo]}</span><button class="n" data-a="abre" data-id="${p.lead}"><b>${esc(p.nombre)}</b><p class="s">${esc(Q[p.tipo][1](p))}</p></button><button class="b" data-a="${p.tipo==='tarea'?'hechaInicio':'abre'}" data-id="${p.tipo==='tarea'?p.actividad:p.lead}">${Q[p.tipo][0]}</button></li>`).join('')}</ul>${P.length>12?`<p class="s">Y ${P.length-12} más.</p>`:''}`:'<p class="vacio">Todo al día. Los chats sin contestar, las tareas y los leads olvidados aparecerán aquí.</p>'}</section>
  <section><h2>Embudo de ventas</h2>${embudo(m.etapas)}</section></div>`;
}

/* ---------- leads ---------- */
function vLeads(d){
  if(d)S.leads=d.leads;const F=S.f;
  $('#v').innerHTML=`${demo()}<div class="cab"><h1>Leads</h1><div class="opc" role="group" aria-label="Cómo verlos"><button data-a="modo" data-v="tablero" aria-pressed="${S.modo==='tablero'}">Tablero</button><button data-a="modo" data-v="lista" aria-pressed="${S.modo==='lista'}">Lista</button></div><button class="b p" data-a="nuevo">Nuevo lead</button></div>
  <div class="filtros"><input id="q" type="search" placeholder="Buscar nombre, teléfono o título" aria-label="Buscar" value="${esc(F.q)}"><select id="fo" aria-label="Origen">${op(S.ajustes.origenes,F.origen,'Orígenes')}</select>${S.equipo.length>1?`<select id="fr" aria-label="Responsable">${op([['0','Sin asignar'],...activos()],F.resp,'Equipo')}</select>`:''}</div><div id="cuerpo"></div>`;
  pintaLeads();
}
const filtra=()=>{const F=S.f,q=F.q.toLowerCase().trim(),n=q.replace(/\D/g,'');return S.leads.filter(l=>(!q||[l.nombre,l.titulo,l.negocio,l.correo].join(' ').toLowerCase().includes(q)||(n.length>3&&(l.telefono||'').includes(n)))&&(!F.origen||l.origen===F.origen)&&(!F.resp||String(l.responsable||0)===F.resp))};
const espera=l=>l.ultimoDe==='cliente'&&etapa(l.etapa).tipo==='abierta';
function pintaLeads(){
  const L=filtra(),c=$('#cuerpo');if(!c)return;const x=$('.tablero')?.scrollLeft||0;
  if(!S.leads.length){c.innerHTML='<p class="vacio">Todavía no hay leads. Crea el primero, o conecta WhatsApp en Ajustes para que entren solos.</p>';return}
  if(S.modo==='lista'){c.innerHTML=L.length?`<div class="rueda"><table class="tabla"><thead><tr><th>Contacto</th><th>Etapa</th><th class="o">Origen</th><th class="o">Responsable</th><th class="d">Valor</th><th class="d o">Movido</th></tr></thead><tbody>${L.slice(0,300).map(l=>`<tr data-a="abre" data-id="${l.id}"><td><button class="n">${esc(l.nombre)}</button><br><small>${esc(l.titulo!==l.nombre?l.titulo:tel(l.telefono))}</small></td><td>${esc(etapa(l.etapa).nombre)}${espera(l)?`<span class="chat">${IC.chat}Sin contestar</span>`:''}</td><td class="o">${esc(l.origen)}</td><td class="o">${esc(quien(l.responsable))}</td><td class="d">${l.valor?plata(l.valor):''}</td><td class="d o">${hace(l.movido)}</td></tr>`).join('')}</tbody></table></div>${L.length>300?`<p class="s">Se muestran 300 de ${num(L.length)}. Usa la búsqueda para llegar a los demás.</p>`:''}`:'<p class="vacio">Ningún lead coincide con la búsqueda.</p>';return}
  c.innerHTML=`<div class="tablero">${S.ajustes.etapas.map(e=>{const M=L.filter(l=>l.etapa===e.id);return`<section class="col ${e.tipo}" data-col="${e.id}"><header><h3>${esc(e.nombre)}</h3><b>${M.length}</b><small>${plata(M.reduce((a,l)=>a+l.valor,0))}</small></header>${M.slice(0,40).map(l=>`<button class="tar" draggable="true" data-a="abre" data-id="${l.id}"><span class="n">${esc(l.nombre)}</span>${l.titulo!==l.nombre?`<small>${esc(l.titulo)}</small>`:''}${l.valor?`<span class="v">${plata(l.valor)}</span>`:''}${espera(l)?`<span class="chat">${IC.chat}<span>${esc(l.ultimoTexto)}</span></span>`:''}<span class="f"><span>${[l.origen,hace(l.movido)].filter(Boolean).map(esc).join(', ')}</span>${S.equipo.length>1?ini(l.responsable):''}</span></button>`).join('')}${M.length>40?`<small>Y ${M.length-40} más en la lista.</small>`:''}</section>`}).join('')}</div>`;$('.tablero').scrollLeft=x;
}

/* ---------- ventana de un lead ---------- */
const abre=(html,clase='')=>{const n=$('#nota');document.body.append(n);V.className=clase;V.innerHTML=html;if(!V.open)V.showModal();V.append(n)};   // el aviso va dentro de la ventana para verse encima
const cierra=()=>{S.abierto=null;if(V.open)V.close()};
function vNuevo(){
  abre(`<form class="vent" id="fNuevo"><h2>Nuevo lead</h2><p class="error" role="alert"></p><div class="campos"><label class="t">Nombre del contacto<input name="nombre" required maxlength="80" autocomplete="off"></label><label>Teléfono<input name="telefono" type="tel" placeholder="9999-9999" autocomplete="off"></label><label>Correo<input name="correo" type="email" autocomplete="off"></label><label class="t">¿Qué le interesa?<input name="titulo" maxlength="120" placeholder="Ejemplo: paquete para dos personas"></label><label>Valor estimado (${S.ajustes.moneda==='USD'?'$':'L'})<input name="valor" type="number" min="0" step="any" inputmode="decimal"></label><label>Origen<select name="origen">${op(S.ajustes.origenes,'','Sin origen')}</select></label></div><div class="pie"><button type="button" class="b t" data-a="cierra">Cancelar</button><button class="b p">Guardar lead</button></div></form>`);
}
async function vLead(id){try{const d=await api('leads/'+id);S.lado=d.mensajes.length?'chat':'act';pintaLead(d)}catch(e){falla(e)}}
function pintaLead(d){
  const borr=$('#msj')?.value||'',mismo=S.abierto&&S.abierto.lead.id===d.lead.id;S.abierto=d;const{lead:l,persona:p}=d,e=etapa(l.etapa),pos=S.ajustes.etapas.findIndex(x=>x.id===l.etapa);
  abre(`<div class="arriba"><div class="l"><div><h1>${esc(p.nombre)}</h1><small>${esc([l.titulo!==p.nombre?l.titulo:'',tel(p.telefono)].filter(Boolean).join(', '))||'Sin teléfono'}</small></div><span class="v">${l.valor?plata(l.valor):''}</span><button class="b" data-a="cierra">Cerrar</button></div><div class="pasos" role="group" aria-label="Etapa">${S.ajustes.etapas.map((x,i)=>`<button data-a="etapa" data-id="${x.id}" ${x.id===l.etapa?'aria-current="step"':e.tipo!=='perdida'&&i<pos?'class="ya"':''}>${esc(x.nombre)}</button>`).join('')}</div>${l.motivo?`<p class="s">Se perdió por: ${esc(l.motivo)}</p>`:''}</div>
  <div class="cuerpo"><form class="datos" id="fLead"><p class="error" role="alert"></p><div class="campos">
  <label class="t">Nombre<input name="nombre" value="${esc(p.nombre)}" maxlength="80" required></label><label class="t">Teléfono<input name="telefono" type="tel" value="${esc(tel(p.telefono))}"></label><label class="t">Correo<input name="correo" type="email" value="${esc(p.correo)}"></label>
  <label class="t">Le interesa<input name="titulo" value="${esc(l.titulo)}" maxlength="120" required></label><label>Valor (${S.ajustes.moneda==='USD'?'$':'L'})<input name="valor" type="number" min="0" step="any" value="${l.valor/100||''}"></label><label>Origen<select name="origen">${op([...new Set([...S.ajustes.origenes,...(l.origen?[l.origen]:[])])],l.origen,'Sin origen')}</select></label>
  <label class="t">Responsable<select name="responsable">${op(admin()?activos():activos().filter(u=>u[0]===S.yo.id),l.responsable,'Sin asignar')}</select></label><label class="t">Detalles<textarea name="detalle" rows="4" maxlength="2000">${esc(l.detalle)}</textarea></label></div>
  <div class="pie" style="justify-content:space-between;margin-top:14px">${admin()?'<button type="button" class="b m" data-a="borra">Borrar</button>':'<span></span>'}<button class="b p">Guardar cambios</button></div>
  ${d.otros.length?`<h2 style="margin:20px 0 6px">Otros leads de esta persona</h2>${d.otros.map(o=>`<button type="button" class="b t" data-a="abre" data-id="${o.id}">${esc(o.titulo)}, ${esc(etapa(o.etapa).nombre)}</button>`).join('<br>')}`:''}</form>
  <div class="lado2"><div class="opc" role="group" aria-label="Ver"><button data-a="lado" data-v="chat" aria-pressed="${S.lado==='chat'}">WhatsApp</button><button data-a="lado" data-v="act" aria-pressed="${S.lado==='act'}">Actividades</button></div><div id="lado" style="display:contents"></div></div></div>`,'lead');
  pintaLado();if(mismo&&borr&&$('#msj'))$('#msj').value=borr;$('.pasos [aria-current]')?.scrollIntoView({block:'nearest',inline:'center'});
}
const LEIDO={enviado:'Enviado',entregado:'Entregado',leido:'Leído',fallo:'No se entregó'},NOMBRE={nota:'Nota',llamada:'Llamada',tarea:'Tarea',reunion:'Reunión'};
function pintaLado(){
  const d=S.abierto,x=$('#lado');if(!d||!x)return;document.querySelectorAll('.lado2 [data-a=lado]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.lado));
  if(S.lado==='chat'){
    x.innerHTML=`<div class="hilo" id="hilo">${d.mensajes.map(m=>`<div class="msj ${m.de}">${esc(m.texto)}<small>${hora(m.creado)}${m.de==='equipo'?', '+LEIDO[m.estado]:''}</small></div>`).join('')||'<p class="vacio">Aún no hay mensajes. Cuando esta persona escriba al WhatsApp conectado, la conversación aparecerá aquí.</p>'}</div>${d.ventana?`<form class="escribe" id="fMsj"><p class="error" role="alert"></p><textarea id="msj" name="texto" rows="2" maxlength="4000" required placeholder="Escribe tu respuesta" aria-label="Respuesta"></textarea><div class="f"><small>Puedes responder libremente ${dura(d.ventana/6e4)} más</small><button class="b p">Enviar</button></div></form>`:d.mensajes.length?'<div class="escribe"><p class="s">Pasaron más de 24 horas desde su último mensaje. WhatsApp solo permite retomarlo con una plantilla aprobada, que todavía no está incluida en esta base.</p></div>':''}`;
    const h=$('#hilo');h.scrollTop=h.scrollHeight;return;
  }
  x.innerHTML=`<form class="escribe" id="fAct" style="border-top:0"><p class="error" role="alert"></p><div class="campos"><label>Tipo<select name="tipo">${op(Object.entries(NOMBRE),'nota')}</select></label><label id="cuando" hidden>¿Para cuándo?<input name="para" type="datetime-local"></label><label class="t">Texto<input name="texto" required maxlength="1000" placeholder="Ejemplo: pidió opciones más económicas"></label></div><div class="pie"><button class="b p">Agregar</button></div></form><div class="hilo" style="gap:0">${d.actividades.map(a=>NOMBRE[a.tipo]?`<div class="act">${a.para?`<input type="checkbox" data-hecha="${a.id}" ${a.hecha?'checked':''} aria-label="Hecha">`:'<span></span>'}<div><p class="${a.hecha?'h':''}">${esc(a.texto)}</p><small>${NOMBRE[a.tipo]}${a.para?' para '+hora(a.para):''}. ${esc(quien(a.autor))}, ${hora(a.creado)}</small></div></div>`:`<div class="act sis"><span></span><p>${esc(a.texto)}. ${a.autor?esc(quien(a.autor))+', ':''}${hora(a.creado)}</p></div>`).join('')}</div>`;
}
async function moverA(id,et,motivo){
  const e=etapa(et);if(e.tipo==='perdida'&&!motivo){const v=!!S.abierto;abre(`<form class="vent" id="fPerdida" data-id="${id}" data-et="${et}" data-v="${v?1:''}"><h2>¿Por qué se perdió?</h2><p class="error" role="alert"></p><label>Motivo<select name="motivo" required>${op(S.ajustes.motivos,'','Elige un motivo')}</select></label><div class="pie"><button type="button" class="b t" data-a="noPerdida" data-id="${v?id:''}">Cancelar</button><button class="b p">Guardar</button></div></form>`);return}
  const d=await api('leads/'+id,'PUT',{etapa:et,motivo});if(e.tipo==='ganada'&&etapa((S.leads.find(l=>l.id===id)||{}).etapa).tipo!=='ganada')nota('¡Venta cerrada! '+(d.lead.valor?plata(d.lead.valor):''));return d;
}
const refresca=()=>ir(S.vista,true);

/* ---------- métricas ---------- */
const barras=(L,nombre)=>{const x=Math.max(1,...L.map(g=>g.leads));return L.length?`<ul class="emb">${L.map(g=>`<li><span class="l"><span>${esc(nombre(g.clave))}</span><span>${g.ganados} de ${plural(g.leads,'lead')}${g.vendido?', '+plata(g.vendido):''}</span></span><div class="barra c" style="width:${g.leads/x*100}%"><div class="barra" style="margin:0;min-width:0;width:${g.ganados/g.leads*100}%"></div></div></li>`).join('')}</ul>`:'<p class="vacio">Sin leads en este periodo.</p>'};
function vMetricas(m){
  const a=m.ahora,b=m.antes,x=Math.max(1,...m.serie.map(s=>s.nuevos),...m.serie.map(s=>s.ganados)),K=(t,v,d)=>`<div><dt>${t}</dt><dd>${v}</dd><small>${d}</small></div>`;
  $('#v').innerHTML=`${demo()}<div class="cab"><h1>Métricas</h1><div class="opc" role="group" aria-label="Periodo">${[[7,'7 días'],[30,'30 días'],[91,'3 meses']].map(([d,t])=>`<button data-a="dias" data-v="${d}" aria-pressed="${m.dias===d}">${t}</button>`).join('')}</div></div>
  <dl class="kpi">${K('Vendido',plata(a.vendido),cambio(a.vendido,b.vendido,plata))+K('Ventas ganadas',num(a.ganados),cambio(a.ganados,b.ganados))+K('Leads nuevos',num(a.nuevos),cambio(a.nuevos,b.nuevos))+K('Tasa de cierre',pct(a.tasa),b.tasa===null?'Ganadas entre ganadas y perdidas':cambio(Math.round(a.tasa*100),Math.round(b.tasa*100),v=>v+'%'))+K('Primera respuesta',dura(m.respuesta),'Mediana, en WhatsApp')+K('Tiempo para cerrar',a.cierre===null?'Sin datos':dura(a.cierre*1440),'Mediana, del lead a la venta')}</dl>
  <section><h2 style="margin-bottom:10px">Leads nuevos y ventas</h2><div class="ley"><span>Leads nuevos</span><span>Ventas ganadas</span></div><div class="serie">${m.serie.map(s=>`<div tabindex="0"><i style="height:${s.nuevos/x*100}%"></i><i style="height:${s.ganados/x*100}%"></i><span>${m.paso>1?'Semana del ':''}${dia(s.t)}: ${plural(s.nuevos,'lead')}, ${plural(s.ganados,'venta')}</span></div>`).join('')}</div><div class="eje"><span>${dia(m.serie[0].t)}</span><span>Máximo: ${x}</span><span>${m.paso>1?'Semana del ':''}${dia(m.serie.at(-1).t)}</span></div></section>
  <div class="tres"><section><h2>De dónde llegan y cuáles compran</h2>${barras(m.origenes,k=>k)}</section><section><h2>${admin()?'Equipo':'Tus resultados'}</h2>${barras(m.equipo,quien)}</section><section><h2>Por qué se pierden</h2>${m.motivos.length?`<ul class="emb">${m.motivos.map(o=>`<li><span class="l"><span>${esc(o.nombre)}</span><span>${o.n}</span></span><div class="barra c" style="width:${o.n/m.motivos[0].n*100}%"></div></li>`).join('')}</ul>`:'<p class="vacio">Ningún lead perdido en este periodo.</p>'}</section>
  <section><h2>Ventas abiertas: ${plata(m.abierto.valor)}</h2><p class="s" style="margin:-6px 0 12px">Según la probabilidad de cada etapa, se esperan ${plata(m.abierto.esperado)}.</p>${embudo(m.etapas)}</section></div>`;
}

/* ---------- ajustes ---------- */
const filaEtapa=e=>`<div class="etapa" data-id="${e.id||''}"><input aria-label="Nombre de la etapa" value="${esc(e.nombre)}" maxlength="40"><select aria-label="Tipo">${op([['abierta','Abierta'],['ganada','Ganada'],['perdida','Perdida']],e.tipo)}</select><input type="number" min="0" max="100" aria-label="Probabilidad en porcentaje" value="${e.prob}"><div><button type="button" class="b" data-a="subeEtapa" aria-label="Subir">↑</button> <button type="button" class="b m" data-a="quitaEtapa" aria-label="Quitar">✕</button></div></div>`.replace('↑','<svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 14l7-7 7 7"/></svg>').replace('✕','<svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>');
function vAjustes([q,w]){
  S.equipo=q.equipo;const A=S.ajustes,ad=admin();
  $('#v').innerHTML=`${demo()}<div class="cab"><h1>Ajustes</h1></div><div class="aj">
  ${ad?`<section id="aWa"><div><h2>WhatsApp</h2><p class="s">${w.conectado?'Cada mensaje nuevo entra solo como lead.':'Conéctalo para que cada mensaje entre como lead.'}</p></div>${pintaWa(w)}</section>`:''}
  <section><div><h2>Equipo</h2><p class="s">Un vendedor ve sus leads y los que nadie ha tomado. Un administrador ve todo.</p></div><div>${S.equipo.map(u=>`<div class="fila"><div><b>${esc(u.nombre)}</b><br><small>${esc(u.correo)}, ${u.rol==='admin'?'administrador':'vendedor'}${u.activo?'':', sin acceso'}</small></div><div>${ad&&u.id!==S.yo.id?`<button class="b t" data-a="rol" data-id="${u.id}" data-v="${u.rol==='admin'?'vendedor':'admin'}">Hacer ${u.rol==='admin'?'vendedor':'administrador'}</button><button class="b t" data-a="claveDe" data-id="${u.id}">Nueva contraseña</button><button class="b ${u.activo?'m':'t'}" data-a="acceso" data-id="${u.id}" data-v="${u.activo?'':1}">${u.activo?'Quitar acceso':'Dar acceso'}</button>`:''}</div></div>`).join('')}${ad?'<button class="b" data-a="nuevoUsuario" style="margin-top:12px">Agregar persona</button>':''}</div></section>
  ${ad?`<section><div><h2>Etapas del embudo</h2><p class="s">El número es la probabilidad de cerrar desde esa etapa.</p></div><form id="fEtapas"><p class="error" role="alert"></p><div id="etapas">${A.etapas.map(filaEtapa).join('')}</div><div class="pie" style="justify-content:space-between"><button type="button" class="b t" data-a="masEtapa">Agregar etapa</button><button class="b p">Guardar etapas</button></div></form></section>
  <section><div><h2>Listas y moneda</h2><p class="s">Escribe una opción por línea.</p></div><form id="fListas"><p class="error" role="alert"></p><div class="campos"><label>Orígenes<textarea name="origenes" rows="8">${esc(A.origenes.join('\n'))}</textarea></label><label>Motivos de pérdida<textarea name="motivos" rows="8">${esc(A.motivos.join('\n'))}</textarea></label><label>Moneda<select name="moneda">${op([['HNL','Lempiras (L)'],['USD','Dólares ($)']],A.moneda)}</select></label><label>Días sin movimiento para avisar<input name="diasFrio" type="number" min="1" max="60" value="${A.diasFrio}"></label></div><div class="pie" style="margin-top:12px"><button class="b p">Guardar</button></div></form></section>`:''}</div>${yoHTML('ve')}`;
}
const pintaWa=w=>w.conectado?`<div class="fila"><div><b>${esc(w.numero)}</b> ${esc(w.nombre)}<br><small>${w.ultimo?'Último aviso de Meta: '+hora(w.ultimo):'Conectado. Todavía no llega ningún mensaje.'}</small></div><div><button class="b m" data-a="desconecta">Desconectar</button></div></div>`
  :`<form id="fWa">${w.servidor?'':'<p class="error" style="margin-bottom:12px">Antes NEXCRA debe guardar en el servidor las claves de su aplicación de Meta.</p>'}<ol class="lista-pasos"><li><span>En la aplicación de Meta, configura el webhook de WhatsApp con esta dirección: <code>${esc(w.aviso)}</code> <button type="button" class="b t" data-a="copia" data-v="${esc(w.aviso)}">Copiar</button></span></li><li><span>Activa los avisos <code>messages</code> y <code>smb_message_echoes</code>.</span></li><li><span>Copia aquí los datos del número. La clave se guarda cifrada y no se vuelve a mostrar.</span></li></ol><p class="error" role="alert"></p><div class="campos"><label>Identificador del número<input name="numero" inputmode="numeric" autocomplete="off" required></label><label>Identificador de la cuenta de WhatsApp<input name="cuenta" inputmode="numeric" autocomplete="off" required></label><label class="t">Clave de acceso permanente<input name="token" type="password" autocomplete="off" required></label></div><div class="pie" style="margin-top:12px"><button class="b p" ${w.servidor?'':'disabled'}>Conectar WhatsApp</button></div></form>`;
const vPersona=(titulo,id,extra='')=>abre(`<form class="vent" id="${id}"><h2>${titulo}</h2><p class="error" role="alert"></p>${extra}<label>Nombre<input name="nombre" required maxlength="80" autocomplete="off"></label><label>Correo<input name="correo" type="email" required autocomplete="off"></label><label>Contraseña temporal<input name="clave" required minlength="10" autocomplete="off"></label><p class="s">La persona la cambia la primera vez que entra. Si ya tiene cuenta, sigue usando la suya.</p>${id==='fUsuario'?`<label>Puede ver<select name="rol">${op([['vendedor','Sus leads y los libres (vendedor)'],['admin','Todo (administrador)']],'vendedor')}</select></label>`:''}<div class="pie"><button type="button" class="b t" data-a="cierra">Cancelar</button><button class="b p">Guardar</button></div></form>`);

/* ---------- empresas ---------- */
function vEmpresas(d){S.plantillas=d.plantillas||S.plantillas;$('#v').innerHTML=`${demo()}<div class="cab"><h1>Empresas</h1><button class="b p" data-a="nuevaEmpresa">Nueva empresa</button></div><p class="s" style="max-width:62ch;margin:-10px 0 18px">Cada empresa que alquila Nex CLOSER tiene su propia base de datos. Desde aquí no se ven sus leads ni sus chats.</p>${d.empresas.map(e=>`<div class="fila"><div><b>${esc(e.nombre)}</b><br><small>${e.activa?'Activa':'Suspendida'} desde ${dia(e.creado)}, ${plural(e.usuarios,'persona')}. ${e.whatsapp?'WhatsApp '+esc(e.whatsapp):'WhatsApp sin conectar'}</small></div><div>${e.id!==S.empresa.id?`<button class="b ${e.activa?'m':'t'}" data-a="suspende" data-id="${e.id}" data-v="${e.activa?'':1}">${e.activa?'Suspender':'Activar'}</button>`:''}</div></div>`).join('')}`.replace(/(Suspendida) desde/g,'$1. Creada el').replace(/(Activa) desde/g,'$1 desde el')}

/* ---------- acciones ---------- */
const seguro=(b,t)=>{if(b.dataset.seguro)return true;const o=b.textContent;b.dataset.seguro=1;b.textContent=t;setTimeout(()=>{delete b.dataset.seguro;b.textContent=o},4000);return false};
const ACC={
  ir:b=>ir(b.dataset.v),salir:async()=>{await api('salir','POST',{});S.vista='inicio';vEntrar()},tema(){guardaTema(tema()==='claro'?'oscuro':'claro');marco();return ir(S.vista,true)},
  miClave:()=>abre('<form class="vent" id="fClave"><h2>Cambiar contraseña</h2><p class="error" role="alert"></p><label>Contraseña actual<input name="actual" type="password" autocomplete="current-password" required></label><label>Contraseña nueva<input name="clave" type="password" autocomplete="new-password" minlength="10" required></label><div class="pie"><button type="button" class="b t" data-a="cierra">Cancelar</button><button class="b p">Guardar</button></div></form>'),
  nuevo:vNuevo,cierra:()=>cierra(),abre:b=>vLead(b.dataset.id),verEtapa:()=>{S.modo='tablero';return ir('leads')},
  modo(b){S.modo=b.dataset.v;vLeads()},dias(b){S.dias=+b.dataset.v;return ir('metricas',true)},lado(b){S.lado=b.dataset.v;pintaLado()},
  async etapa(b){if(+b.dataset.id===S.abierto.lead.etapa)return;const d=await moverA(S.abierto.lead.id,+b.dataset.id);if(d){pintaLead(d);refresca()}},
  noPerdida:b=>b.dataset.id?vLead(b.dataset.id):cierra(),
  async borra(b){if(!seguro(b,'¿Borrar para siempre?'))return;await api('leads/'+S.abierto.lead.id,'DELETE');cierra();nota('Lead borrado.');refresca()},
  async hechaInicio(b){await api('actividades/'+b.dataset.id,'PUT',{hecha:true});nota('Tarea hecha.');refresca()},
  masEtapa(){$('#etapas').insertAdjacentHTML('beforeend',filaEtapa({nombre:'',tipo:'abierta',prob:50}));$('#etapas .etapa:last-child input').focus()},quitaEtapa:b=>b.closest('.etapa').remove(),subeEtapa(b){const f=b.closest('.etapa');f.previousElementSibling?.before(f);b.focus()},
  nuevoUsuario:()=>vPersona('Agregar persona','fUsuario'),nuevaEmpresa:()=>vPersona('Nueva empresa','fEmpresa',`<label>Nombre de la empresa<input name="empresa" required maxlength="80"></label><label>Tipo de negocio<select name="plantilla">${op(S.plantillas.map(p=>[p.id,p.nombre]),'general')}</select></label><h3>Su primer administrador</h3>`),
  rol:b=>miembro(b.dataset.id,{rol:b.dataset.v}),acceso:b=>b.dataset.v||seguro(b,'¿Quitar acceso?')?miembro(b.dataset.id,{activo:!!b.dataset.v}):null,
  claveDe:b=>abre(`<form class="vent" id="fClaveDe" data-id="${b.dataset.id}"><h2>Nueva contraseña temporal</h2><p class="error" role="alert"></p><label>Contraseña<input name="clave" minlength="10" required autocomplete="off"></label><div class="pie"><button type="button" class="b t" data-a="cierra">Cancelar</button><button class="b p">Guardar</button></div></form>`),
  async suspende(b){if(!b.dataset.v&&!seguro(b,'¿Suspender?'))return;vEmpresas(await api('empresas/'+b.dataset.id,'PUT',{activa:!!b.dataset.v}))},
  async desconecta(b){if(!seguro(b,'¿Desconectar?'))return;await api('whatsapp','DELETE');refresca()},
  async copia(b){try{await navigator.clipboard.writeText(b.dataset.v);nota('Copiado.')}catch{nota('No se pudo copiar. Selecciona el texto a mano.')}}
};
const miembro=async(id,d)=>{await api('equipo/'+id,'PUT',d);nota('Guardado.');refresca()};
const FORMAS={
  async fEntrar(d){await api('entrar','POST',d);await arranca()},async fClave(d){await api('clave','POST',d);cierra();await arranca();nota('Contraseña guardada.')},
  async fNuevo(d){const{nombre,telefono,correo,...x}=d;await api('leads','POST',{...x,persona:{nombre,telefono,correo}});cierra();nota('Lead guardado.');refresca()},
  async fLead(d){const{nombre,telefono,correo,...x}=d;pintaLead(await api('leads/'+S.abierto.lead.id,'PUT',{...x,responsable:x.responsable?+x.responsable:null,persona:{nombre,telefono,correo}}));nota('Cambios guardados.');refresca()},
  async fPerdida(d,f){const r=await moverA(+f.dataset.id,+f.dataset.et,d.motivo);if(f.dataset.v)pintaLead(r);else cierra();refresca()},
  async fMsj(d){const r=await api(`leads/${S.abierto.lead.id}/mensajes`,'POST',d);$('#msj').value='';S.abierto=r;pintaLado();$('#msj')?.focus();refresca()},
  async fAct(d){if(d.tipo!=='nota'&&d.para)d.para=new Date(d.para).getTime();else delete d.para;if(d.tipo==='tarea'&&!d.para)throw{error:'fecha'};S.abierto=await api(`leads/${S.abierto.lead.id}/actividades`,'POST',d);pintaLado();refresca()},
  async fUsuario(d){const r=await api('equipo','POST',d);cierra();nota(r.ya?'Agregada. Entra con la contraseña que ya tenía.':'Agregada. Entrégale su contraseña temporal.');refresca()},
  async fEmpresa(d){const r=await api('empresas','POST',{nombre:d.empresa,plantilla:d.plantilla,admin:{nombre:d.nombre,correo:d.correo,clave:d.clave}});cierra();const s=await api('sesion');S.empresas=s.empresas;marco();nota(r.ya?'Empresa creada. El administrador entra con la contraseña que ya tenía.':'Empresa creada.');await ir('empresas',true)},
  async fClaveDe(d,f){await api('equipo/'+f.dataset.id,'PUT',d);cierra();nota('Entrégale la contraseña temporal.')},
  async fWa(d){await api('whatsapp','PUT',d);nota('WhatsApp conectado.');refresca()},
  async fEtapas(){S.ajustes=await api('ajustes','PUT',{etapas:[...document.querySelectorAll('.etapa')].map(f=>{const[a,b]=f.querySelectorAll('input');return{id:+f.dataset.id||0,nombre:a.value,prob:+b.value,tipo:$('select',f).value}})});nota('Etapas guardadas.');refresca()},
  async fListas(d){const l=t=>t.split('\n').map(x=>x.trim()).filter(Boolean);S.ajustes=await api('ajustes','PUT',{...d,origenes:l(d.origenes),motivos:l(d.motivos),diasFrio:+d.diasFrio});nota('Guardado.');refresca()}
};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b){if(e.target===V&&!$('form.vent',V))cierra();return}try{await ACC[b.dataset.a](b)}catch(x){falla(x)}});
document.addEventListener('submit',async e=>{const f=e.target;if(!FORMAS[f.id])return;e.preventDefault();const b=$('button:not([type=button])',f),er=$('.error[role]',f);er.textContent='';b.disabled=true;try{await FORMAS[f.id](Object.fromEntries(new FormData(f)),f)}catch(x){const t=mensaje(x);if(x&&x.error==='sesion')falla(x);else if(er.isConnected){er.textContent=t;const c=x.campo&&f.elements[x.campo];c&&c.focus&&c.focus()}else nota(t)}finally{b.disabled=false}});
document.addEventListener('input',e=>{if(e.target.id==='q'){S.f.q=e.target.value;pintaLeads()}});
document.addEventListener('change',async e=>{const t=e.target;try{
  if(t.id==='fo'){S.f.origen=t.value;pintaLeads()}else if(t.id==='fr'){S.f.resp=t.value;pintaLeads()}
  else if(t.id==='empresa'){await api('empresa','PUT',{id:t.value});history.replaceState(null,'','#inicio');await arranca()}
  else if(t.name==='tipo'&&t.form.id==='fAct')$('#cuando').hidden=t.value==='nota';
  else if(t.dataset.hecha){await api('actividades/'+t.dataset.hecha,'PUT',{hecha:t.checked});S.abierto=await api('leads/'+S.abierto.lead.id);pintaLado();refresca()}
}catch(x){falla(x)}});
V.addEventListener('close',()=>{S.abierto=null;document.body.append($('#nota'))});
document.addEventListener('dragstart',e=>{const t=e.target.closest?.('.tar');if(t)e.dataTransfer.setData('text/plain',t.dataset.id)});
document.addEventListener('dragover',e=>{const c=e.target.closest?.('.col');document.querySelectorAll('.sobre').forEach(x=>x!==c&&x.classList.remove('sobre'));if(c){e.preventDefault();c.classList.add('sobre')}});
document.addEventListener('dragend',()=>document.querySelectorAll('.sobre').forEach(x=>x.classList.remove('sobre')));
document.addEventListener('drop',async e=>{const c=e.target.closest?.('.col'),id=+e.dataTransfer.getData('text/plain'),l=S.leads.find(x=>x.id===id);if(!c||!l)return;e.preventDefault();c.classList.remove('sobre');if(l.etapa===+c.dataset.col)return;try{if(await moverA(id,+c.dataset.col))refresca()}catch(x){falla(x)}});
addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(S.ajustes&&S.yo&&v!==S.vista&&VISTAS.some(x=>x[0]===v)&&(v!=='empresas'||S.yo.plataforma))ir(v)});
/* mensajes nuevos: pregunta cada 15 segundos si algo cambió, solo con la pestaña a la vista */
setInterval(async()=>{
  if(document.hidden||!S.yo||S.yo.temporal||!S.ajustes)return;
  try{const{v}=await api('pulso'),antes=S.pulso;S.pulso=v;if(!antes||antes===v)return;
    if(S.abierto){const id=S.abierto.lead.id,n=S.abierto.mensajes.length,d=await api('leads/'+id);if(S.abierto&&S.abierto.lead.id===id&&d.mensajes.length!==n){S.abierto=d;if(S.lado==='chat'){const t=$('#msj')?.value||'';pintaLado();if($('#msj'))$('#msj').value=t}}}
    if(['inicio','leads'].includes(S.vista)&&document.activeElement?.id!=='q')refresca();
  }catch(e){if(e&&e.error==='sesion')falla(e)}
},15000);
arranca();
