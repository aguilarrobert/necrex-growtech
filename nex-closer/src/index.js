/* SERVIDOR DE NEX CLOSER. Revisa quién pide, y lo manda a la central o a la base de su empresa. */
import {Central} from './central.js';
import {Empresa} from './empresa.js';
import {Falla,MONTOS,texto} from './nucleo/datos.js';
import {PLANTILLAS} from './nucleo/plantillas.js';
import {cifrar,descifrar,firmaValida,mismoTexto} from './seguridad.js';
import {conversa} from './ia.js';
import {SABER_FLY} from './saber-fly.js';
import {conectar,enviar,leerAviso,revisar,subir} from './whatsapp.js';
export {Central,Empresa};
const SEG={'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow','Strict-Transport-Security':'max-age=31536000','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const GALLETA='__Host-nex_closer';
const json=(d,estado=200,h={})=>new Response(JSON.stringify(d),{status:estado,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...SEG,...h}});
const poner=(t,seg)=>({'Set-Cookie':`${GALLETA}=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seg}`});
const token=r=>(new RegExp(`(?:^|;\\s*)${GALLETA}=([\\w-]{20,80})`).exec(r.headers.get('Cookie')||'')||[])[1]||'';
const abrir=r=>{if(r.falla)throw new Falla(r.falla.codigo,r.falla.estado,r.falla.campo);return r.bien};
const bien=r=>{if(r.error)throw new Falla(r.error,r.error==='permiso'?403:409);return r};
async function leer(req){
  if(!/^application\/json/.test(req.headers.get('Content-Type')||''))throw new Falla('formato');const t=await req.text();if(t.length>60000)throw new Falla('grande',413);
  try{const j=JSON.parse(t);if(j&&typeof j==='object'&&!Array.isArray(j))return j}catch{}throw new Falla('formato');
}
const correoBueno=x=>{const c=texto(x,120).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c))throw new Falla('correo',400,'correo');return c};
const nombreBueno=(x,campo='nombre')=>{const n=texto(x,80);if(n.length<2)throw new Falla('nombre',400,campo);return n};
const claveBuena=x=>{const c=String(x??'');if(c.length<10||c.length>200)throw new Falla('claveDebil',400,'clave');return c};
const faltanClaves=env=>['CLAVE_CIFRADO','WHATSAPP_APP_SECRET','WHATSAPP_VERIFY_TOKEN'].filter(k=>!env[k]);
/* de qué número salen los mensajes. El de prueba lo presta Meta, y no es el de la empresa */
const sale=w=>w?{numero:w.visible,prueba:w.nombre==='Test Number'}:null;
const rolBueno=x=>{if(!['admin','vendedor'].includes(x))throw new Falla('opcion',400,'rol');return x};
const montosBuenos=x=>{if(!MONTOS.includes(x))throw new Falla('opcion',400,'montos');return x};

export default{
  async fetch(req,env,ctx){
    const u=new URL(req.url),C=env.CENTRAL.get(env.CENTRAL.idFromName('central'));
    try{
      if(u.pathname==='/webhooks/whatsapp')return await avisos(req,u,env,C,ctx);
      if(!u.pathname.startsWith('/api/')){const r=await env.ASSETS.fetch(req),h=new Headers(r.headers);for(const k in SEG)h.set(k,SEG[k]);return new Response(r.body,{status:r.status,headers:h})}
      return await api(req,u,env,C);
    }catch(e){
      if(e instanceof Falla)return json({error:e.codigo,campo:e.campo},e.estado);
      console.error(u.pathname,e&&e.stack);return json({error:'interno'},500);
    }
  }
};

