{
const $=i=>document.getElementById(i), still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* menú */
const menu=o=>{document.body.classList.toggle('open',o);$('menu').setAttribute('aria-expanded',o);$('menuT').textContent=o?'Cerrar':'Menú';$('drawer').inert=!o};
$('menu').addEventListener('click',()=>menu(!document.body.classList.contains('open')));
$('drawer').addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('open')){menu(false);$('menu').focus()}});
/* áreas: cada vista responde a su #nombre */
const views=[...document.querySelectorAll('.view')], wipe=$('wipe');let cur=null,run=null;
const show=(v,el)=>{document.querySelectorAll('video').forEach(x=>x.pause());if(v.id==='tech')$('shots').querySelectorAll('img').forEach(i=>i.loading='eager');views.forEach(x=>x.hidden=x!==v);cur=v;const a=v.id.split('-')[0];
  document.querySelectorAll('.nl').forEach(l=>l.dataset.a===a?l.setAttribute('aria-current','true'):l.removeAttribute('aria-current'));
  scrollTo({top:el===v?0:el.getBoundingClientRect().top+scrollY-64,behavior:'instant'});dispatchEvent(new Event('scroll'))};
const go=()=>{const el=$(location.hash.slice(1))||views[0],v=el.closest('.view')||views[0],to=el.closest('.view')?el:v;
  if(v===cur&&el!==v){return}
  if(!cur||still||v===cur){show(v,to);return}
  run?.cancel();const g=v.id.startsWith('growth')||v.id==='inicio'&&cur.id.startsWith('tech');
  wipe.className='wipe '+(g?'g':'t');const k=g?-1:1;
  const one=wipe.animate([{transform:`translateX(${k*135}vw)`},{transform:'none'}],{duration:240,easing:'cubic-bezier(.5,0,.8,.5)',fill:'both'});run=one;
  one.finished.then(()=>{show(v,to);run=wipe.animate([{transform:'none'},{transform:`translateX(${-k*135}vw)`}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});one.cancel()}).catch(()=>{})};
addEventListener('hashchange',go);
/* flechas de la portada */
const side=(id,left)=>{let h=`<polygon points="${left?'0,0 31,0 63,50 31,100 0,100 32,50':'63,0 32,0 0,50 32,100 63,100 31,50'}"/>`;
  for(let i=1;i<=6;i++){const d=i*4;h+=`<path style="animation-delay:${1.3+i*.28}s" d="${left?`M${31+d} 0L${63+d} 50L${31+d} 100`:`M${32-d} 0L${-d} 50L${32-d} 100`}"/>`}$(id).innerHTML=h};
side('ll',1);side('lr',0);
/* imágenes que aparecen al cargar, sin arrastre */
document.querySelectorAll('main img').forEach(i=>{if(i.complete)return;i.classList.add('ld');const f=()=>{i.classList.add('ok');i.classList.remove('ld')};i.addEventListener('load',f);i.addEventListener('error',f)});
addEventListener('dragstart',e=>e.preventDefault());
/* videos: botón propio, uno a la vez */
const vids=[...document.querySelectorAll('.vid video')];
vids.forEach(v=>{const w=v.parentElement,b=document.createElement('button');b.type='button';b.innerHTML='<span>Ver video</span>';b.setAttribute('aria-label','Reproducir: '+v.getAttribute('aria-label'));w.append(b);
  b.addEventListener('click',()=>{w.classList.add('on');v.controls=true;v.focus();v.play().catch(()=>{})});
  v.addEventListener('play',()=>vids.forEach(o=>o!==v&&o.pause()));
  v.addEventListener('ended',()=>{if(document.fullscreenElement)return;v.controls=false;w.classList.remove('on');v.load()})});
/* entrada de cada bloque al llegar a él */
if(!still&&'IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);
  if(e.boundingClientRect.top>innerHeight*.6)e.target.animate([{opacity:0,transform:'translateY(28px)'},{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.16,1,.3,1)'})}));
  document.querySelectorAll('main .xl,.ph,.stage,.flygrid,.flytxt,.mods,.demog>*,.ag>form,.sv li,.pasos li,.bh,.vid,.posts>*,.m2w,.row,.who li').forEach(x=>io.observe(x))}
/* gráficos de GROWTH: se arman una vez, al verlos */
if(!still&&'IntersectionObserver'in window){const gs=document.querySelectorAll('.sv li'),io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);e.target.classList.replace('wait','play')}}),{threshold:.35});
  gs.forEach(x=>{x.classList.add('wait');io.observe(x)})}
