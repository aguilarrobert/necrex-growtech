/* LA CENTRAL: quién puede entrar, a qué empresas pertenece y qué número de WhatsApp es de cada una.
   Los leads y los mensajes no están aquí: cada empresa tiene su propia base (empresa.js). */
import {DurableObject} from 'cloudflare:workers';
import {alAzar,huella,mismoTexto,resumir,verificar,NADIE} from './seguridad.js';
const H=36e5,SESION=12*H,BLOQUEO=15*6e4;
export class Central extends DurableObject{
  constructor(ctx,env){
    super(ctx,env);const s=ctx.storage.sql;this.sql=(q,...p)=>s.exec(q,...p).toArray();
    s.exec(`
      CREATE TABLE IF NOT EXISTS usuarios(id INTEGER PRIMARY KEY AUTOINCREMENT,correo TEXT UNIQUE NOT NULL,nombre TEXT NOT NULL,clave TEXT NOT NULL,semilla TEXT,plataforma INTEGER NOT NULL DEFAULT 0,temporal INTEGER NOT NULL DEFAULT 0,creado INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS empresas(id TEXT PRIMARY KEY,nombre TEXT NOT NULL,activa INTEGER NOT NULL DEFAULT 1,creado INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS miembros(usuario INTEGER NOT NULL,empresa TEXT NOT NULL,rol TEXT NOT NULL,montos TEXT NOT NULL DEFAULT 'propios',activo INTEGER NOT NULL DEFAULT 1,PRIMARY KEY(usuario,empresa));
      CREATE TABLE IF NOT EXISTS sesiones(huella TEXT PRIMARY KEY,usuario INTEGER NOT NULL,empresa TEXT NOT NULL,vence INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS whatsapp(numero TEXT PRIMARY KEY,empresa TEXT UNIQUE NOT NULL,cuenta TEXT NOT NULL,clave TEXT NOT NULL,visible TEXT NOT NULL,nombre TEXT NOT NULL,desde INTEGER NOT NULL,ultimo INTEGER);
      CREATE TABLE IF NOT EXISTS avisos(empresa TEXT NOT NULL,clase TEXT NOT NULL,veces INTEGER NOT NULL,ultimo INTEGER NOT NULL,detalle TEXT NOT NULL,PRIMARY KEY(empresa,clase));
      CREATE TABLE IF NOT EXISTS intentos(llave TEXT NOT NULL,cuando INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS intentos_llave ON intentos(llave,cuando);`);
  }
  uno(q,...p){return this.sql(q,...p)[0]||null}
  veces(k,ms){return this.uno('SELECT COUNT(*) n FROM intentos WHERE llave=? AND cuando>?',k,Date.now()-ms).n}
  anota(k){this.sql('INSERT INTO intentos VALUES(?,?)',k,Date.now())}

