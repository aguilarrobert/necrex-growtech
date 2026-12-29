/* WHATSAPP CLOUD API: leer los avisos de Meta y enviar mensajes.
   https://developers.facebook.com/documentation/business-messaging/whatsapp */
import {Falla} from './nucleo/datos.js';
const NOMBRES={image:'Foto',video:'Video',audio:'Audio',document:'Documento',sticker:'Sticker',location:'Ubicación',contacts:'Contacto',reaction:'Reacción',order:'Pedido'};
const ESTADO={sent:'enviado',delivered:'entregado',read:'leido',failed:'fallo'};
/* 131030: el número de prueba solo le escribe a los celulares registrados en Meta. 131042: falta la forma de pago */
const MOTIVO={190:'metaClave',131030:'metaDestino',131042:'metaPago',131047:'fueraDeVentana'};
const digitos=x=>String(x||'').replace(/\D/g,'');
function contenido(m){
  const x=m[m.type]||{};
  if(m.type==='text')return x.body||'';
  if(m.type==='button')return x.text||'';
  if(m.type==='interactive')return(x.button_reply||x.list_reply||{}).title||'Respuesta';
  if(m.type==='reaction')return x.emoji?'Reaccionó con '+x.emoji:'Quitó su reacción';
  return`[${NOMBRES[m.type]||'Mensaje que no se puede mostrar'}]${x.caption?' '+x.caption:x.filename?' '+x.filename:''}`;
}
/* un aviso puede traer varios mensajes de varios números. Devuelve [{numero,mensajes,estados,notas}].
   notas: [{clase,detalle}] de lo que no se guarda, para que nada se pierda sin que se note. Nunca llevan texto del chat */
export function leerAviso(aviso){
  const R=[];if(!aviso||aviso.object!=='whatsapp_business_account')return R;
  for(const e of aviso.entry||[])for(const{field,value:v}of e.changes||[]){
    const numero=v&&v.metadata&&String(v.metadata.phone_number_id||'');if(!numero||!['messages','smb_message_echoes'].includes(field))continue;
    const mensajes=[],notas=[],base=m=>({wa:m.id,tipo:m.type||'unknown',texto:contenido(m).slice(0,4096),creado:+m.timestamp*1000||0});
    for(const m of v.messages||[]){
      if(!m.id||m.type==='system'||m.group_id||!(m.from||m.from_user_id)){notas.push({clase:'descartado',detalle:m.group_id?'grupo':!(m.from||m.from_user_id)?'sin remitente':String(m.type||'sin tipo').slice(0,30)});continue}
      /* si el cliente usa nombre de usuario, WhatsApp puede no mandar el teléfono: queda su identificador */
      const waId=m.from_user_id||'',tel=digitos(m.from),c=(v.contacts||[]).find(c=>(tel&&digitos(c.wa_id)===tel)||(waId&&c.user_id===waId))||{},r=m.referral;
      mensajes.push({...base(m),de:'cliente',telefono:tel,waId,nombre:String((c.profile||{}).name||'').slice(0,80),anuncio:r?String(r.headline||r.source_id||'sin título').slice(0,200):''});
    }
    /* lo que el equipo contestó desde el celular, cuando el número también sigue en WhatsApp Business */
    for(const m of v.message_echoes||[])if(m.id&&!['revoke','edit'].includes(m.type))mensajes.push({...base(m),de:'equipo',telefono:digitos(m.to),waId:m.to_user_id||'',nombre:'',anuncio:''});
    const estados=(v.statuses||[]).filter(s=>s.id&&ESTADO[s.status]).map(s=>({wa:s.id,estado:ESTADO[s.status],motivo:MOTIVO[((s.errors||[])[0]||{}).code]||'metaRechazo'}));
    for(const s of v.statuses||[])if(s.status==='failed')notas.push({clase:'fallo',detalle:String(((s.errors||[])[0]||{}).code||'')});
    for(const x of v.errors||[])notas.push({clase:'meta',detalle:String(x.code||'')});
    if(mensajes.length||estados.length||notas.length)R.push({numero,mensajes,estados,notas});
  }
  return R;
}
/* sube un archivo a WhatsApp y devuelve su identificador. Nex CLOSER no guarda copia */
export async function subir(env,{numero,token},archivo,nombre){
  const f=new FormData();f.append('messaging_product','whatsapp');f.append('type','application/pdf');f.append('file',new File([archivo],nombre,{type:'application/pdf'}));
  const j=await graph(env,`${numero}/media`,token,f);if(!j.id)throw new Falla('metaRechazo',502);return j.id;
}
async function graph(env,ruta,token,cuerpo,campo=''){
  const forma=cuerpo instanceof FormData;
  let r,j={};try{r=await fetch(`${env.GRAPH_URL}/${ruta}`,{method:cuerpo?'POST':'GET',signal:AbortSignal.timeout(forma?60000:15000),headers:{Authorization:'Bearer '+token,...(cuerpo&&!forma?{'Content-Type':'application/json'}:{})},body:forma?cuerpo:cuerpo?JSON.stringify(cuerpo):undefined});j=await r.json()}catch{throw new Falla('metaNoResponde',502)}
  if(!r.ok){const e=j.error||{};console.error('graph',ruta.split('?')[0],r.status,e.code,e.error_subcode,e.message);
    /* 190: clave vencida o incompleta. 3, 10 y 200 a 299: a la clave le falta un permiso. 100: ese identificador no existe o la clave no lo alcanza */
    if(e.code===190)throw new Falla('metaClave',502,campo&&'token');if(e.code!==190&&MOTIVO[e.code])throw new Falla(MOTIVO[e.code],502);
    if(e.code===3||e.code===10||e.code>=200&&e.code<300)throw new Falla('metaPermiso',502,campo&&'token');
    throw new Falla(campo&&e.code===100?{numero:'metaNumero',cuenta:'metaCuenta'}[campo]:'metaRechazo',502,campo)}
  return j;
}
/* comprueba que la clave abre ese número y pide a Meta que mande los avisos de la cuenta */
export async function conectar(env,{numero,cuenta,token}){
  const j=await graph(env,`${numero}?fields=display_phone_number,verified_name`,token,null,'numero');await graph(env,`${cuenta}/subscribed_apps`,token,{},'cuenta');
  return{visible:String(j.display_phone_number||''),nombre:String(j.verified_name||'')};
}
/* busca por qué no llegan los mensajes. Lo que Nex CLOSER puede arreglar, lo arregla. Devuelve [{id,bien,arreglado}] y se detiene donde ya no puede seguir.
   Meta no deja ver por aquí si la aplicación está publicada: eso se le recuerda a la persona cuando todo lo demás está bien. */
