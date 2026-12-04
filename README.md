# Los Cacaos · Ecoturismo

Sitio estático para explorar ríos y rutas de Los Cacaos, San Cristóbal, con directorios de hospedajes y comida.

## Publicación

El sitio se publica desde la rama `main` con GitHub Pages. No requiere build: abre `index.html` directamente.

## Edición

- Añade o modifica balnearios en `rivers.json` (coordenadas `[latitud, longitud]`, fotos, dificultad, acceso y duración).
- `app.js` consume ese archivo para el mapa, la lista y las fichas. Sustituye `GUIDE_WHATSAPP` por el número verificado del guía en formato internacional, solo dígitos.
- Hospedajes y comedores de ejemplo están definidos en `app.js`; precios, fotos y negocios de muestra son ilustrativos y deben confirmarse antes de usarlos como información comercial real.
- Las coordenadas de la demo son orientativas. Confirma con guías y comunidades las ubicaciones y rutas antes de anunciar visitas.

## Tecnologías

HTML, CSS, JavaScript, Leaflet, OpenStreetMap y teselas CARTO Voyager. Tailwind CSS se carga desde CDN.
