# SiCiLIA — Landing para GitHub Pages

Landing page estática y responsive para la startup de desarrollo de software con IA: SiCiLIA. Incluye diseño moderno, casos de éxito, proceso de trabajo y un CTA de contacto.

## Estructura

- `index.html` — página principal
- `proyecto-erp.html` / `proyecto-crm.html` — páginas de detalle de cada producto
- `assets/css/styles.css` — estilos
- `assets/js/main.js` — interacción (menú móvil, carrusel, modal de resumen, formulario, lightbox con zoom)
- `assets/js/particles.js` — partículas del hero (canvas)
- `assets/img/brand/` — logo, favicon y logo de Polo IT
- `assets/img/clients/` — logos de clientes
- `assets/img/projects/` — portadas de casos de éxito
- `assets/img/erp/` y `assets/img/crm/` — capturas de las páginas de detalle
- `.github/workflows/pages.yml` — deploy automático a GitHub Pages

## Cómo desplegar en GitHub Pages

1) Haz push de la rama `main` a GitHub.
2) En tu repositorio, ve a Settings → Pages.
3) En "Build and deployment", selecciona "GitHub Actions" como Source.
4) Guarda. El workflow `pages.yml` publicará el sitio automáticamente en cada push a `main`.

La URL final tendrá la forma:
- Usuario/organización: `https://<tu-usuario>.github.io/lading/`
- Organización con custom domain: configura tu dominio en Settings → Pages (opcional).

## Personalización rápida

- Texto y secciones: edita `index.html`.
- Paleta/estilos: ajusta variables CSS en `assets/css/styles.css`.
- Imágenes: reemplaza los archivos en `assets/img/` (conserva los nombres o actualiza las rutas en los HTML).
- Contacto: el formulario usa Web3Forms (`WEB3FORMS_KEY` en `main.js`) con fallback a `mailto:`.

## Previsualización local (opcional)

Para ver la landing en `http://localhost:8000`:

```zsh
# Desde la carpeta del proyecto
python3 -m http.server 8000
```

Luego abre `http://localhost:8000` en tu navegador y navega a `index.html` si no aparece automáticamente.

## Notas

- El sitio es 100% estático.
- No usa framework ni bundler: HTML + CSS + JS vanilla.
- © SiCiLIA. Todos los derechos reservados.
