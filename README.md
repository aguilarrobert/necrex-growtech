# NECREX

- [`nex-closer/`](nex-closer/README.md): Nex CLOSER, el CRM de ventas con WhatsApp.
- [`web/`](web/README.md): la web de NECREX.
- [`growth-panel/`](growth-panel/README.md): login y panel de NECREX GROWTH (prototipo). Se ve en `/growth/` de la web.
- `crm/`: primer prototipo para Fly & Explore, solo en el navegador. Queda como referencia.

## Prototipo `crm/`

Versión de prueba para Fly & Explore. Funciona en el navegador con clientes inventados y **no está conectada a WhatsApp**.

- `crm/nucleo.js`: reglas (etiquetas, etapas, pendientes, resultados, pedido a la IA). No depende de la pantalla.
- `crm/empresa/fly.js`: todo lo propio del negocio. Para otro negocio se cambia esta carpeta y `crm/marca`.
- `crm/app.js`, `crm/estilo.css`: pantallas.
- `crm/cabina/`: copia sin cambios de `lector.js` y `aeropuertos.js` de la cabina de Fly & Explore.
- `pruebas/`: `npm test`.

Para abrirlo: `cd crm && python3 -m http.server 8000`.

Cargos internos, utilidad, comisión y cuentas bancarias no van en este código ni en el texto que recibe la IA.
