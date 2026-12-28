# Nex CLOSER, CRM con chats de NEXCRA TECH

Versión de prueba para Fly & Explore. Funciona en el navegador con clientes inventados y **no está conectada a WhatsApp**.

- `crm/nucleo.js`: reglas (etiquetas, etapas, pendientes, resultados, pedido a la IA). No depende de la pantalla.
- `crm/empresa/fly.js`: todo lo propio del negocio. Para otro negocio se cambia esta carpeta y `crm/marca`.
- `crm/app.js`, `crm/estilo.css`: pantallas.
- `crm/cabina/`: copia sin cambios de `lector.js` y `aeropuertos.js` de la cabina de Fly & Explore.
- `pruebas/`: `npm test`.

Para abrirlo: `cd crm && python3 -m http.server 8000`.

Cargos internos, utilidad, comisión y cuentas bancarias no van en este código ni en el texto que recibe la IA.