/* cintas */
const rep=a=>a.repeat(6);
$('tick').innerHTML=rep(['Páginas web','Sistemas','Automatización','Redes sociales','Campañas','Marca'].map(x=>`<span>${x}</span>`).join(''));
const arr='<svg viewBox="0 0 63 100" aria-hidden="true"><polygon fill="currentColor" points="0,0 31,0 63,50 31,100 0,100 32,50"/></svg>';
$('names').innerHTML=rep(['Fly & Explore','Barbería en Estados Unidos','Easyware','Bongo','@m2conrobert'].map(x=>`<span>${esc(x)}${arr}</span>`).join(''));
/* pantallas de la barbería */
const imgs=[...$('shots').children], tb=[...$('tabs').children];
tb.forEach((b,i)=>b.addEventListener('click',()=>{const c=imgs.findIndex(x=>x.classList.contains('on'));if(c===i)return;
  imgs.forEach((x,j)=>{x.classList.toggle('was',j===c);x.classList.toggle('on',j===i)});tb.forEach((x,j)=>x.setAttribute('aria-pressed',j===i))}));
/* opciones de selección única */
const pick=(id,list,cur,fn)=>{const el=$(id);const draw=()=>[...el.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===cur));
  el.innerHTML=list.map(x=>`<button type="button">${x}</button>`).join('');draw();fn(cur);
  [...el.children].forEach((b,i)=>b.addEventListener('click',()=>{cur=i;draw();fn(i)}))};
/* sistema modular */
const M=[['CRM','ERP','SCM','Reportes','Finanzas','Empleados'],{
 Restaurante:['Clientes frecuentes y qué piden','Pedidos, cocina y caja','Insumos y proveedores','Qué se vendió hoy','Ingresos y gastos del día','Turnos y puestos'],
 Tienda:['Quién compra y cada cuánto','Ventas, inventario y caja','Compras a proveedores','Productos que más salen','Margen y gastos','Vendedores y horarios'],
 Barbería:['Clientes y su último corte','Citas, servicios y caja','Productos y repuestos','Horas con más citas','Ingresos por servicio','Barberos y comisiones'],
 'Agencia de viajes':['Viajeros y consultas abiertas','Cotizaciones y reservas','Operadores y tarifas','Destinos más pedidos','Anticipos y saldos','Asesores y sus ventas'],
 Clínica:['Pacientes y seguimiento','Agenda y servicios','Insumos médicos','Citas atendidas y perdidas','Cobros pendientes','Personal y turnos']}];
const B=Object.keys(M[1]);
pick('biz',B,0,i=>{$('mods').innerHTML=M[0].map((m,j)=>`<div><b>${m}</b><p style="animation-delay:${j*35}ms">${M[1][B[i]][j]}</p></div>`).join('')});
/* accesos de demostración */
const R=[['Administración','admin','Para quien dirige el restaurante.'],['Recepción','recepcion','Para quien recibe y atiende a los clientes.'],['Cocina','cocina','Para el equipo que prepara los pedidos.']];
pick('roles',R.map(r=>r[0]),0,i=>{$('cMail').textContent=R[i][1]+'@restaurante.demo';$('rolD').textContent=R[i][2]});
const copy=async(t,ok,no)=>{try{await navigator.clipboard.writeText(t);ok()}catch{no()}};
document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',()=>{const d=$(b.dataset.copy);
  copy(d.textContent,()=>{b.textContent='Copiado';setTimeout(()=>b.textContent='Copiar',1600)},()=>{getSelection().selectAllChildren(d);b.textContent='Seleccionado'})}));
