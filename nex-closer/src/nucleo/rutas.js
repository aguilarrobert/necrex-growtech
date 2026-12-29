/* Lo que la pantalla le puede pedir a la base de datos de una empresa. Lo usan el servidor y la demostración. */
import * as D from './datos.js';
import * as C from './conversa.js';
import {metricas,pendientes} from './metricas.js';
export function atender(sql,yo,metodo,ruta,cuerpo,ahora=Date.now()){
  const[a,b,c]=ruta.split('/'),d=cuerpo||{},es=(m,n)=>metodo===m&&a===n,ver=id=>D.detalle(sql,yo,id,ahora);
  if(es('GET','inicio')&&!b)return{metricas:metricas(sql,yo,30,ahora),pendientes:pendientes(sql,yo,ahora)};
  /* la pantalla pregunta esto cada pocos segundos; solo si cambió vuelve a pedir los datos */
  if(es('GET','pulso'))return{v:sql("SELECT COALESCE((SELECT MAX(movido) FROM leads),0)||'-'||COALESCE((SELECT MAX(id) FROM mensajes),0)||'-'||COALESCE((SELECT MAX(id) FROM actividades),0) v")[0].v};
  if(es('GET','metricas'))return metricas(sql,yo,b,ahora);
  if(es('GET','ajustes')&&!b)return D.ajustes(sql);
  if(es('PUT','ajustes')&&!b){D.cambiarAjustes(sql,yo,d);return D.ajustes(sql)}
  if(a==='asistente'){
    if(yo.rol!=='admin')throw new D.Falla('permiso',403);
    if(b==='saberes'&&metodo==='POST')C.ensena(sql,yo,d,ahora);else if(b==='saberes'&&c&&metodo==='DELETE')C.olvida(sql,yo,c);else if(b||metodo!=='GET')throw new D.Falla('noExiste',404);
    return{gasto:C.gasto(sql,ahora),saberes:C.saberes(sql)};
  }
  if(a==='leads'){
    if(!b&&metodo==='GET')return{leads:D.lista(sql,yo)};
    if(!b&&metodo==='POST')return ver(D.crear(sql,yo,d,ahora));
    if(b&&!c&&metodo==='GET')return ver(b);
    if(b&&!c&&metodo==='PUT'){D.cambiar(sql,yo,b,d,ahora);return ver(b)}
    if(b&&!c&&metodo==='DELETE'){D.borrar(sql,yo,b);return{ok:true}}
    if(b&&c==='cotizada'&&metodo==='POST'){D.cotizada(sql,yo,b,d,ahora);return ver(b)}
    if(b&&c==='pausar'&&metodo==='POST'){D.pausar(sql,yo,b);return ver(b)}
    if(b&&c==='tomar'&&metodo==='POST'){D.tomar(sql,yo,b,ahora);return ver(b)}
    if(b&&c==='actividades'&&metodo==='POST'){D.actividad(sql,yo,b,d,ahora);return ver(b)}
  }
  if(es('PUT','actividades')&&b&&!c){D.marcar(sql,yo,b,!!d.hecha,ahora);return{ok:true}}
  throw new D.Falla('noExiste',404);
}
