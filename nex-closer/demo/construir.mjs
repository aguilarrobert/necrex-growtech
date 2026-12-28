/* Arma la demostración en demo/salida: las pantallas reales más la base de datos corriendo en el navegador (sql.js). */
import {cpSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
const R=new URL('..',import.meta.url).pathname,S=R+'demo/salida/';
rmSync(S,{recursive:true,force:true});mkdirSync(S);cpSync(R+'public',S,{recursive:true});cpSync(R+'src/nucleo',S+'nucleo',{recursive:true});cpSync(R+'demo/api.js',S+'api.js');
for(const f of['sql-wasm.js','sql-wasm.wasm'])cpSync(R+'node_modules/sql.js/dist/'+f,S+f);
writeFileSync(S+'index.html',readFileSync(R+'public/index.html','utf8')
  .replace('</title>','</title>\n<meta name="claude:search" content="Nex CLOSER, demostración de un CRM de ventas con WhatsApp. Se entra con una cuenta de ejemplo y se ven pendientes, embudo, tablero de leads, conversaciones, métricas y ajustes, todo con clientes inventados. Fondo negro con violeta, parecido a un CRM de tablero.">')
  .replace('<script type="module"','<script src="sql-wasm.js"></script>\n<script type="module"'));
console.log('Lista en demo/salida');
