/* Una base de datos aparte por cada empresa que alquila Nex CLOSER. Ninguna puede leer la de otra. */
import {DurableObject} from 'cloudflare:workers';
import * as D from './nucleo/datos.js';
import {atender} from './nucleo/rutas.js';
export class Empresa extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.sql=(q,...p)=>ctx.storage.sql.exec(q,...p).toArray()}
  /* los errores conocidos viajan como datos, porque Cloudflare no conserva sus campos entre objetos */
  intenta(f){try{return{bien:f()}}catch(e){if(e instanceof D.Falla)return{falla:{codigo:e.codigo,estado:e.estado,campo:e.campo}};throw e}}
  preparar(plantilla){this.ctx.storage.transactionSync(()=>D.iniciar(this.sql,{plantilla}))}
  pedir(yo,metodo,ruta,cuerpo){return this.intenta(()=>this.ctx.storage.transactionSync(()=>atender(this.sql,yo,metodo,ruta,cuerpo)))}
  aviso({mensajes,estados}){this.ctx.storage.transactionSync(()=>{const t=Date.now();for(const m of mensajes)D.recibir(this.sql,m,t);for(const s of estados)D.estadoMensaje(this.sql,s.wa,s.estado)})}
  porEnviar(yo,lead,cuerpo){return this.intenta(()=>this.ctx.storage.transactionSync(()=>D.porEnviar(this.sql,yo,lead,cuerpo,Date.now())))}
  enviado(yo,envio,wa){D.enviado(this.sql,yo,envio,wa,Date.now());return D.detalle(this.sql,yo,envio.lead,Date.now())}
}
