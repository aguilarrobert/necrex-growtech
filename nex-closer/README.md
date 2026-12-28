# Nex CLOSER

CRM de ventas con WhatsApp, de NEXCRA TECH. Esta es la base: login, empresas separadas, leads, embudo, actividades, dashboard, métricas y la conexión con la API de WhatsApp.

## Cómo está hecho

Corre en Cloudflare, sin servidor propio.

| Archivo | Qué hace |
|---|---|
| `src/index.js` | Recibe cada pedido, revisa la sesión y los permisos |
| `src/central.js` | Usuarios, sesiones, empresas y a quién pertenece cada número de WhatsApp |
| `src/empresa.js` | La base de datos de una empresa. Cada empresa tiene la suya, aparte |
| `src/whatsapp.js` | Lee los avisos de Meta y envía mensajes |
| `src/nucleo/` | Leads, métricas y reglas. No depende de Cloudflare |
| `public/` | Pantallas |
| `demo/` | Demostración con clientes inventados, sin servidor |

La forma de los datos (leads, personas, etapas con probabilidad, orígenes, actividades y métricas comparadas) sigue la de [Krayin CRM](https://github.com/krayin/laravel-crm), de licencia MIT. El código es propio.

## Quién ve y quién escribe

- **Montos:** el administrador elige por persona, en Ajustes, si ve todo lo vendido, solo sus ventas o ningún monto. El servidor no envía los montos a quien no puede verlos. Los que alguien escriba dentro de un chat o una nota sí se leen.
- **Chats:** cada cliente tiene un asesor (`personas.asesor`) y solo esa persona le escribe. Si nadie lo atiende, el primero que contesta se lo queda. El administrador lee todos los chats, pero para escribir en uno ajeno primero lo toma.
- Estas reglas valen dentro de Nex CLOSER. Quien use la aplicación WhatsApp Business del mismo número puede escribir a cualquiera.

## Probar

    npm install
    npm test              # reglas y métricas
    npm run demo          # arma la demostración en demo/salida

Para el servidor completo, crea `.dev.vars` (no se sube) y corre `npm run dev`:

    CLAVE_INICIAL="una-clave-de-prueba"
    CLAVE_CIFRADO="otra-clave"
    WHATSAPP_VERIFY_TOKEN="verifica-prueba"
    WHATSAPP_APP_SECRET="secreto-prueba"
    GRAPH_URL="http://127.0.0.1:9912"

Con el servidor recién creado: `node pruebas/servidor.mjs http://localhost:8787 una-clave-de-prueba`. La prueba usa un Meta de mentira.

## Publicar

1. En `wrangler.jsonc`, cambia `CORREO_INICIAL` por el correo con el que entrará el primer administrador.
2. Guarda los secretos con `npx wrangler secret put NOMBRE`:
   - `CLAVE_INICIAL`: contraseña del primer administrador. Cambiarla sirve para recuperar el acceso.
   - `CLAVE_CIFRADO`: texto largo al azar que protege las claves de WhatsApp. Si se pierde, hay que volver a conectar los números.
   - `WHATSAPP_APP_SECRET`: el "App secret" de la aplicación de Meta.
   - `WHATSAPP_VERIFY_TOKEN`: texto que inventas y repites en la configuración del webhook.
3. `npx wrangler deploy`.

## Conectar WhatsApp

En la aplicación de Meta, configura el webhook `https://TU-DOMINIO/webhooks/whatsapp` y activa `messages` y `smb_message_echoes`. Luego, en Ajustes de Nex CLOSER, pega el identificador del número, el de la cuenta y la clave permanente.

## Lo que todavía no hace

Plantillas para escribir después de 24 horas, ver fotos y archivos (se anota que llegaron), respuestas con IA, carpetas de clientes, cobro del alquiler, recuperar la contraseña por correo y copias de seguridad descargables.