  /* ---------- entrar ---------- */
  async entrar(correo,clave,ip){
    const t=Date.now();this.sql('DELETE FROM intentos WHERE cuando<?',t-24*H);this.sql('DELETE FROM sesiones WHERE vence<?',t);
    const kU=`u:${correo}:${ip}`,kI='i:'+ip,kG='g:'+correo;
    if(this.veces(kU,BLOQUEO)>=5||this.veces(kI,H)>=20||this.veces(kG,H)>=60)return{error:'bloqueado'};
    /* se anota antes de verificar, para que intentos simultáneos no se salten el límite */
    this.anota(kU);this.anota(kI);this.anota(kG);
    const primero=String(this.env.CORREO_INICIAL||'').trim().toLowerCase(),sem=this.env.CLAVE_INICIAL||'';let u=this.uno('SELECT * FROM usuarios WHERE correo=?',correo),bien=false;
    if((!primero||!sem)&&!this.uno('SELECT 1 x FROM usuarios'))return{error:'sinActivar'};
    if(correo===primero&&sem&&(!u||!u.semilla||!(await verificar(sem,u.semilla)))){
      /* primera vez, o cambiaron el secreto CLAVE_INICIAL para recuperar el acceso */
      bien=await mismoTexto(clave,sem);if(bien){await this.estrena(primero,sem);u=this.uno('SELECT * FROM usuarios WHERE correo=?',correo)}
    }
    if(!bien)bien=(await verificar(clave,u?u.clave:NADIE))&&!!u;
    if(!bien)return{error:'incorrecto'};
    const m=this.empresasDe(u.id)[0];if(!m)return{error:'sinEmpresa'};
    this.sql('DELETE FROM intentos WHERE llave IN(?,?)',kU,kG);return{token:await this.abrir(u.id,m.id)};
  }
  async estrena(correo,clave){
    const g=await resumir(clave),u=this.uno('SELECT id FROM usuarios WHERE correo=?',correo);
    if(u){this.sql('UPDATE usuarios SET clave=?,semilla=?,temporal=0 WHERE id=?',g,g,u.id);this.sql('DELETE FROM sesiones WHERE usuario=?',u.id);return}
    const id=await this.nuevaEmpresa(this.env.EMPRESA_INICIAL||'Mi empresa',this.env.PLANTILLA_INICIAL);
    this.sql('INSERT INTO usuarios(correo,nombre,clave,semilla,plataforma,creado) VALUES(?,?,?,?,1,?)',correo,this.env.NOMBRE_INICIAL||correo,g,g,Date.now());
    this.sql("INSERT INTO miembros(usuario,empresa,rol) VALUES(?,?,'admin')",this.uno('SELECT id FROM usuarios WHERE correo=?',correo).id,id);
  }
  async abrir(usuario,empresa){const t=alAzar(32);this.sql('INSERT INTO sesiones VALUES(?,?,?,?)',await huella(t),usuario,empresa,Date.now()+SESION);return t}
  empresasDe(uid){return this.sql('SELECT e.id,e.nombre,m.rol,m.montos FROM miembros m JOIN empresas e ON e.id=m.empresa WHERE m.usuario=? AND m.activo=1 AND e.activa=1 ORDER BY e.creado',uid)}
  async sesion(token){
    if(!token)return null;const s=this.uno('SELECT * FROM sesiones WHERE huella=? AND vence>?',await huella(token),Date.now());if(!s)return null;
    const u=this.uno('SELECT id,correo,nombre,plataforma,temporal FROM usuarios WHERE id=?',s.usuario),E=this.empresasDe(s.usuario),e=E.find(x=>x.id===s.empresa)||E[0];if(!u||!e)return null;
    return{...u,plataforma:!!u.plataforma,temporal:!!u.temporal,rol:e.rol,montos:e.montos,empresa:e,empresas:E,equipo:this.sql('SELECT usuario FROM miembros WHERE empresa=? AND activo=1',e.id).map(x=>x.usuario)};
  }
  async salir(token){this.sql('DELETE FROM sesiones WHERE huella=?',await huella(token||''))}
  async cambiarEmpresa(token,uid,empresa){if(!this.empresasDe(uid).some(e=>e.id===empresa))return false;this.sql('UPDATE sesiones SET empresa=? WHERE huella=?',empresa,await huella(token));return true}
  async cambiarClave(uid,empresa,actual,nueva){
    const k='c:'+uid;if(this.veces(k,BLOQUEO)>=5)return{error:'bloqueado'};this.anota(k);
    if(!(await verificar(actual,this.uno('SELECT clave FROM usuarios WHERE id=?',uid).clave)))return{error:'incorrecto'};
    this.sql('UPDATE usuarios SET clave=?,temporal=0 WHERE id=?',await resumir(nueva),uid);this.sql('DELETE FROM sesiones WHERE usuario=?',uid);this.sql('DELETE FROM intentos WHERE llave=?',k);
    return{token:await this.abrir(uid,empresa)};
  }

  /* ---------- empresas (solo NECREX) ---------- */
  async nuevaEmpresa(nombre,plantilla){const id=alAzar(12);await this.env.EMPRESA.get(this.env.EMPRESA.idFromName(id)).preparar(plantilla);this.sql('INSERT INTO empresas(id,nombre,creado) VALUES(?,?,?)',id,nombre,Date.now());return id}
  empresas(){return this.sql('SELECT e.id,e.nombre,e.activa,e.creado,(SELECT COUNT(*) FROM miembros m WHERE m.empresa=e.id AND m.activo=1) usuarios,(SELECT visible FROM whatsapp w WHERE w.empresa=e.id) whatsapp FROM empresas e ORDER BY e.creado').map(e=>({...e,activa:!!e.activa}))}
  async crearEmpresa(nombre,plantilla,admin){
    if(this.uno('SELECT 1 x FROM empresas WHERE nombre=? COLLATE NOCASE',nombre))return{error:'empresaExiste'};
    const id=await this.nuevaEmpresa(nombre,plantilla);return this.sumar(id,{...admin,rol:'admin'});
  }
  activarEmpresa(id,si){this.sql('UPDATE empresas SET activa=? WHERE id=?',si?1:0,id)}

