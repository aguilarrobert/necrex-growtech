/* Única puerta entre la pantalla y el servidor. La demostración la cambia por una que corre en el navegador. */
export const DEMO=false;
export async function api(ruta,metodo='GET',cuerpo){
  let r,j={};
  try{r=await fetch('/api/'+ruta,{method:metodo,headers:cuerpo&&!(cuerpo instanceof FormData)?{'Content-Type':'application/json'}:{},body:cuerpo instanceof FormData?cuerpo:cuerpo?JSON.stringify(cuerpo):undefined});j=await r.json()}catch{throw{error:'red'}}
  if(!r.ok)throw{error:'interno',...j};return j;
}