export async function revisar(env,{numero,cuenta,token,sinMensajes},aviso){
  const P=[],p=(id,bien,arreglado=false)=>{P.push({id,bien,arreglado});return bien},caida=e=>{if(!(e instanceof Falla)||e.codigo==='metaNoResponde')throw e;return null};
  const app=await graph(env,'app?fields=id,name',token).catch(caida);if(!p('clave',!!(app&&app.id)))return P;
  const esta=async()=>((await graph(env,`${cuenta}/subscribed_apps`,token)).data||[]).find(x=>String((x.whatsapp_business_api_data||{}).id)===String(app.id));
  /* si nunca ha entrado un mensaje, se vuelve a unir aunque ya aparezca unida. Con desvío no se toca, porque unirla otra vez lo borraría */
  let c=await esta().catch(caida),hecho=false;if(c&&sinMensajes&&!c.override_callback_uri)await graph(env,`${cuenta}/subscribed_apps`,token,{}).catch(caida);if(!c){await graph(env,`${cuenta}/subscribed_apps`,token,{}).catch(caida);c=await esta().catch(caida);hecho=!!c}p('cuenta',!!c,hecho);
  /* Meta usa primero la dirección propia del número, luego la de la cuenta y al final la de la aplicación */
  const v=await graph(env,`${numero}?fields=webhook_configuration`,token).catch(caida),g=(v&&v.webhook_configuration)||{},otra=g.phone_number||g.whatsapp_business_account||(c&&c.override_callback_uri)||'';if(v||otra)p('desvio',!otra||otra===aviso);
  /* esta consulta solo abre con la clave secreta actual de la misma aplicación: la que firma los avisos */
  const secreta=`${app.id}|${env.WHATSAPP_APP_SECRET}`,lee=async()=>((await graph(env,`${app.id}/subscriptions`,secreta)).data||[]).find(x=>x.object==='whatsapp_business_account'),campos=s=>((s&&s.fields)||[]).map(f=>f.name||f);
  const r=await lee().then(s=>({s})).catch(caida);if(!p('secreto',!!r))return P;
  if(r.s&&r.s.callback_url!==aviso){p('direccion',false);return P}
  if(r.s&&r.s.active!==false&&campos(r.s).includes('messages')){p('direccion',true);p('mensajes',true);return P}
  await graph(env,`${app.id}/subscriptions`,secreta,{object:'whatsapp_business_account',callback_url:aviso,verify_token:env.WHATSAPP_VERIFY_TOKEN,fields:[...new Set([...campos(r.s),'messages'])].join(',')}).catch(caida);
  const n=await lee().catch(caida),bien=!!n&&n.active!==false&&campos(n).includes('messages');p('direccion',!!n&&n.callback_url===aviso,!r.s);p('mensajes',bien,bien);return P;
}
export async function enviar(env,{numero,token},{telefono,waId,texto,botones,documento}){
  const que=documento?{type:'document',document:{id:documento.id,filename:documento.nombre,...(texto?{caption:texto}:{})}}:botones?{type:'interactive',interactive:{type:'button',body:{text:texto},action:{buttons:botones.map((b,i)=>({type:'reply',reply:{id:'b'+i,title:b}}))}}}:{type:'text',text:{body:texto}};
  const j=await graph(env,`${numero}/messages`,token,{messaging_product:'whatsapp',recipient_type:'individual',...(telefono?{to:telefono}:{recipient:waId}),...que});
  const id=j.messages&&j.messages[0]&&j.messages[0].id;if(!id)throw new Falla('metaRechazo',502);return id;
}