  /* ---------- equipo de una empresa ---------- */
  equipo(empresa){return this.sql('SELECT u.id,u.nombre,u.correo,m.rol,m.montos,m.activo FROM miembros m JOIN usuarios u ON u.id=m.usuario WHERE m.empresa=? ORDER BY u.id',empresa).map(u=>({...u,activo:!!u.activo}))}
  async sumar(empresa,{correo,nombre,clave,rol,montos='propios'}){
    const g=await resumir(clave);let u=this.uno('SELECT id FROM usuarios WHERE correo=?',correo);const ya=!!u;
    if(u&&this.uno('SELECT 1 x FROM miembros WHERE usuario=? AND empresa=?',u.id,empresa))return{error:'yaEsta'};
    if(!u){this.sql('INSERT INTO usuarios(correo,nombre,clave,temporal,creado) VALUES(?,?,?,1,?)',correo,nombre,g,Date.now());u=this.uno('SELECT id FROM usuarios WHERE correo=?',correo)}
    this.sql('INSERT INTO miembros(usuario,empresa,rol,montos) VALUES(?,?,?,?)',u.id,empresa,rol,montos);return{ok:true,ya};   // ya: conserva la contraseña que tenía
  }
  async cambiarMiembro(empresa,yo,uid,d){
    if(uid===yo||!this.uno('SELECT 1 x FROM miembros WHERE usuario=? AND empresa=?',uid,empresa))return{error:'permiso'};
    if(d.clave){
      /* quien también trabaja en otra empresa solo puede cambiar su contraseña por su cuenta */
      const u=this.uno('SELECT plataforma,(SELECT COUNT(*) FROM miembros WHERE usuario=usuarios.id) n FROM usuarios WHERE id=?',uid);if(u.plataforma||u.n>1)return{error:'claveAjena'};
      this.sql('UPDATE usuarios SET clave=?,temporal=1 WHERE id=?',await resumir(d.clave),uid);this.sql('DELETE FROM sesiones WHERE usuario=?',uid);
    }
    if('activo'in d)this.sql('UPDATE miembros SET activo=? WHERE usuario=? AND empresa=?',d.activo?1:0,uid,empresa);
    if(d.montos)this.sql('UPDATE miembros SET montos=? WHERE usuario=? AND empresa=?',d.montos,uid,empresa);
    if(d.rol)this.sql('UPDATE miembros SET rol=? WHERE usuario=? AND empresa=?',d.rol,uid,empresa);return{ok:true};
  }

  /* ---------- WhatsApp ---------- */
  numeroDe(empresa){return this.uno('SELECT numero,cuenta,clave,visible,nombre,desde,ultimo FROM whatsapp WHERE empresa=?',empresa)}
  empresaDe(numero){const w=this.uno('SELECT w.empresa FROM whatsapp w JOIN empresas e ON e.id=w.empresa WHERE w.numero=? AND e.activa=1',numero);if(w)this.sql('UPDATE whatsapp SET ultimo=? WHERE numero=?',Date.now(),numero);return w&&w.empresa}
  /* qué ha mandado Meta: cuántas veces, cuándo y con qué error. Sin contenido de chats. empresa '' = no se supo de quién era */
  apunta(empresa,notas){for(const{clase,detalle='',n=1}of notas)this.sql('INSERT INTO avisos VALUES(?,?,?,?,?) ON CONFLICT(empresa,clase) DO UPDATE SET veces=veces+excluded.veces,ultimo=excluded.ultimo,detalle=excluded.detalle',empresa,clase,n,Date.now(),detalle)}
  avisosDe(empresa,plataforma){return this.sql("SELECT clase,veces,ultimo,detalle FROM avisos WHERE empresa=? OR (?=1 AND empresa='') ORDER BY ultimo DESC",empresa,plataforma?1:0)}
  ponerNumero(empresa,w){
    const o=this.uno('SELECT empresa FROM whatsapp WHERE numero=?',w.numero);if(o&&o.empresa!==empresa)return false;
    this.sql('DELETE FROM whatsapp WHERE empresa=?',empresa);this.sql('INSERT INTO whatsapp(numero,empresa,cuenta,clave,visible,nombre,desde) VALUES(?,?,?,?,?,?,?)',w.numero,empresa,w.cuenta,w.clave,w.visible,w.nombre,Date.now());return true;
  }
  quitarNumero(empresa){this.sql('DELETE FROM whatsapp WHERE empresa=?',empresa)}
}