/* arma tu web */
const G={Restaurante:['El sabor que buscabas, hoy en tu mesa.','Platos de la casa'],Tienda:['Encuentra lo tuyo sin salir de casa.','Productos'],Barbería:['Tu corte, a tu hora.','Cortes'],Clínica:['Tu consulta, con cita y sin filas.','Especialidades'],Inmobiliaria:['La propiedad que buscas está aquí.','Propiedades'],Servicios:['Resolvemos lo que tu negocio necesita.','Servicios'],Otro:['Lo que hacemos, explicado claro.','Lo que ofrecemos']};
const T=['Escribirme por WhatsApp','Reservar una cita','Comprar en línea','Pedir una cotización'],TB=['Escribir por WhatsApp','Reservar','Comprar ahora','Pedir cotización'];
const F={Catálogo:g=>`<b>${G[g][1]}</b><div class="p-r t"><span></span><span></span><span></span></div>`,Reservas:()=>'<b>Elige tu hora</b><div class="p-r"><span>9:00</span><span>10:30</span><span>2:00</span><span>4:30</span></div>','Pagos en línea':()=>'<b>Paga aquí mismo</b><div class="p-r"><span>Tarjeta</span><span>Transferencia</span></div>','Galería de fotos':()=>'<b>Fotos</b><div class="p-r t"><span></span><span></span></div>','Mapa y horario':()=>'<b>Dónde estamos</b><div class="p-r"><span>Mapa</span><span>Horario</span></div>','Pieza en 3D':()=>'<b>Gírala</b><div class="p-r"><span>Tu producto en 3D</span></div>','Dos idiomas':null};
const gs=Object.keys(G),fs=Object.keys(F);
let s={n:'',g:2,m:1,f:[0,1]};
const name=()=>s.n.trim()||'Tu negocio';
const paint=()=>{const n=name(),slug=n.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')||'tunegocio';
  $('pUrl').textContent=slug+'.com, ejemplo';
  $('pv').innerHTML=`<div class="p-n"><span>${esc(n)}</span>${s.f.includes(6)?'<span>Español / English</span>':''}</div><div class="p-h"><strong>${G[gs[s.g]][0]}</strong><i>${TB[s.m]}</i></div>`+s.f.filter(i=>i<6).sort().map(i=>`<div class="p-b">${F[fs[i]](gs[s.g])}</div>`).join('')};
const boot=d=>{if(d?.f)s=d;$('n').value=s.n;
  pick('giro',gs,s.g,i=>{s.g=i;paint()});pick('meta',T,s.m,i=>{s.m=i;paint()});
  $('fun').innerHTML=fs.map((x,i)=>`<button type="button" aria-pressed="${s.f.includes(i)}">${x}</button>`).join('');
  [...$('fun').children].forEach((b,i)=>b.addEventListener('click',()=>{const on=!s.f.includes(i);s.f=on?[...s.f,i]:s.f.filter(x=>x!==i);b.setAttribute('aria-pressed',on);paint()}));paint()};
const hot=window.claude?.hot;hot?.snapshot?.(()=>s);hot?.ready?hot.ready(boot):boot(hot?.data);
$('n').addEventListener('input',e=>{s.n=e.target.value;paint()});
const text=()=>`Hola, quiero una página web.\nNegocio: ${s.n.trim()||'por definir'}\nGiro: ${gs[s.g]}\nEl visitante debe poder: ${T[s.m].toLowerCase().replace('whatsapp','WhatsApp')}\nDebe tener: ${s.f.map(i=>fs[i].toLowerCase().replace('3d','3D')).join(', ')||'por definir'}`;
const wa=()=>{$('wa').href='https://wa.me/50431489378?text='+encodeURIComponent(text())};['pointerdown','focus','click'].forEach(e=>$('wa').addEventListener(e,wa));
$('cp').addEventListener('click',()=>{const t=text();copy(t,()=>$('cpN').textContent='Copiado. Pégalo donde quieras enviarlo.',()=>{$('cpN').style.whiteSpace='pre-line';$('cpN').textContent='Selecciona y copia este texto:\n'+t})});
/* las dos flechas se encuentran */
const mt=$('juntas');const c=x=>Math.min(1,Math.max(0,x));
const roll=()=>{const r=mt.getBoundingClientRect();if(!r.height)return;const t=c((innerHeight*.35-r.top)/(r.height-innerHeight*.9));const p=c(t/.6);mt.style.setProperty('--p',p*p);mt.style.setProperty('--j',c((t-.6)/.14))};
if(!still){let q=0;addEventListener('scroll',()=>{if(!q)q=requestAnimationFrame(()=>{q=0;roll()})},{passive:true});addEventListener('resize',roll);roll()}
go();
}