async function api(req,u,env,C){
  const ruta=u.pathname.slice(5).replace(/\/+$/,''),m=req.method,[a,b,c]=ruta.split('/');
  /* solo se aceptan cambios que vengan de nuestra propia página */
  if(m!=='GET'&&req.headers.get('Origin')!==u.origin)return json({error:'origen'},403);
  if(ruta==='entrar'&&m==='POST'){
    const d=await leer(req),clave=String(d.clave??''),mail=texto(d.correo,120).toLowerCase();if(!mail||!clave||clave.length>200)return json({error:'incorrecto'},401);
    const r=await C.entrar(mail,clave,req.headers.get('CF-Connecting-IP')||'local');if(r.token)return json({ok:true},200,poner(r.token,43200));
    return json(r,{bloqueado:429,sinActivar:503,sinEmpresa:403}[r.error]||401);
  }
  const tk=token(req),yo=await C.sesion(tk);
  if(ruta==='sesion'&&m==='GET')return json(yo?{yo:{id:yo.id,nombre:yo.nombre,correo:yo.correo,rol:yo.rol,montos:yo.montos,plataforma:yo.plataforma,temporal:yo.temporal},empresa:yo.empresa,empresas:yo.empresas,equipo:yo.temporal?[]:await C.equipo(yo.empresa.id),whatsapp:yo.temporal?null:sale(await C.numeroDe(yo.empresa.id))}:{yo:null});
  if(!yo)return json({error:'sesion'},401);
  if(ruta==='salir'&&m==='POST'){await C.salir(tk);return json({ok:true},200,poner('',0))}
  if(ruta==='clave'&&m==='POST'){const d=await leer(req),r=bien(await C.cambiarClave(yo.id,yo.empresa.id,String(d.actual??'').slice(0,200),claveBuena(d.clave)));return json({ok:true},200,poner(r.token,43200))}
  if(yo.temporal)return json({error:'cambiaClave'},403);                 // antes de ver datos, cambia la contraseña que le dieron
  const admin=()=>{if(yo.rol!=='admin')throw new Falla('permiso',403)},necrex=()=>{if(!yo.plataforma)throw new Falla('permiso',403)};

  if(ruta==='empresa'&&m==='PUT'){if(!(await C.cambiarEmpresa(tk,yo.id,String((await leer(req)).id))))throw new Falla('permiso',403);return json({ok:true})}
  if(a==='empresas'){
    necrex();
    if(!b&&m==='POST'){const d=await leer(req),p=d.admin||{};if(!PLANTILLAS[d.plantilla])throw new Falla('opcion',400,'plantilla');const r=bien(await C.crearEmpresa(nombreBueno(d.nombre,'empresa'),d.plantilla,{correo:correoBueno(p.correo),nombre:nombreBueno(p.nombre),clave:claveBuena(p.clave)}));return json({ya:r.ya,empresas:await C.empresas()})}
    if(b&&m==='PUT'){if(b===yo.empresa.id)throw new Falla('permiso',403);await C.activarEmpresa(b,!!(await leer(req)).activa)}else if(b||m!=='GET')throw new Falla('noExiste',404);
    return json({empresas:await C.empresas(),plantillas:Object.entries(PLANTILLAS).map(([id,p])=>({id,nombre:p.nombre}))});
  }
  if(a==='equipo'){
    let r={};if(!b&&m==='POST'){admin();const d=await leer(req);r=bien(await C.sumar(yo.empresa.id,{correo:correoBueno(d.correo),nombre:nombreBueno(d.nombre),clave:claveBuena(d.clave),rol:rolBueno(d.rol),montos:montosBuenos(d.montos??'propios')}))}
    else if(b&&m==='PUT'){admin();const d=await leer(req),s={};if('activo'in d)s.activo=!!d.activo;if('rol'in d)s.rol=rolBueno(d.rol);if('montos'in d)s.montos=montosBuenos(d.montos);if('clave'in d)s.clave=claveBuena(d.clave);bien(await C.cambiarMiembro(yo.empresa.id,yo.id,+b,s))}
    else if(b||m!=='GET')throw new Falla('noExiste',404);
    return json({ya:!!r.ya,equipo:await C.equipo(yo.empresa.id)});
  }
  if(ruta==='whatsapp/revisar'&&m==='POST'){
    admin();const w=await C.numeroDe(yo.empresa.id),faltan=faltanClaves(env);if(!w)throw new Falla('sinWhatsapp',409);if(faltan.length)return json({error:'faltaServidor',faltan},503);
    const antes=await C.avisosDe(yo.empresa.id,false),pasos=await revisar(env,{numero:w.numero,cuenta:w.cuenta,sinMensajes:!antes.some(x=>x.clase==='mensaje'),token:await descifrar(w.clave,env.CLAVE_CIFRADO)},u.origin+'/webhooks/whatsapp');
    return json({pasos,numero:w.visible,ultimo:w.ultimo,avisos:await C.avisosDe(yo.empresa.id,yo.plataforma)});
  }
  if(ruta==='whatsapp'){
    admin();
    if(m==='PUT'){
      const d=await leer(req),junto=(x,n)=>String(x??'').replace(/\s+/g,'').slice(0,n),numero=junto(d.numero,40),cuenta=junto(d.cuenta,40),clave=junto(d.token,4000),faltan=faltanClaves(env);   // al copiar de Meta suelen colarse espacios
      if(faltan.length)return json({error:'faltaServidor',faltan},503);
      if(!/^\d{8,30}$/.test(numero))throw new Falla('numero',400,'numero');if(!/^\d{8,30}$/.test(cuenta))throw new Falla('numero',400,'cuenta');if(numero===cuenta)throw new Falla('repetidos',400,'cuenta');if(!/^[\x21-\x7e]{20,}$/.test(clave))throw new Falla('claveIncompleta',400,'token');
      const w=await conectar(env,{numero,cuenta,token:clave});if(!(await C.ponerNumero(yo.empresa.id,{numero,cuenta,clave:await cifrar(clave,env.CLAVE_CIFRADO),...w})))throw new Falla('numeroOcupado',409,'numero');
    }else if(m==='DELETE')await C.quitarNumero(yo.empresa.id);else if(m!=='GET')throw new Falla('noExiste',404);
    const w=await C.numeroDe(yo.empresa.id);
    return json({conectado:!!w,numero:w?w.visible:'',nombre:w?w.nombre:'',ultimo:w?w.ultimo:null,aviso:u.origin+'/webhooks/whatsapp',faltan:faltanClaves(env)});
  }

  const B=env.EMPRESA.get(env.EMPRESA.idFromName(yo.empresa.id)),quien={id:yo.id,rol:yo.rol,montos:yo.montos,equipo:yo.equipo};
  if(yo.empresa.nombre===env.EMPRESA_INICIAL&&(a==='ajustes'||a==='asistente'))await B.siembra(SABER_FLY);
  if(ruta==='asistente/practica'&&m==='POST'){
    admin();const d=await leer(req);if(!env.ANTHROPIC_API_KEY)throw new Falla('iaFalta',409);
    const p={historia:(Array.isArray(d.historia)?d.historia:[]).slice(-30).map(x=>({de:x&&x.de==='cliente'?'cliente':'equipo',texto:texto(x&&x.texto,1000)})),datos:d.datos&&typeof d.datos==='object'&&!Array.isArray(d.datos)?Object.fromEntries(Object.entries(d.datos).slice(0,20).map(([k,v])=>[k,texto(v,200)])):{}};
    if(!p.historia.length||p.historia.at(-1).de!=='cliente')throw new Falla('texto',400,'texto');
    const x=await conversa(env,abrir(await B.ensayo(p,yo.empresa.nombre))),z=await B.ensayado(p,x.r,x.micros);if(!x.r)throw new Falla(x.error,502);return json(z);
  }
  if(a==='leads'&&b&&c==='mensajes'&&m==='POST'){
    const d=await leer(req),w=await C.numeroDe(yo.empresa.id);if(!w)throw new Falla('sinWhatsapp',409);const e=abrir(await B.porEnviar(quien,b,d));
    return json(await B.enviado(quien,e,await enviar(env,{numero:w.numero,token:await descifrar(w.clave,env.CLAVE_CIFRADO)},e)));
  }
  /* alguien del equipo le pasa el chat al asistente. Si Meta no deja contestar, el lead muestra por qué */
  if(a==='leads'&&b&&c==='activar'&&m==='POST'){
    const w=await C.numeroDe(yo.empresa.id);if(!w)throw new Falla('sinWhatsapp',409);
    const wa=env.ANTHROPIC_API_KEY&&abrir(await B.toma(quien,b));if(wa){await contestaIA(env,C,B,yo.empresa.id,+b,wa,0);return json(abrir(await B.pedir(quien,'GET',`leads/${b}`,null)))}
    const s=abrir(await B.activar(quien,b));
    try{await B.autoEnviado(s.lead,s.texto,await enviar(env,{numero:w.numero,token:await descifrar(w.clave,env.CLAVE_CIFRADO)},s))}catch(e){if(!(e instanceof Falla))throw e;await B.autoFallo(s.lead,e.codigo)}
    return json(abrir(await B.pedir(quien,'GET',`leads/${b}`,null)));
  }
  /* la cotización formal: un PDF que se manda al cliente */
  if(a==='leads'&&b&&c==='documento'&&m==='POST'){
    if(!/^multipart\/form-data/.test(req.headers.get('Content-Type')||''))throw new Falla('formato');if(!(+req.headers.get('Content-Length')<=11e6))throw new Falla('pdfGrande',413,'pdf');
    const f=await req.formData(),x=f.get('pdf'),t=texto(f.get('texto'),1000),w=await C.numeroDe(yo.empresa.id);if(!w)throw new Falla('sinWhatsapp',409);if(!x||typeof x==='string'||x.size>1e7||x.size<5)throw new Falla('pdf',400,'pdf');
    const bytes=await x.arrayBuffer();if(new TextDecoder('latin1').decode(bytes.slice(0,5))!=='%PDF-')throw new Falla('pdf',400,'pdf');
    const nombre=(texto(x.name,100).replace(/[\\/:*?"<>|]/g,' ').replace(/\.pdf$/i,'').trim()||'Cotización')+'.pdf',e=abrir(await B.porEnviar(quien,b,{texto:t||nombre})),n={numero:w.numero,token:await descifrar(w.clave,env.CLAVE_CIFRADO)};
    const wa=await enviar(env,n,{...e,texto:t,documento:{id:await subir(env,n,bytes,nombre),nombre}});
    await B.enviado(quien,{...e,texto:`[Documento] ${nombre}${t?'\n'+t:''}`},wa);const d={pdf:true};if(f.get('valor'))d.valor=f.get('valor');return json(abrir(await B.pedir(quien,'POST',`leads/${b}/cotizada`,d)));
  }
  const r=abrir(await B.pedir(quien,m,ruta,['POST','PUT'].includes(m)?await leer(req):null));return json(a==='asistente'?{...r,clave:!!env.ANTHROPIC_API_KEY}:r);
}

/* ---------- conversación con IA ---------- */
const nombreDe=async(C,id)=>((await C.empresas()).find(e=>e.id===id)||{}).nombre||'la empresa';
/* espera un momento por si el cliente manda varios mensajes seguidos: solo contesta el último, con todos a la vista */
async function contestaIA(env,C,B,id,lead,wa,espera){
  try{
    if(espera)await new Promise(r=>setTimeout(r,espera));const t=await B.turno(lead,wa,await nombreDe(C,id));if(!t)return;
    const x=await conversa(env,t);if(x.error)await C.apunta(id,[{clase:'ia',detalle:x.error}]);
    const s=await B.responde(lead,wa,x.r,x.micros),w=s&&await C.numeroDe(id);if(!w)return;
    try{await B.autoEnviado(lead,s.texto,await enviar(env,{numero:w.numero,token:await descifrar(w.clave,env.CLAVE_CIFRADO)},s))}catch(e){console.error('asistente',e&&(e.codigo||e.stack));await B.autoFallo(lead,String(e&&e.codigo||'interno'));await C.apunta(id,[{clase:'auto',detalle:String(e&&e.codigo||'')}])}
  }catch(e){console.error('contestaIA',e&&e.stack)}
}

/* ---------- avisos de Meta ---------- */
let firmaMala=0;
async function avisos(req,u,env,C,ctx){
  if(req.method==='GET'){
    const p=u.searchParams,bueno=env.WHATSAPP_VERIFY_TOKEN&&p.get('hub.mode')==='subscribe'&&await mismoTexto(p.get('hub.verify_token')||'',env.WHATSAPP_VERIFY_TOKEN);
    return bueno?new Response(p.get('hub.challenge')||'',{headers:{'Content-Type':'text/plain','X-Content-Type-Options':'nosniff'}}):new Response('No',{status:403});
  }
  if(req.method!=='POST')return new Response('No',{status:405});
  if(!env.WHATSAPP_APP_SECRET)return new Response('Falta configurar',{status:503});
  if(+(req.headers.get('Content-Length')||0)>4e6)return new Response('No',{status:413});
  const cuerpo=await req.arrayBuffer();if(!(await firmaValida(cuerpo,req.headers.get('X-Hub-Signature-256'),env.WHATSAPP_APP_SECRET))){
    /* como mucho una vez por minuto, para que nadie llene la base mandando avisos falsos */
    if(Date.now()-firmaMala>6e4){firmaMala=Date.now();await C.apunta('',[{clase:'firma'}])}return new Response('No',{status:401});
  }
  let j;try{j=JSON.parse(new TextDecoder().decode(cuerpo))}catch{return new Response('No',{status:400})}
  /* si algo falla se responde 500 y Meta lo vuelve a mandar; los repetidos no se guardan dos veces */
  for(const x of leerAviso(j)){
    const id=await C.empresaDe(x.numero);if(!id){await C.apunta('',[{clase:'numero',detalle:x.numero.slice(-4)}]);continue}
    const B=env.EMPRESA.get(env.EMPRESA.idFromName(id));let contesta=[];
    try{contesta=await B.aviso(x,!!env.ANTHROPIC_API_KEY)}catch(e){console.error('aviso',e&&e.stack);await C.apunta(id,[{clase:'guardar',detalle:String(e&&e.message||'').slice(0,80)}]);throw e}
    const n=de=>x.mensajes.filter(m=>m.de===de).length,N=[...x.notas];if(n('cliente'))N.push({clase:'mensaje',n:n('cliente')});if(n('equipo'))N.push({clase:'eco',n:n('equipo')});if(x.estados.length)N.push({clase:'estado',n:x.estados.length,detalle:x.estados.at(-1).estado});
    /* lo que contesta el asistente. Si no sale, el chat queda pendiente para una persona; no se le pide a Meta que repita el aviso */
    /* la IA tarda unos segundos: a Meta se le responde ya y la contestación sale después */
    for(const s of contesta.filter(s=>s.ia))ctx.waitUntil(contestaIA(env,C,B,id,s.lead,s.wa,+(env.IA_ESPERA??5000)));
    contesta=contesta.filter(s=>!s.ia);
    if(contesta.length){const w=await C.numeroDe(id),n={numero:w.numero,token:await descifrar(w.clave,env.CLAVE_CIFRADO)};for(const s of contesta)try{await B.autoEnviado(s.lead,s.texto,await enviar(env,n,s))}catch(e){console.error('asistente',e&&(e.codigo||e.stack));await B.autoFallo(s.lead,String(e&&e.codigo||'interno'));N.push({clase:'auto',detalle:String(e&&e.codigo||'')})}}
    if(N.length)await C.apunta(id,N);
  }
  return new Response('ok');
}
