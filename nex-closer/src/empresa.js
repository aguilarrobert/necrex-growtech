/* Una base de datos aparte por cada empresa que alquila Nex CLOSER. Ninguna puede leer la de otra. */
import {DurableObject} from 'cloudflare:workers';
import * as D from './nucleo/datos.js';
import {atender} from './nucleo/rutas.js';
import {atiende,falloAuto,falloEntrega,guardaAuto} from './nucleo/asistente.js';
export class Empresa extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.sql=(q,...p)=>ctx.storage.sql.exec(q,...p).toArray();ctx.blockConcurrencyWhile(async()=>D.tablas(this.sql))}
  /* los errores conocidos viajan como datos, porque Cloudflare no conserva sus campos entre objetos */
  intenta(f){try{return{bien:f()}}catch(e){if(e instanceof D.Falla)return{falla:{codigo:e.codigo,estado:e.estado,campo:e.campo}};throw e}}
  preparar(plantilla){this.ctx.storage.transactionSync(()=>D.iniciar(this.sql,{plantilla}))}
  pedir(yo,metodo,ruta,cuerpo){return this.intenta(()=>this.ctx.storage.transactionSync(()=>atender(this.sql,yo,metodo,ruta,cuerpo)))}
  /* devuelve lo que el asistente tiene que contestar */
  aviso({mensajes,estados}){return this.ctx.storage.transactionSync(()=>{const t=Date.now(),sale=[];for(const m of mensajes){const x=D.recibir(this.sql,m,t),r=x&&atiende(this.sql,m,x,t);if(r)sale.push({...r,telefono:m.telefono,waId:m.waId})}for(const s of estados){D.estadoMensaje(this.sql,s.wa,s.estado);if(s.estado==='fallo')falloEntrega(this.sql,s.wa,s.motivo,t)}return sale})}
  autoEnviado(lead,texto,wa){guardaAuto(this.sql,lead,texto,wa,Date.now())}
  autoFallo(lead,motivo){falloAuto(this.sql,lead,Date.now(),motivo)}
  activar(yo,lead){return this.intenta(()=>this.ctx.storage.transactionSync(()=>D.activar(this.sql,yo,lead,Date.now())))}
  porEnviar(yo,lead,cuerpo){return this.intenta(()=>this.ctx.storage.transactionSync(()=>D.porEnviar(this.sql,yo,lead,cuerpo,Date.now())))}
  enviado(yo,envio,wa){D.enviado(this.sql,yo,envio,wa,Date.now());return D.detalle(this.sql,yo,envio.lead,Date.now())}
}
