# Web de NECREX (vista previa)

Sitio en HTML, CSS y JavaScript, sin paso de compilación. Todo lo público está en `public/`.

- Verla en la computadora: `npx wrangler dev` dentro de `web/`.
- Cloudflare: proyecto `necrex`, carpeta raíz `web`, sin comando de compilación, despliegue `npx wrangler deploy`.
- No aparece en Google a propósito: etiqueta `noindex` en `index.html` y cabecera en `public/_headers`. Quitar ambas al lanzar la web definitiva.
- La página muestra los accesos compartidos de la demo de Easyware. Si cambian, se actualizan en `public/index.html` y `public/necrex.js`.

## Privacidad y términos

Los textos están en `legal/privacidad.md` y `legal/terminos.md`. Los datos de la empresa van en `legal/datos.json`.

- `python3 legal/construir.py` arma `public/privacidad.html` y `public/terminos.html`. Se niega si falta algún dato, para no publicar textos incompletos.
- `python3 legal/construir.py --borrador /tmp/legal` los arma con lo pendiente marcado.
- Esta rama no se une a la de la web hasta que Robert apruebe los textos y existan esas dos páginas: el pie de la portada ya las enlaza.
