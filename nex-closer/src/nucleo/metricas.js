/* NÚMEROS DE UNA EMPRESA. Un vendedor ve solo los suyos, salvo que el administrador le abra los de todos o le oculte el dinero. */
import {ajustes,lista,veDinero,veTodo,DIA,HORA,MIN,Falla} from './datos.js';
export const PERIODOS={7:1,30:1,91:7};                                   // días del periodo y días que junta cada barra
const mediana=L=>{if(!L.length)return null;const a=[...L].sort((x,y)=>x-y),m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
const suma=L=>L.reduce((a,l)=>a+l.valor,0),tasa=(g,p)=>g+p?g/(g+p):null;
export const inicioDia=(t,desfase)=>{const d=desfase*HORA;return Math.floor((t+d)/DIA)*DIA-d};

export function metricas(sql,yo,dias,ahora){
  dias=+dias||30;if(!PERIODOS[dias])throw new Falla('opcion',400,'dias');
  const A=ajustes(sql),tipo=Object.fromEntries(A.etapas.map(e=>[e.id,e])),todo=veTodo(yo)?1:0,fin=inicioDia(ahora,A.desfase)+DIA,ini=fin-dias*DIA,antes=ini-dias*DIA;
  const L=sql('SELECT valor,etapa,origen,responsable,motivo,creado,cerrado,persona FROM leads WHERE (?1 OR responsable=?2)',todo,yo.id),es=(l,t)=>tipo[l.etapa].tipo===t;
  const corte=(a,b)=>{const g=L.filter(l=>es(l,'ganada')&&l.cerrado>=a&&l.cerrado<b),p=L.filter(l=>es(l,'perdida')&&l.cerrado>=a&&l.cerrado<b);return{nuevos:L.filter(l=>l.creado>=a&&l.creado<b).length,ganados:g.length,perdidos:p.length,vendido:suma(g),tasa:tasa(g.length,p.length),cierre:mediana(g.map(l=>(l.cerrado-l.creado)/DIA))}};
  const abiertos=L.filter(l=>es(l,'abierta')),paso=PERIODOS[dias]*DIA,serie=[];
  for(let t=ini;t<fin;t+=paso){const c=corte(t,t+paso);serie.push({t,nuevos:c.nuevos,ganados:c.ganados,vendido:c.vendido})}
  const grupo=(clave)=>{const M=new Map();for(const l of L.filter(l=>l.creado>=ini&&l.creado<fin)){const k=clave(l),x=M.get(k)||{clave:k,leads:0,ganados:0,vendido:0};x.leads++;if(es(l,'ganada')){x.ganados++;x.vendido+=l.valor}M.set(k,x)}return[...M.values()].sort((a,b)=>b.leads-a.leads||b.vendido-a.vendido)};
  const motivos=new Map();for(const l of L)if(es(l,'perdida')&&l.cerrado>=ini&&l.cerrado<fin)motivos.set(l.motivo||'Sin motivo',(motivos.get(l.motivo||'Sin motivo')||0)+1);
  const suyas=new Set(L.map(l=>l.persona)),R=sql(`SELECT c.persona,(SELECT MIN(m.creado) FROM mensajes m WHERE m.persona=c.persona AND m.de='equipo' AND m.tipo<>'auto' AND m.creado>=c.t)-c.t r FROM (SELECT persona,MIN(creado) t FROM mensajes WHERE de='cliente' GROUP BY persona) c WHERE c.t>=? AND c.t<?`,ini,fin).filter(x=>suyas.has(x.persona)&&x.r!==null);
  const M0={dias,paso:PERIODOS[dias],moneda:A.moneda,ahora:corte(ini,fin),antes:corte(antes,ini),serie,respuesta:mediana(R.map(x=>x.r/MIN)),
    abierto:{leads:abiertos.length,valor:suma(abiertos),esperado:Math.round(abiertos.reduce((a,l)=>a+l.valor*tipo[l.etapa].prob/100,0))},
    etapas:A.etapas.filter(e=>e.tipo==='abierta').map(e=>{const x=abiertos.filter(l=>l.etapa===e.id);return{id:e.id,nombre:e.nombre,leads:x.length,valor:suma(x)}}),
    origenes:grupo(l=>l.origen||'Sin origen'),equipo:grupo(l=>l.responsable),motivos:[...motivos].map(([nombre,n])=>({nombre,n})).sort((a,b)=>b.n-a.n)};
  return veDinero(yo)?M0:JSON.parse(JSON.stringify(M0),(k,v)=>['valor','vendido','esperado'].includes(k)?null:v);
}

/* lo que alguien tiene que atender hoy, lo más urgente primero */
export function pendientes(sql,yo,ahora){
  const A=ajustes(sql),abierta=new Set(A.etapas.filter(e=>e.tipo==='abierta').map(e=>e.id)),porCotizar=new Set(A.etapas.filter(e=>e.nombre==='Por cotizar').map(e=>e.id)),manana=inicioDia(ahora,A.desfase)+DIA,P=[];
  for(const l of lista(sql,yo)){
    const x={lead:l.id,titulo:l.titulo,nombre:l.nombre,responsable:l.responsable,asesor:l.asesor},viva=abierta.has(l.etapa);
    /* mientras el asistente pregunta no hay que hacer nada, salvo que el cliente lo deje a medias */
    if(viva&&l.auto==='pregunta'){if(l.ultimoDe==='cliente'&&l.ultimoEn>l.autoEn&&ahora-l.ultimoEn>3*MIN)P.push({...x,tipo:'chat',desde:l.ultimoEn,texto:l.ultimoTexto,orden:0});else if(ahora-l.autoEn>2*HORA)P.push({...x,tipo:'medias',desde:l.autoEn,texto:'',orden:2});continue}
    if(viva&&(l.auto==='listo'||porCotizar.has(l.etapa)&&l.ultimoDe!=='cliente')&&!(l.proxima&&l.proxima<manana))P.push({...x,tipo:'cotizar',desde:l.movido,texto:l.titulo,orden:0});
    else if(viva&&l.ultimoDe==='cliente')P.push({...x,tipo:'chat',desde:l.ultimoEn,texto:l.ultimoTexto,orden:0});
    if(l.proxima&&l.proxima<manana){const t=sql('SELECT id,tipo,texto FROM actividades WHERE lead=? AND hecha=0 AND para=? ORDER BY id LIMIT 1',l.id,l.proxima)[0];P.push({...x,tipo:'tarea',actividad:t.id,desde:l.proxima,texto:t.texto,orden:l.proxima<ahora?1:2})}
    else if(viva&&l.auto!=='listo'&&!porCotizar.has(l.etapa)&&l.ultimoDe!=='cliente'&&!l.proxima&&ahora-l.movido>A.diasFrio*DIA)P.push({...x,tipo:'frio',desde:l.movido,texto:'',orden:3});
  }
  return P.sort((a,b)=>a.orden-b.orden||a.desde-b.desde).slice(0,100);
}
