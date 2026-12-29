/* Una base de datos aparte por cada empresa que alquila Nex CLOSER. Ninguna puede leer la de otra. */
import {DurableObject} from 'cloudflare:workers';
import * as D from './nucleo/datos.js';
import {atender} from './nucleo/rutas.js';
import * as C from './nucleo/conversa.js';
import {atiende,falloAuto,falloEntrega,guardaAuto} from './nucleo/asistente.js';
export class Empresa extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.sql=(q,...p)=>ctx.storage.sql.exec(q,...p).toArray();ctx.blockConcurrencyWhile(async()=>D.tablas(this.sql))}
  /* los errores conocidos viajan como datos, porque Cloudflare no conserva sus campos entre objetos */
  intenta(f){try{return{bien:f()}}catch(e){if(e instanceof D.Falla)return{falla:{codigo:e.codigo,estado:e.estado,campo:e.campo}};throw e}}
  preparar(plantilla){this.ctx.storage.transactionSync(()=>D.iniciar(this.sql,{plantilla}))}
  pedir(yo,metodo,ruta,cuerpo){return this.intenta(()=>this.ctx.storage.transactionSync(()=>atender(this.sql,yo,metodo,ruta,cuerpo)))}
  /* devuelve lo que el asistente tiene que contestar */
  aviso({mensajes,estados},ia){return this.ctx.storage.transactionSync(()=>{const t=Date.now(),sale=[];for(const m of mensajes){const x=D.recibir(this.sql,m,t);if(!x)continue;if(ia&&C.toca(this.sql,m,x,t)){const i=sale.findIndex(s=>s.ia&&s.lead===x.lead);if(i>=0)sale.splice(i,1);sale.push({ia:true,lead:x.lead,wa:m.wa});continue}const r=atiende(this.sql,m,x,t);if(r)sale.push({...r,telefono:m.telefono,waId:m.waId})}for(const s of estados){D.estadoMensaje(this.sql,s.wa,s.estado);if(s.estado==='fallo')falloEntrega(this.sql,s.wa,s.motivo,t)}return sale})}
  turno(lead,wa,empresa){return C.turno(this.sql,lead,wa,empresa,Date.now())}
  responde(lead,wa,r,micros){return this.ctx.storage.transactionSync(()=>{const t=Date.now();if(micros)C.suma(this.sql,micros,t);return C.responde(this.sql,lead,wa,r,t)})}
  toma(yo,lead){return this.intenta(()=>this.ctx.storage.transactionSync(()=>{D.puedeActivar(this.sql,yo,lead,Date.now());return C.toma(this.sql,+lead,Date.now())}))}
  siembra(t){D.siembra(this.sql,t)}
  /* práctica: no toca ningún lead, pero el gasto cuenta igual */
  ensayo(d,empresa){return this.intenta(()=>{if(!C.quedaTope(this.sql,Date.now()))throw new D.Falla('iaTope',409);return C.armar(this.sql,{...d,empresa},Date.now())})}
  ensayado(d,r,micros){const t=Date.now();if(micros)C.suma(this.sql,micros,t);return{...(r?C.revisa(this.sql,r,{datos:d.datos,delCliente:d.historia.filter(m=>m.de==='cliente').map(m=>m.texto).join('\n')}):{}),gasto:C.gasto(this.sql,t)}}
  autoEnviado(lead,texto,wa){guardaAuto(this.sql,lead,texto,wa,Date.now())}
  autoFallo(lead,motivo){falloAuto(this.sql,lead,Date.now(),motivo)}
  activar(yo,lead){return this.intenta(()=>this.ctx.storage.transactionSync(()=>D.activar(this.sql,yo,lead,Date.now())))}
  porEnviar(yo,lead,cuerpo){return this.intenta(()=>this.ctx.storage.transactionSync(()=>D.porEnviar(this.sql,yo,lead,cuerpo,Date.now())))}
  enviado(yo,envio,wa){D.enviado(this.sql,yo,envio,wa,Date.now());return D.detalle(this.sql,yo,envio.lead,Date.now())}
}
