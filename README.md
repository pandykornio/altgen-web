# AltGenStudio — Web

Sitio estático (HTML + CSS + JS puro) listo para Cloudflare Pages.

## Estructura

```
index.html          Página principal
css/styles.css      Estilos retro-terminal (paleta del launcher en :root)
js/config.js        Enlaces de descarga, Discord, redes y versión
js/main.js          Lógica: enlaces, noticias y modal
noticias.json       Noticias y eventos
assets/             Imágenes de noticias y assets del launcher (assets/launcher/)
_headers            Cabeceras para Cloudflare Pages
```

## Editar

- **Enlaces y versión:** `js/config.js`.
- **Noticias:** añade objetos a `noticias.json`:
  ```json
  {
    "fecha": "2026-12-24",
    "categoria": "Evento",
    "titulo": "Título",
    "imagen": "assets/noticias/mi-imagen.jpg",
    "resumen": "Texto corto para la tarjeta.",
    "contenido": "Texto completo. Párrafos separados por una línea en blanco.\n\n- Las líneas con guion se muestran como lista."
  }
  ```
  `imagen` y `contenido` son opcionales. Se ordenan solas por fecha (más reciente primero).
  Categorías con color propio: `Actualización` (verde), `Evento` (ámbar), `Aviso`/`Mantenimiento` (rojo); cualquier otra usa el verde salvia.

## Probar en local

`fetch()` no funciona abriendo el archivo con doble clic (`file://`); usa un servidor:

```
npx serve .
```

y abre la URL que indique (normalmente http://localhost:3000).

## Desplegar en Cloudflare Pages

Workers & Pages → Create → Pages → Connect to Git → elige el repo.
- Framework preset: **None**
- Build command: *(vacío)*
- Build output directory: `/`
