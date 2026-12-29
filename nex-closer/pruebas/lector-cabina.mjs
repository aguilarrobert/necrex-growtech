/* Lee el mensaje de WhatsApp que manda la página (o uno escrito a mano) y saca los datos. */
import {limpio,buscarAeropuerto,AEROPUERTOS,GRUPOS} from './aeropuertos-cabina.mjs';
const MES={enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12};
const iso=(d,m,a)=>{a=+a;if(a<100)a+=2000;const s=`${a}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;return isNaN(Date.parse(s))||new Date(s).getUTCDate()!=+d?'':s};
function fechas(x,hoy){
  const F=[];x.replace(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})(?!\d)|(\d{1,2})(?:\s*(?:al|a)\s*(\d{1,2}))?\s+(?:de\s+)?([a-záéíóú]+)(?:\s+(?:de[l]?\s+)?(\d{4}))?/gi,(m,d,me,a,d1,d2,n,an)=>{
    if(d){const f=iso(d,me,a);f&&F.push(f)}else{const k=MES[limpio(n)];if(k){const y=+hoy.slice(0,4),h=q=>{let f=iso(q,k,an||y);if(f&&!an&&f<hoy)f=iso(q,k,y+1);f&&F.push(f)};h(d1);d2&&h(d2)}}return m});return F;
}
/* un país con varias ciudades no se adivina: se devuelven las opciones */
export function lugar(v){
  const s=limpio(v);if(!s)return{};
  const pais=AEROPUERTOS.filter(a=>limpio(a.pais)===s&&!['TGU','LCE','XPL'].includes(a.c));
  if(pais.length>1)return{opciones:pais.slice(0,10)};if(pais.length)return{c:pais[0].c};
  const g=Object.entries(GRUPOS).find(([k,[n]])=>['NYC','WAS'].includes(k)&&(' '+s+' ').includes(' '+limpio(n).replace(/ todos$/,'')+' '));if(g)return{c:g[0]};
  const e=AEROPUERTOS.find(a=>(' '+s+' ').includes(' '+limpio(a.ciudad.replace(/ \(.*/,''))+' '))||(/machu/.test(s)?{c:'CUZ'}:null);if(e)return{c:e.c};
  const b=buscarAeropuerto(v,1)[0];return b?{c:b.c}:{};
}
const origen=v=>{const s=limpio(v);return/san pedro|\bsps\b|\bsap\b/.test(s)?'SAP':/tegucigalpa|palmerola|comayagua|\bxpl\b|\btgu\b/.test(s)?'XPL':lugar(v).c||''};
export function leer(txt,hoy){
  const x=String(txt||'').replace(/[*_]/g,'').replace(/\r/g,''),r={},cam=k=>{const m=new RegExp('(?:^|\\n)[^\\n\\wáéíóúñ]*(?:'+k+')\\s*:\\s*([^\\n]+)','i').exec(x);return m?m[1].trim():''};
  let v=cam('Cliente|Nombre');if(v)r.nombre=v;
  v=cam('Tel[eé]fono|Celular|WhatsApp')||(/(?:\+?504[\s-]*)?\b[2389]\d{3}[\s-]?\d{4}\b/.exec(x)||[''])[0];if(v){const d=v.replace(/\D/g,'').replace(/^504(?=\d{8}$)/,'');if(d.length>=8)r.telefono=d.length===8?d.slice(0,4)+'-'+d.slice(4):'+'+d}
  if(/paquete todo incluido/i.test(x)){r.aviso='esPaquete';r.destinoTexto=cam('Paquete todo incluido')}
  if(/tour por europa/i.test(x)){r.aviso='esTour';r.destinoTexto='Tour por Europa'}
  const it=/Itinerario\s*:\s*\n((?:\s*\d+\.\s*.+\n?)+)/i.exec(x);
  if(it){r.viaje='multi';r.tramos=it[1].trim().split('\n').map(l=>{const m=/\d+\.\s*(.+?)\s*[—–-]\s*(\d{1,2}\/\d{1,2}\/\d{4})/.exec(l);return m?{...lugar(m[1]),texto:m[1],fecha:fechas(m[2],hoy)[0]||''}:null}).filter(Boolean)}
  else{
    v=cam('Destino|Destinos')||r.destinoTexto||(/\b(?:a|para|hacia)\s+([A-ZÁÉÍÓÚ][\wáéíóúñ.]+(?:\s+[A-ZÁÉÍÓÚ][\wáéíóúñ.]+){0,2})/.exec(x)||[])[1]||'';if(v&&r.aviso!=='esTour'){r.destinoTexto=v;Object.assign(r,(({c,opciones})=>({destino:c,opciones}))(lugar(v)))}
    if(/solo ida/i.test(x))r.viaje='ida';else if(/ida y (vuelta|regreso)/i.test(x)||cam('Regreso'))r.viaje='redondo';
    const s=fechas(cam('Salida'),hoy)[0],g=fechas(cam('Regreso'),hoy)[0],F=s?[]:fechas(x,hoy);r.salida=s||F[0]||'';r.regreso=g||F[1]||'';
  }
  v=cam('Sale de|Origen')||(/\b(?:desde|salgo de|saliendo de)\s+([\wáéíóúñ]+(?:\s+(?:pedro|sula))*)/i.exec(x)||[])[1]||'';if(v){const o=origen(v);if(o)r.origen=o}
  const num=(...R)=>{for(const q of R){const m=q.exec(x);if(m)return+m[1]}return 0},ad=num(/Adultos?(?:\s*\([^)]*\))?\s*:\s*(\d+)/i,/(\d+)\s*adult/i),ma=num(/Tercera edad(?:\s*\([^)]*\))?\s*:\s*(\d+)/i,/(\d+)\s*(?:de\s+)?(?:tercera edad|adultos? mayor)/i);let ni=num(/Niñ[oa]s?(?:\s*\([^)]*\))?\s*:\s*(\d+)/i,/(\d+)\s*niñ/i),be=num(/Beb[eé]s?(?:\s*\([^)]*\))?\s*:\s*(\d+)/i,/(\d+)\s*beb[eé]/i);
  const E=cam('Edades de los niños|Edades').split(',').map(s=>/menos de 1/i.test(s)?0:parseInt(s,10)).filter(n=>!isNaN(n));if(!E.length)x.replace(/niñ[oa]s?\s+de\s+([\d,\sy]+)\s*año/gi,(m,l)=>{l.replace(/\d+/g,n=>E.push(+n));return m});
  if(ad||ma||ni||be){r.adultos=ad;r.mayores=ma;const b=E.filter(e=>e<2).length;r.bebes=Math.max(be,b);r.ninos=Array.from({length:Math.max(0,ni-b)},(_,i)=>E.filter(e=>e>=2)[i]??'')}
  r.visas={};x.replace(/Visa para ([^:\n]+):\s*(S[ií]|No)/gi,(m,p,a)=>{r.visas[p.trim()]=/^s/i.test(a)?'Sí':'No';return m});v=cam('Comentarios');if(v)r.notas=v;
  return Object.values(r).some(q=>q&&(typeof q!=='object'||Object.keys(q).length))?r:null;
}
