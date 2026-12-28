/* Contraseñas, sesiones y cifrado. Todo con lo que ya trae Cloudflare, sin librerías. */
const ENC=new TextEncoder(),DEC=new TextDecoder(),VUELTAS=100000;          // máximo que permite Cloudflare para PBKDF2
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const azar=n=>crypto.getRandomValues(new Uint8Array(n));
export const alAzar=n=>b64(azar(n)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export const huella=async s=>b64(await crypto.subtle.digest('SHA-256',ENC.encode(s)));
/* compara sin revelar por el tiempo cuántos caracteres coinciden */
export const igual=(a,b)=>{let d=a.length^b.length;for(let i=0;i<a.length;i++)d|=a[i]^b[i%b.length];return d===0};
export const mismoTexto=async(a,b)=>igual(de64(await huella(a)),de64(await huella(b)));

async function derivar(clave,sal,n){const k=await crypto.subtle.importKey('raw',ENC.encode(clave),'PBKDF2',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:sal,iterations:n},k,256))}
export const resumir=async clave=>{const s=azar(16);return`${VUELTAS}$${b64(s)}$${b64(await derivar(clave,s,VUELTAS))}`};
export const verificar=async(clave,g)=>{const[n,s,h]=g.split('$');return igual(await derivar(clave,de64(s),+n),de64(h))};
export const NADIE=`${VUELTAS}$${b64(new Uint8Array(16))}$${b64(new Uint8Array(32))}`;   // para tardar lo mismo si el usuario no existe

const llave=async secreto=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',ENC.encode(secreto)),'AES-GCM',false,['encrypt','decrypt']);
export async function cifrar(t,secreto){const iv=azar(12);return b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await llave(secreto),ENC.encode(t)))}
export async function descifrar(t,secreto){const[iv,d]=t.split('.');return DEC.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:de64(iv)},await llave(secreto),de64(d)))}

/* firma con la que Meta demuestra que el aviso es suyo */
export async function firmaValida(cuerpo,cabecera,secreto){
  const m=/^sha256=([0-9a-f]{64})$/.exec(cabecera||'');if(!m)return false;
  const k=await crypto.subtle.importKey('raw',ENC.encode(secreto),{name:'HMAC',hash:'SHA-256'},false,['sign']),f=new Uint8Array(await crypto.subtle.sign('HMAC',k,cuerpo));
  return igual(f,Uint8Array.from(m[1].match(/../g),x=>parseInt(x,16)));
}
