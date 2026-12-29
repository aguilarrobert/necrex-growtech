# Nex CLOSER

CRM de ventas con WhatsApp, de NECREX TECH. Esta es la base: login, empresas separadas, leads, embudo, actividades, dashboard, métricas y la conexión con la API de WhatsApp.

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

    CORREO_INICIAL="admin@necrex.local"
    CLAVE_INICIAL="una-clave-de-prueba"
    CLAVE_CIFRADO="otra-clave"
    WHATSAPP_VERIFY_TOKEN="verifica-prueba"
    WHATSAPP_APP_SECRET="secreto-prueba"
    GRAPH_URL="http://127.0.0.1:9912"

Con el servidor recién creado: `node pruebas/servidor.mjs http://localhost:8787 una-clave-de-prueba`. La prueba usa un Meta de mentira.

## Publicar

GitHub Actions prueba y publica (`.github/workflows/nex-closer.yml`). No se usa la conexión directa de Cloudflare con GitHub porque ese GitHub ya está conectado a la cuenta de Cloudflare de Fly, y Cloudflare pide que cada GitHub apunte a una sola cuenta.

1. En la cuenta NECREX de Cloudflare: abrir Workers & Pages una vez, para que se cree la dirección `workers.dev`, copiar el Account ID y crear una clave de API con el permiso "Edit Cloudflare Workers", solo para esa cuenta.
2. En GitHub, Settings, Secrets and variables, Actions: guardar `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_API_TOKEN`. Luego, en Actions, "Publicar Nex CLOSER", Run workflow.
3. Al terminar, en Cloudflare, dentro de `nex-closer`, Settings, Variables and Secrets, agregar como tipo Secret:
   - `CORREO_INICIAL`: correo del primer administrador.
   - `CLAVE_INICIAL`: su contraseña. Cambiarla sirve para recuperar el acceso.
   - Para WhatsApp, `CLAVE_CIFRADO`: texto largo al azar que protege las claves de los números. Si se pierde, hay que volver a conectarlos.
   - Para WhatsApp, `WHATSAPP_APP_SECRET`: el "App secret" de la aplicación de Meta.
   - Para WhatsApp, `WHATSAPP_VERIFY_TOKEN`: texto inventado que se repite en la configuración del webhook.

Cada cambio de `nex-closer/` que se sube a la rama se prueba y se publica solo. Antes de tener clientes reales conviene separar una rama de pruebas y otra de producción.

### Cambiar de dominio

Los datos pertenecen a la cuenta de Cloudflare y al proyecto, no al dominio. Al agregar otro dominio se conservan; solo hay que entrar de nuevo y actualizar la dirección del webhook en Meta. Pasar el proyecto a otra cuenta de Cloudflare sí deja los datos atrás: habría que copiarlos, y esa herramienta no existe todavía.

## Conectar WhatsApp

Meta solo entrega mensajes reales si la aplicación está publicada (Live). Para publicarla pide un icono y una política de privacidad: `https://TU-DOMINIO/privacidad`, y para el borrado de datos `https://TU-DOMINIO/privacidad#borrar`.

En la aplicación de Meta, configura el webhook `https://TU-DOMINIO/webhooks/whatsapp` y activa `messages` y `smb_message_echoes`. Luego, en Ajustes de Nex CLOSER, pega el identificador del número, el de la cuenta y la clave permanente.

## Lo que todavía no hace

Plantillas para escribir después de 24 horas, ver fotos y archivos (se anota que llegaron), respuestas con IA, carpetas de clientes, cobro del alquiler, recuperar la contraseña por correo y copias de seguridad descargables.
