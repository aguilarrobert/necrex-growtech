# Panel de NECREX GROWTH (prototipo)

Login y panel para subir contenido y programarlo por mes. Es un prototipo para revisar y mejorar, **no está listo para uso real**.

- Página publicada: `/growth/` en la web de NECREX.
- Usuarios de prueba: `Robert` (administrador) y `Claudia` (solo Growth). Contraseña: `prueba`.

## Archivos

| Archivo | Qué es |
|---|---|
| `src.html` | Toda la página: estilos, pantallas y lógica, sin librerías |
| `growth.svg`, `dibujos.json` | Logo, iconos del manual y dibujos de ejemplo |
| `ejemplos.json` | Empresas y publicaciones de ejemplo |
| `build.py` | Junta todo en `../web/public/growth/index.html` |
| `pruebas/panel.cjs` | Prueba el recorrido con los dos usuarios, en computadora y celular |

Edita `src.html`, corre `python3 build.py` y no toques a mano el archivo generado.
Para probar: `cd web/public && python3 -m http.server 8123` y abre `http://localhost:8123/growth/`.

## Qué es simulación

- **El login no protege nada.** Usuarios, contraseña y permisos están en el código de la página.
- **Los datos quedan en el navegador** (IndexedDB). Robert y Claudia no ven lo mismo si usan computadoras distintas.
- **Ninguna red está conectada.** Nada se publica solo.
- Chats con IA y Campañas son pantallas en espera, pedidas así.
- Los resultados de redes en Métricas son inventados y están marcados como ejemplo.

## Qué falta para la versión real

1. Servidor con usuarios, contraseñas cifradas y sesión. Los permisos se revisan en el servidor.
2. Base de datos y almacén de archivos compartidos. La función `abrir()` usa dos objetos, `db` (`collection().onSnapshot`, `doc().set`, `doc().delete`) y `assets` (`upload`, `delete`): basta con reemplazarlos por llamadas al servidor.
3. Un proceso programado que publique a la hora indicada.
4. Conexión con Meta (OAuth, permisos de publicación y revisión de la aplicación).

## Límites de las redes, revisados el 30 de diciembre de 2026

- **Instagram**: su API publica posts, carruseles, reels e historias, pero no describe una función para programar; el servidor tiene que enviarlo a la hora. Imágenes solo en JPEG. [Documentación](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- **Facebook**: programa publicaciones de página entre 10 minutos y 30 días. [Documentación](https://developers.facebook.com/docs/pages-api/posts)
- **TikTok**: no acepta sistemas internos para cuentas propias, y sin su aprobación todo sale en privado. [Reglas](https://developers.tiktok.com/docs/en/content-sharing-guidelines)
- **WhatsApp**: no encontramos una función oficial para subir estados.

## Ramas

- `claude/project-thread-akrml1` publica la web en Cloudflare con cada push. Trabaja en otra rama y abre un pull request.
- `claude/project-thread-qntwd4` es Nex CLOSER en producción. La carpeta `nex-closer/` de `main` puede estar atrasada.
- `main` es la copia para revisar; no publica nada.
