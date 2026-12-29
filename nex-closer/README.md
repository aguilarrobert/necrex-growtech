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

## Asistente automático

`src/nucleo/asistente.js`. Reglas fijas, sin inteligencia artificial y sin costo por mensaje aparte del de Meta. Viene apagado; el administrador lo enciende en Ajustes.

- Contesta solo a clientes sin asesor a los que nadie del equipo ha escrito. En los demás chats se puede activar a mano, y el chat explica por qué está callado. Saluda, pide los datos que falten y deja el lead en la etapa de cotizar, con aviso en Inicio.
- Se calla cuando alguien del equipo escribe (desde Nex CLOSER o desde el celular), cuando el cliente pide una persona, manda audio o fotos, o no se le entiende dos veces.
- No da precios, no confirma disponibilidad y no promete visas.
- La cotización la manda una persona desde el lead: por mensaje o con un PDF ya hecho. El PDF pasa a WhatsApp y Nex CLOSER no guarda copia.
- `pruebas/lector-cabina.mjs` es una copia del lector de la cabina de Fly & Explore: comprueba que los detalles del lead se puedan pegar allá.

### Conversar con IA

`src/nucleo/conversa.js` arma lo que se pide y revisa lo que contesta; `src/ia.js` llama a Claude Haiku 5.5. Se enciende en Ajustes, "Cómo contesta", y necesita el secreto `ANTHROPIC_API_KEY` en Cloudflare. Sin clave, sin saldo, al llegar al tope del mes o si la IA falla, contestan las preguntas fijas con los datos que ya hay.

- Solo recibe el chat, los datos del viaje, "Lo que debe saber" y las respuestas aprobadas. Nunca los montos, las notas ni el teléfono del lead.
- Un filtro aparte del modelo detiene precios, promesas de visa, reservas confirmadas y enlaces que no estén en la información de la empresa.
- El tope es por empresa y por mes, y hay un máximo de 40 respuestas por cliente en 24 horas. El último mensaje puede pasarse del tope por una fracción de centavo.
- "Practicar" usa la IA real sin crear leads. "Enseñar" guarda la respuesta corregida, que se usa como ejemplo desde el siguiente mensaje. El modelo no se entrena.
- Espera 5 segundos antes de contestar, para juntar los mensajes seguidos (`IA_ESPERA`, en milisegundos).

## Probar

    npm install
    npm test              # reglas y métricas
    npm run demo          # arma la demostración en demo/salida

Para el servidor completo, crea `.dev.vars` (no se sube) y corre `npm run dev`:

    CORREO_INICIAL="admin@necrex.local"
    CLAVE_INICIAL="una-clave-de-prueba"
    ANTHROPIC_API_KEY="de-mentira"
    IA_URL="http://127.0.0.1:9912"
    IA_ESPERA="1200"
    CLAVE_CIFRADO="otra-clave"
    WHATSAPP_VERIFY_TOKEN="verifica-prueba"
    WHATSAPP_APP_SECRET="secreto-prueba"
    GRAPH_URL="http://127.0.0.1:9912"

Con el servidor recién creado: `node pruebas/servidor.mjs http://localhost:8787 una-clave-de-prueba`. La prueba usa un Meta de mentira.

## Publicar

Se publica desde el panel de Cloudflare, en la cuenta de Fly & Explore (decisión de Robert, 2026-12-28), como un proyecto aparte de la web. No hace falta instalar nada ni compartir claves.

1. En Cloudflare: Workers & Pages, Create application, GitHub, y elegir este repositorio (`necrex-growtech`). Rama: la principal, `claude/project-thread-qntwd4`.
2. Nombre del proyecto: `nex-closer` (debe ser igual al de `wrangler.jsonc`). Root directory: `nex-closer`. Build command: vacío. Deploy command: `npx wrangler deploy`.
3. Al terminar, en Cloudflare, dentro de `nex-closer`, Settings, Variables and Secrets, agregar como tipo Secret:
   - `CORREO_INICIAL`: correo del primer administrador.
   - `CLAVE_INICIAL`: su contraseña. Cambiarla sirve para recuperar el acceso.
   - Para WhatsApp, `CLAVE_CIFRADO`: texto largo al azar que protege las claves de los números. Si se pierde, hay que volver a conectarlos.
   - Para WhatsApp, `WHATSAPP_APP_SECRET`: el "App secret" de la aplicación de Meta.
   - Para WhatsApp, `WHATSAPP_VERIFY_TOKEN`: texto inventado que se repite en la configuración del webhook.

Cada cambio que se sube a la rama conectada se publica solo. Antes de tener clientes reales conviene separar una rama de pruebas y otra de producción.

### Cambiar de dominio

Los datos pertenecen a la cuenta de Cloudflare y al proyecto, no al dominio. Al agregar otro dominio se conservan; solo hay que entrar de nuevo y actualizar la dirección del webhook en Meta. Pasar el proyecto a otra cuenta de Cloudflare sí deja los datos atrás: habría que copiarlos, y esa herramienta no existe todavía.

## Conectar WhatsApp

Meta solo entrega mensajes reales si la aplicación está publicada (Live). Para publicarla pide un icono y una política de privacidad: `https://TU-DOMINIO/privacidad`, y para el borrado de datos `https://TU-DOMINIO/privacidad#borrar`.

En la aplicación de Meta, configura el webhook `https://TU-DOMINIO/webhooks/whatsapp` y activa `messages` y `smb_message_echoes`. Luego, en Ajustes de Nex CLOSER, pega el identificador del número, el de la cuenta y la clave permanente.

## Lo que todavía no hace

Plantillas para escribir después de 24 horas, ver fotos y archivos (se anota que llegaron), carpetas de clientes, cobro del alquiler, recuperar la contraseña por correo y copias de seguridad descargables.
