// Uso: sirve web/public en el puerto 8123 y corre: node panel.cjs (necesita Playwright y Google Chrome)
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const {chromium}=pw,fs=require('fs');process.chdir(__dirname);fs.writeFileSync('t/grande.mp4',Buffer.alloc(34e6));
const URL_=process.env.URL_||'http://localhost:8123/growth/';fs.mkdirSync('r',{recursive:true});
const datos=p=>p.evaluate(()=>new Promise(s=>{const o=indexedDB.open('necrex-growth');o.onsuccess=()=>{const S=o.result.transaction('datos').objectStore('datos'),k=S.getAllKeys(),v=S.getAll();v.onsuccess=()=>{const x={};k.result.forEach((q,i)=>{if(q.startsWith('piezas/'))x[q]=v.result[i]});o.result.close();s({piezas:x})}}}));
const as=(c,m)=>{console.log(c?'ok  ':'MAL ',m)};
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--no-sandbox']});
const c=await b.newContext({viewport:{width:1440,height:900}});const p=await c.newPage();p.on('pageerror',e=>console.log('ERROR',e.message));p.on('console',m=>m.type()==='error'&&!/ERR_|_blob/.test(m.text())&&console.log('cons',m.text()));
await p.goto(URL_);await p.evaluate(()=>document.fonts.ready);
const shot=(n,f=true)=>p.screenshot({path:'r/'+n+'.png',fullPage:f}),go=h=>p.click(`.side a[href="#${h}"]`),toast=()=>p.textContent('#toast');
await shot('login');
await p.fill('#lu','Pedro');await p.fill('#lp','x');await p.click('#fl button');as(await p.isVisible('.err'),'rechaza usuario desconocido');
await p.fill('#lu','Robert');await p.fill('#lp','prueba');await p.click('#fl button');as(await p.isVisible('text=Hola, Robert'),'entra Robert');
const rutas=['inicio','cronograma','crear','archivos','empresas','metricas','redes','asistente','campanas','equipo'];
for(const r of rutas){await go(r);await p.waitForTimeout(60);if(r==='cronograma'){await p.click('text=Siguiente');}await shot('R-'+r)}
// carrusel
await go('crear');await p.click('[data-a=tipo][data-v=Carrusel]');await p.click('[data-a=programar]');as((await p.textContent('#errs')).includes('al menos 2')&&(await p.textContent('#errs')).includes('día y la hora'),'pide archivos y fecha');
await p.setInputFiles('#fb',['t/foto1.jpg','t/foto2.jpg','t/foto3.jpg']);await p.waitForTimeout(600);as(await p.locator('.mk .meds').first().locator('.med').count()===3,'sube 3 fotos');
await p.locator('[data-a=der]').first().click();
await p.fill('#d-titulo','Prueba <b>carrusel</b>');await p.fill('#d-texto','Texto de prueba');await p.fill('#d-fecha','2027-02-10');await p.fill('#d-hora','12:30');await p.selectOption('#d-empresa','bongo');
as(await p.inputValue('#d-titulo')==='Prueba <b>carrusel</b>','conserva lo escrito');await shot('R-crear-carrusel');
await p.click('[data-a=programar]');await p.waitForTimeout(150);as((await p.textContent('h1')).includes('Febrero 2027')&&await p.isVisible('.ev:has-text("Prueba <b>carrusel</b>")'),'aparece en febrero');console.log('   ',await toast());
let S=await datos(p);let x=Object.values(S.piezas).find(q=>q.titulo.startsWith('Prueba'));as(x.media.length===3&&x.media[0].nombre==='foto2.jpg'&&x.estado==='programada'&&x.empresa==='bongo','orden, empresa y estado guardados');
// reel
await go('crear');await p.click('[data-a=tipo][data-v=Reel]');await p.setInputFiles('#fb','t/grande.mp4');await p.waitForTimeout(100);as((await toast()).includes('32 MB'),'avisa archivo grande');
await p.setInputFiles('#fb','t/reel.mp4');await p.waitForTimeout(900);await p.fill('#d-titulo','Reel de prueba');await p.fill('#d-fecha','2027-02-12');await shot('R-crear-reel');await p.click('[data-a=programar]');await p.waitForTimeout(100);as(await p.isVisible('.ev:has-text("Reel de prueba")'),'reel programado');
// historia + borrador
await go('crear');await p.click('[data-a=tipo][data-v=Historia]');as(await p.isDisabled('[data-a=red][data-v=tt]'),'historia sin TikTok');await p.click('[data-a=red][data-v=wa]');await p.fill('#d-titulo','Historia idea');await p.click('[data-a=borrador]');await p.waitForTimeout(100);as(await p.isVisible('text=Borradores sin fecha'),'borrador sin fecha');
// arrastrar
await p.dragAndDrop('.ev:has-text("Reel de prueba")','[data-d="2027-02-18"]');await p.waitForTimeout(200);as(await p.isVisible('[data-d="2027-02-18"] .ev:has-text("Reel de prueba")'),'mover a otro dia');await shot('R-feb');
await p.click('.ev:has-text("Reel de prueba")');await p.click('[data-a=publicada]');await p.waitForTimeout(100);as(await p.isVisible('text=Publicada a mano'),'marcar publicada');
await p.selectOption('#fE','bongo');await p.waitForTimeout(100);console.log(await p.textContent('h1'),await p.locator('.ev').count(),await p.inputValue('#fE'));as(await p.locator('.ev').count()===2,'filtro por empresa');await p.selectOption('#fE','');await p.selectOption('#fN','tt');as(await p.locator('.ev').count()===0,'filtro TikTok');await p.selectOption('#fN','');
await go('archivos');await p.waitForTimeout(100);console.log(await p.locator('.lib article').count(),await p.inputValue('#fE'));as(await p.locator('.lib article').count()===4,'4 archivos');await shot('R-archivos2');await p.locator('text=Borrar').first().click();await p.click('text=Sí, borrar');as((await toast()).includes('publicación'),'no borra archivo en uso');
// ficha
await go('empresas');await p.click('.act:has-text("Bongo")');await p.fill('#e-que','Tienda');await p.click('[data-a=guardaE]');await p.waitForTimeout(100);await go('inicio');await go('empresas');await p.waitForTimeout(100);as(await p.isVisible('text=Tienda'),'guarda ficha');await p.click('.act:has-text("Bongo")');await shot('R-ficha');
await go('archivos');as((await p.evaluate(()=>[...document.querySelectorAll('.lib img')].every(i=>i.naturalWidth))),'fotos visibles');await go('redes');await p.locator('[data-a=cuenta]').first().click();await shot('R-redes2');
await p.reload();await p.waitForTimeout(200);as(await p.isVisible('text=Robert')&&Object.keys((await datos(p)).piezas).length===14,'todo sigue tras recargar');await go('archivos');await p.waitForTimeout(500);as(await p.locator('.lib article').count()===4&&await p.evaluate(()=>[...document.querySelectorAll('.lib img')].every(i=>i.naturalWidth)&&document.querySelector('.lib video').readyState>0),'archivos siguen tras recargar');
// Claudia
await p.click('.out');as(await p.isVisible('#fl'),'cierra sesion');await p.fill('#lu','claudia');await p.fill('#lp','prueba');await p.click('#fl button');as(await p.isVisible('text=Hola, Claudia'),'entra Claudia');
as(await p.locator('.side a[href="#equipo"]').count()===0,'Claudia no ve Equipo');await shot('C-inicio');
await p.evaluate(()=>location.hash='equipo');await p.waitForTimeout(80);as(await p.isVisible('text=solo para el administrador')&&!(await p.isVisible('table')),'Claudia bloqueada en Equipo');
await go('redes');as(await p.locator('text=/^Conectar$/').count()===0,'Claudia no conecta redes');await shot('C-redes');
await go('empresas');as(await p.locator('[data-a=nuevaE]').count()===0,'Claudia no agrega empresas');await p.click('.act:has-text("Fly")');as(await p.locator('[data-a=guardaE]').count()===0&&await p.getAttribute('#e-que','readonly')!==null,'ficha solo lectura');
await go('cronograma');await p.click('text=Siguiente').catch(()=>{});as(await p.locator('[data-a=quitaEj],[data-v=ej]').count()===0,'Claudia no quita ejemplos');
await go('crear');await p.setInputFiles('#fb','t/foto1.jpg');await p.waitForTimeout(300);await p.fill('#d-titulo','De Claudia');await p.fill('#d-fecha','2027-01-20');await p.click('[data-a=programar]');await p.waitForTimeout(100);as(await p.isVisible('.ev:has-text("De Claudia")'),'Claudia programa');
// movil
await p.setViewportSize({width:390,height:844});for(const r of rutas.slice(0,9)){await p.evaluate(h=>location.hash=h,r);await p.waitForTimeout(80);const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)console.log('MAL ancho',r,w);await shot('M-'+r)}
await p.click('[data-a=menu]');await shot('M-menu',false);await p.click('.out');await shot('M-login');
await b.close()})()
