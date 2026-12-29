# Web de NECREX (vista previa)

Sitio en HTML, CSS y JavaScript, sin paso de compilación. Todo lo público está en `public/`.

- Verla en la computadora: `npx wrangler dev` dentro de `web/`.
- Cloudflare: proyecto `necrex`, carpeta raíz `web`, sin comando de compilación, despliegue `npx wrangler deploy`.
- No aparece en Google a propósito: etiqueta `noindex` en `index.html` y cabecera en `public/_headers`. Quitar ambas al lanzar la web definitiva.
- La página muestra los accesos compartidos de la demo de Easyware. Si cambian, se actualizan en `public/index.html` y `public/necrex.js`.
