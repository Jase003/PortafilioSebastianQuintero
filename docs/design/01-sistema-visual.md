# 01 · Sistema visual

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `diseno` · **Estado:** propuesto (validación de `lead` y `qa`)
**Base vinculante:** `docs/requirements/01-vision.md` … `05-preguntas.md`, `docs/architecture/01-stack.md`, `02-modelo-datos.md`, `03-contratos-api.md`, `04-adrs.md` (ADR-009, ADR-013, ADR-014), `05-plan-implementacion.md` (H0–H7) y la paleta del `README.md` (R-04, D-10).

---

## 1. Cómo leer este paquete

| # | Artefacto | Contenido |
|---|---|---|
| 01 | `01-sistema-visual.md` | Principios, color con contrastes medidos, tipografía, espaciado, layout, radios, sombras, iconografía, imágenes, movimiento, estados, tema, acento, impresión |
| 02 | `tokens.json` | Tokens canónicos en JSON (14 colores obligatorios + derivados documentados, tipografía, espaciado, radios, sombras, z-index, breakpoints, movimiento, tabla de contrastes) |
| 03 | `03-paginas-y-componentes.md` | Sitemap, flujos, especificación de las 7 rutas del MVP + 404 + gracias, inventario de componentes y estados |
| 04 | `04-formulario-y-estados.md` | Especificación del formulario de contacto alineada al contrato del API y microcopy por código de error |
| 05 | `05-accesibilidad.md` | Checklist WCAG 2.2 AA verificable, mapeado a NFR-02 |
| 06 | `06-handoff-frontend.md` | Mapeo a Tailwind 4, estructura de componentes, tema sin FOUC y criterios de "listo" |

**Nota de nomenclatura:** la lista de entregables numera el JSON como "02-tokens.json"; se publica como `docs/design/tokens.json` porque así lo exige literalmente la restricción de color del encargo y porque la arquitectura ya contempla un único artefacto de tokens (`src/styles/tokens.css`). **No se duplica**: un solo archivo, una sola verdad. Si el `lead` prefiere el nombre numerado, es un renombrado de una línea.

**Regla de autoridad:** si este documento y `tokens.json` difieren, manda `tokens.json` en valores y este documento en intención de uso. Cualquier hex, tamaño o duración que no esté en `tokens.json` **no existe** para el frontend.

---

## 2. Principios de diseño

1. **Evidencia antes que adorno.** Cada elemento visual justifica una decisión de quien lee: entender el perfil, verificar trabajo o contactar. Lo que no aporta a esas tres tareas se elimina.
2. **Sobrio, técnico, editorial.** Superficie neutra, tipografía como protagonista, líneas finas, cero decoración gratuita. El sitio debe leerse como un documento de ingeniería bien compuesto, no como una landing comercial.
3. **La jerarquía se construye con espacio, escala y peso, no con color.** El color fuerte se reserva para la acción y el foco. Si una pantalla tiene tres acentos rojos, está mal jerarquizada.
4. **Un rojo, escaso.** `#880000` (y sus variantes oficiales) aparece solo en la acción primaria, el foco, los enlaces y detalles mínimos. Nunca como fondo de superficies grandes ni como color de párrafo.
5. **Accesibilidad estructural, no correctiva.** Landmarks, orden de foco, contraste y objetivos táctiles se deciden antes de dibujar (ADR-009, NFR-02). El diseño no puede aprobar nada que falle 4,5:1.
6. **Contenido real o marca explícita.** Ningún texto de relleno: lo que falte va como `[PENDIENTE]` (OB-02). El diseño contempla el espacio y el estado de "sin contenido" en lugar de inventarlo.
7. **Rendimiento como decisión visual.** Una familia tipográfica, imágenes con proporción fija, sin carruseles, sin sombras profundas, sin animaciones de entrada. El LCP es texto (NFR-01).
8. **Densidad legible.** Márgenes generosos en desktop, pero sin desperdiciar la primera pantalla en móvil: el mensaje y las dos acciones caben en 360×640 sin scroll.

---

## 3. Color

### 3.1 Paleta canónica (obligatoria, sin reinterpretación)

Los 7 nombres semánticos se repiten en ambos temas con exactamente estos valores. No se renombran, no se interpola ni se aclaran.

**Modo claro (por defecto, `:root`)**

| Variable | Hex | Rol | Uso permitido | Uso prohibido |
|---|---|---|---|---|
| `--bg-primary` | `#FFFFFF` | Fondo base | Página, cabecera, relleno de botones secundarios, campos | — |
| `--bg-surface` | `#F8F9FA` | Superficie secundaria | Bloques de prueba de oficio, pie, placeholders de imagen, bloques de código, campos de formulario | Texto sobre texto; fondo de grandes secciones consecutivas (rompe el ritmo) |
| `--border-subtle` | `#E4E4E7` | Separador decorativo | Bordes de tarjeta, separadores, borde de cabecera y pie, borde de campos en reposo **no interactivo** | Borde de un control interactivo (1,27:1, falla 3:1); único indicador de estado |
| `--accent-primary` | `#880000` | Acento sólido | Relleno del botón primario y del chip activo, `::selection` | Texto sobre tema oscuro (1,93:1); bordes y subrayados; fondo de superficies grandes |
| `--accent-hover` | `#660000` | Acento sólido en hover | Relleno del botón primario en `:hover` | Color de texto en cualquier tema (solo relleno) |
| `--accent-text` | `#880000` | Acento legible como texto | Enlaces, texto de énfasis, iconos informativos, anillo de foco | Relleno de botón con texto (usar `--accent-primary`) |
| `--text-primary` | `#000000` | Texto principal | Títulos, cuerpo, etiquetas, valores | Sobre relleno de acento (2,05:1 → usar `--accent-on-strong`) |
| `--text-secondary` | `#52525B` | Texto secundario | Ayudas, metadatos, fechas, pies, texto atenuado | Texto de énfasis o de acción |

**Modo oscuro (`[data-theme="dark"]`)**

| Variable | Hex | Rol | Uso permitido | Uso prohibido |
|---|---|---|---|---|
| `--bg-primary` | `#0A0A0A` | Fondo base | Página, cabecera, relleno de botones secundarios | Texto |
| `--bg-surface` | `#141414` | Superficie secundaria | Bloques secundarios, pie, placeholders, código, campos | Superficies grandes contiguas |
| `--border-subtle` | `#262626` | Separador decorativo | Bordes de tarjeta, separadores, cabecera y pie | Borde de control interactivo (1,31:1) |
| `--accent-primary` | `#880000` | Relleno de acento | Fondo del botón primario y `::selection` (con texto blanco) | Texto (1,93:1), borde visible (1,93:1), icono suelto |
| `--accent-hover` | `#B30000` | Relleno de acento en hover | Fondo del botón primario en `:hover` con texto blanco (7,20:1) | Texto (2,75:1) |
| `--accent-text` | `#FF4D4D` | Acento legible como texto | Enlaces, énfasis, iconos, anillo de foco, borde de error | Relleno de superficies grandes |
| `--text-primary` | `#FFFFFF` | Texto principal | Títulos, cuerpo, etiquetas | Sobre `--bg-surface` con texto pequeño atenuado (usar `--text-secondary`) |
| `--text-secondary` | `#A3A3A3` | Texto secundario | Ayudas, metadatos, pies | Texto principal de párrafos largos |

### 3.2 Tokens derivados (solo cuatro, justificados por medición)

La paleta obligatoria no cubre dos necesidades reales: el texto sobre relleno de acento y el borde de controles interactivos. Se añaden **cuatro** tokens y nada más.

| Token | Claro | Oscuro | Motivo | Sin él |
|---|---|---|---|---|
| `--accent-on-strong` | `#FFFFFF` | `#FFFFFF` | Texto sobre `--accent-primary` / `--accent-hover` | `--text-primary` falla en claro (2,05:1) |
| `--border-strong` | `#8E8E93` | `#6B6B70` | Borde de campos, chips y separadores que **sí** comunican límite interactivo (SC 1.4.11) | `--border-subtle` falla 3:1 en ambos temas |
| `--focus-ring` | `#880000` | `#FF4D4D` | Anillo de foco con ≥3:1 contra el fondo adyacente | Alias semántico de `--accent-text`; se declara para que el foco no dependa del color de enlaces |
| `--overlay-scrim` | `rgba(0, 0, 0, 0.45)` | `rgba(0, 0, 0, 0.65)` | Velo tras el menú móvil y el `::backdrop` del diálogo | El panel flotante se confunde con el contenido |

Nada más se añade. No hay verdes, azules ni ámbar: **el estado de éxito se expresa con icono, texto y superficie neutra**, no con un color nuevo (ver §11).

### 3.3 Regla de escasez del acento

| Permitido | Prohibido |
|---|---|
| Relleno del botón primario (una sola acción primaria por pantalla) | Dos o más botones primarios en la misma sección |
| Anillo de foco en todos los elementos enfocables | Texto de párrafo o de listas largas |
| Enlaces (subrayados) | Fondo de secciones, tarjetas o el hero |
| Barra o borde de 2 px para el elemento activo (nav, chip, paso del proceso) | Iconos decorativos repetidos o "puntos" de color |
| Borde y texto de error | Degradados, sombras de color, `box-shadow` rojiza |
| `::selection` | Indicar estado **solo** con rojo |

Cuantificación operativa: máximo **un** relleno `--accent-primary` por bloque visible de 1000 px de alto, y máximo **tres** elementos con `--accent-text` (enlace, icono o subrayado) por sección.

### 3.4 Contrastes calculados (WCAG 2.2 AA)

Ratios calculados con la fórmula de luminancia relativa de WCAG 2.2 (sRGB, sin transparencias). Requisito: **4,5:1** texto normal, **3:1** texto grande (≥24 px o ≥18,66 px en negrita), **UI/foco 3:1** (SC 1.4.11), sin excepciones por tema.

**Modo claro**

| # | Primer plano | Fondo | Ratio | Mínimo | Resultado | Uso |
|---|---|---|---|---|---|---|
| C1 | `--text-primary` `#000000` | `--bg-primary` `#FFFFFF` | **21,00:1** | 4,5 | Cumple | Todo el texto principal |
| C2 | `--text-secondary` `#52525B` | `--bg-primary` `#FFFFFF` | **7,73:1** | 4,5 | Cumple | Metadatos, ayudas |
| C3 | `--text-secondary` `#52525B` | `--bg-surface` `#F8F9FA` | **7,33:1** | 4,5 | Cumple | Texto secundario sobre bloques |
| C4 | `--accent-text` `#880000` | `--bg-primary` `#FFFFFF` | **10,26:1** | 4,5 | Cumple | Enlaces, énfasis |
| C5 | `--accent-text` `#880000` | `--bg-surface` `#F8F9FA` | **9,73:1** | 4,5 | Cumple | Enlaces dentro de bloques |
| C6 | `--accent-on-strong` `#FFFFFF` | `--accent-primary` `#880000` | **10,26:1** | 4,5 | Cumple | Botón primario |
| C7 | `--accent-on-strong` `#FFFFFF` | `--accent-hover` `#660000` | **13,42:1** | 4,5 | Cumple | Botón primario en hover |
| C8 | `--focus-ring` `#880000` | `--bg-primary` `#FFFFFF` | **10,26:1** | 3 | Cumple | Foco sobre página |
| C9 | `--focus-ring` `#880000` | `--bg-surface` `#F8F9FA` | **9,73:1** | 3 | Cumple | Foco sobre bloque |
| C10 | `--border-strong` `#8E8E93` | `--bg-primary` `#FFFFFF` | **3,26:1** | 3 | Cumple | Borde de campos |
| C11 | `--border-strong` `#8E8E93` | `--bg-surface` `#F8F9FA` | **3,09:1** | 3 | Cumple (ajustado) | Borde de campos sobre bloque |
| C12 | `--accent-primary` `#880000` | `--bg-primary` `#FFFFFF` | **10,26:1** | 3 | Cumple | Borde/relleno de acento |
| C13 | `--border-subtle` `#E4E4E7` | `--bg-primary` `#FFFFFF` | 1,27:1 | 3 | **No cumple** | Solo decorativo: separadores y bordes de tarjeta no interactiva |
| C14 | `--text-primary` `#000000` | `--accent-primary` `#880000` | 2,05:1 | 4,5 | **No cumple** | Prohibido: usar `--accent-on-strong` |

**Modo oscuro**

| # | Primer plano | Fondo | Ratio | Mínimo | Resultado | Uso |
|---|---|---|---|---|---|---|
| O1 | `--text-primary` `#FFFFFF` | `--bg-primary` `#0A0A0A` | **19,80:1** | 4,5 | Cumple | Todo el texto principal |
| O2 | `--text-secondary` `#A3A3A3` | `--bg-primary` `#0A0A0A` | **7,85:1** | 4,5 | Cumple | Metadatos, ayudas |
| O3 | `--text-secondary` `#A3A3A3` | `--bg-surface` `#141414` | **7,30:1** | 4,5 | Cumple | Texto secundario sobre bloques |
| O4 | `--accent-text` `#FF4D4D` | `--bg-primary` `#0A0A0A` | **6,05:1** | 4,5 | Cumple | Enlaces, énfasis |
| O5 | `--accent-text` `#FF4D4D` | `--bg-surface` `#141414` | **5,63:1** | 4,5 | Cumple | Enlaces y errores sobre bloques |
| O6 | `--accent-on-strong` `#FFFFFF` | `--accent-primary` `#880000` | **10,26:1** | 4,5 | Cumple | Botón primario |
| O7 | `--accent-on-strong` `#FFFFFF` | `--accent-hover` `#B30000` | **7,20:1** | 4,5 | Cumple | Botón primario en hover |
| O8 | `--focus-ring` `#FF4D4D` | `--bg-primary` `#0A0A0A` | **6,05:1** | 3 | Cumple | Foco sobre página |
| O9 | `--focus-ring` `#FF4D4D` | `--bg-surface` `#141414` | **5,63:1** | 3 | Cumple | Foco sobre bloque |
| O10 | `--border-strong` `#6B6B70` | `--bg-primary` `#0A0A0A` | **3,74:1** | 3 | Cumple | Borde de campos |
| O11 | `--border-strong` `#6B6B70` | `--bg-surface` `#141414` | **3,48:1** | 3 | Cumple | Borde de campos sobre bloque |
| O12 | `--border-subtle` `#262626` | `--bg-primary` `#0A0A0A` | 1,31:1 | 3 | **No cumple** | Solo decorativo |
| O13 | `--accent-primary` `#880000` | `--bg-primary` `#0A0A0A` | 1,93:1 | 3 | **No cumple** | Prohibido como borde, texto o icono en oscuro |
| O14 | `--accent-hover` `#B30000` como **texto** | `--bg-primary` `#0A0A0A` | 2,75:1 | 4,5 | **No cumple** | Prohibido como texto en oscuro |

**Conclusiones vinculantes de la medición**

1. `--accent-primary` es **relleno** en ambos temas; `--accent-text` es **texto** en ambos temas. En oscuro son obligatoriamente distintos y no intercambiables (O13).
2. El hover de botones usa `--accent-hover` como **fondo**; el hover de **enlaces** no cambia el color (O14), cambia el grosor y el desplazamiento del subrayado.
3. `--border-subtle` nunca delimita un control interactivo (C13, O12): para campos, chips, celdas y cualquier límite funcional se usa `--border-strong`.
4. Todo texto sobre relleno de acento usa `--accent-on-strong` (C14).
5. En oscuro, el borde de error usa `--accent-text` (5,63:1 sobre superficie), no `--accent-primary`.
6. El foco se dibuja **fuera** del elemento con `outline-offset: 2px`, de modo que su contraste se mide contra el fondo de la página (C8/C9, O8/O9) y no contra el relleno del propio botón.

### 3.5 Asignación de superficies

| Superficie | Fondo | Borde | Nota |
|---|---|---|---|
| Página | `--bg-primary` | — | Base de todas las rutas |
| Cabecera fija | `--bg-primary` | `--border-subtle` abajo | Opaco, sin desenfoque (rendimiento y contraste) |
| Pie | `--bg-surface` | `--border-subtle` arriba | Contiene la navegación secundaria y los enlaces profesionales |
| Bloque secundario (prueba de oficio, nota legal) | `--bg-surface` | `--border-subtle` | Máximo uno por pantalla |
| Tarjeta de proyecto/servicio | `--bg-primary` | `--border-subtle` | No interactiva como bloque; el enlace es el título (patrón stretched-link permitido) |
| Campo de formulario | `--bg-surface` | `--border-strong` | En reposo; en foco, anillo exterior |
| Placeholder de imagen | `--bg-surface` | `--border-subtle` | Con etiqueta de texto `[PENDIENTE]` si falta el activo |
| Bloque de código | `--bg-surface` | `--border-subtle` | Monoespaciada del sistema |
| Menú móvil (diálogo) | `--bg-primary` | `--border-subtle` | Velo `--overlay-scrim` |

### 3.6 Metadatos de color del navegador

- `theme-color` claro `#FFFFFF`, oscuro `#0A0A0A` (dos `<meta>` con `media="(prefers-color-scheme: …)"`; el toggle actualiza el valor activo).
- `color-scheme: light` en `:root` y `color-scheme: dark` en `[data-theme="dark"]`, para que controles nativos y barras de scroll se pinten coherentes.
- Favicon `favicon.svg` sobre `#0A0A0A` (funciona en pestañas claras y oscuras). Manifiesto `site.webmanifest` con `background_color: #FFFFFF` y `theme_color: #880000`.
- Selección de texto: fondo `--accent-primary` / color `--accent-on-strong` (10,26:1 en ambos temas).

---

## 4. Tipografía

### 4.1 Familia

**Una familia principal, autohospedada y variable: `Inter` (SIL OFL), eje `wght` 400–700, subconjunto `latin`, `woff2`.** Presupuesto: ≤ 60 KB (ADR-014). El subconjunto `latin` cubre todo el español (á é í ó ú ü ñ ¿ ¡ «» €).

| Decisión | Motivo |
|---|---|
| Inter y no una fuente "de moda" | Altura de x alta, cifras tabulares, licencia abierta, subset pequeño y legibilidad probada a 12 px y a 64 px |
| Una sola familia | Presupuesto de fuentes cerrado y coherencia; el carácter viene de la escala, el peso, el tracking negativo en titulares y el espacio |
| Monoespaciada del sistema para código | `ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace`; cero descarga |
| Sin fuente de titulación | Una serif para titulares añadiría 40–50 KB; el contraste editorial se logra con tamaño y tracking |

**Alternativa evaluada (no adoptada):** `IBM Plex Sans` + `IBM Plex Mono`. Es más técnica y con personalidad, pero exige una segunda familia para alinear el código y su altura de x menor penaliza a 12–13 px. Se reconsidera solo si `lead` acepta subir el presupuesto de fuentes a 100 KB.

### 4.2 Escala fluida

Escala con `clamp()`; el mínimo rige hasta ~360 px y el máximo desde ~1440 px. Valores en px calculados a 16 px de raíz:

| Token | Rol | `clamp()` | 320 | 360 | 768 | 1024 | 1440 | 1920 |
|---|---|---|---|---|---|---|---|---|
| `--text-2xs` | Metadatos, etiquetas en mayúsculas | `0.75rem` | 12 | 12 | 12 | 12 | 12 | 12 |
| `--text-xs` | Texto pequeño, ayudas, pies | `clamp(0.8125rem, 0.795rem + 0.09vw, 0.875rem)` | 13 | 13 | 13,4 | 13,6 | 14 | 14 |
| `--text-base` | Cuerpo | `clamp(1rem, 0.98rem + 0.1vw, 1.0625rem)` | 16 | 16 | 16,4 | 16,7 | 17 | 17 |
| `--text-lg` | Entradilla (*lead*) | `clamp(1.125rem, 1.08rem + 0.23vw, 1.25rem)` | 18 | 18,1 | 19 | 19,6 | 20 | 20 |
| `--text-xl` | H4, subtítulos de tarjeta | `clamp(1.25rem, 1.17rem + 0.4vw, 1.5rem)` | 20 | 20,2 | 21,8 | 22,8 | 24 | 24 |
| `--text-2xl` | H3 | `clamp(1.375rem, 1.2rem + 0.87vw, 1.875rem)` | 22 | 22,3 | 25,9 | 28,1 | 30 | 30 |
| `--text-3xl` | H2 de sección | `clamp(1.625rem, 1.32rem + 1.5vw, 2.5rem)` | 26 | 26,5 | 32,6 | 36,5 | 40 | 40 |
| `--text-4xl` | H1 de página | `clamp(2rem, 1.45rem + 2.7vw, 3.5rem)` | 32 | 32,9 | 43,9 | 50,8 | 56 | 56 |
| `--text-5xl` | Titular del hero | `clamp(2.25rem, 1.5rem + 3.6vw, 4rem)` | 36 | 37 | 51,6 | 60,9 | 64 | 64 |

**Regla:** ningún elemento usa un tamaño fuera de esta tabla. Si algo "necesita" 15 px o 44 px, el problema es de jerarquía, no de escala.

### 4.3 Pesos, interlineado y tracking

| Rol | Token de tamaño | Peso | `line-height` | `letter-spacing` | Máx. de línea |
|---|---|---|---|---|---|
| Hero (H1) | `--text-5xl` | 600 | 1,05 | −0,02em | 22ch |
| H1 de página | `--text-4xl` | 600 | 1,1 | −0,02em | 24ch |
| H2 | `--text-3xl` | 600 | 1,15 | −0,015em | 32ch |
| H3 | `--text-2xl` | 600 | 1,2 | −0,01em | 40ch |
| H4 | `--text-xl` | 600 | 1,25 | −0,005em | 44ch |
| Entradilla | `--text-lg` | 400 | 1,5 | 0 | 60ch |
| Cuerpo | `--text-base` | 400 | 1,6 | 0 | 68ch |
| Cuerpo en bloques de 12–13 px | `--text-xs` | 400 | 1,5 | 0 | 70ch |
| Metadatos / etiqueta | `--text-2xs` | 500 | 1,4 | 0,06em (mayúsculas) | — |
| Botones y navegación | `--text-base` | 500 | 1,2 | 0,005em | — |
| Código | `0.875em` del contenedor | 400 | 1,5 | 0 | 80ch |

Reglas adicionales:

- **Nunca** por debajo de 400 ni pesos 100–300: sobre `#0A0A0A` los trazos finos se rompen.
- Solo **600** en titulares; **700** reservado a cifras y al nombre propio en el hero.
- Cifras, años y fechas usan `font-variant-numeric: tabular-nums`.
- Nada de texto justificado ni de `text-align: justify` (genera ríos y perjudica la dislexia).
- Máximo dos niveles de anidación tipográfica en una tarjeta (título + cuerpo).
- `text-wrap: balance` en H1/H2 de hasta tres líneas y `text-wrap: pretty` en el cuerpo (mejora el ragged sin coste).

### 4.4 Carga de fuente (ADR-014)

- Un archivo `woff2` variable (`Inter[wght].woff2`, subset `latin`), servido desde `/fonts/` con caché inmutable.
- `<link rel="preload" as="font" type="font/woff2" crossorigin>` **solo** de ese archivo.
- `@font-face` con `font-display: swap` y familia de reserva con métricas ajustadas para CLS ≈ 0: `font-family: "Inter Fallback"; src: local("Arial"); size-adjust: 107%; ascent-override: 90%; descent-override: 22.5%; line-gap-override: 0%`. Estos valores son el punto de partida; `frontend` los calibra midiendo CLS y los congela en `tokens.css`.
- La pila completa: `"Inter Variable", "Inter Fallback", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`.
- Prohibido: Google Fonts, `@import`, más de un archivo de fuente, iconos en fuente.

---

## 5. Espaciado

Base **4 px**. Escala cerrada: solo estos valores; nada de `18px` ni `30px` sueltos.

| Token | px | rem | Uso típico |
|---|---|---|---|
| `--space-0` | 0 | 0 | Reinicios |
| `--space-1` | 4 | 0.25rem | Separación icono–texto en línea |
| `--space-2` | 8 | 0.5rem | Gap de chips, radio de foco visual |
| `--space-3` | 12 | 0.75rem | Padding vertical de campos y botones pequeños |
| `--space-4` | 16 | 1rem | Gap base, padding de tarjeta en móvil |
| `--space-5` | 20 | 1.25rem | Padding horizontal de botón |
| `--space-6` | 24 | 1.5rem | Gap de rejilla en tablet, padding de tarjeta |
| `--space-8` | 32 | 2rem | Separación título–cuerpo, gap de rejilla desktop |
| `--space-10` | 40 | 2.5rem | Bloque dentro de sección |
| `--space-12` | 48 | 3rem | Separación entre sub-bloques, gutter máximo |
| `--space-16` | 64 | 4rem | Inicio de sección en tablet |
| `--space-20` | 80 | 5rem | Inicio de sección en desktop |
| `--space-24` | 96 | 6rem | Inicio de sección máximo |

**Ritmo vertical**

| Token de layout | Valor | 320 | 768 | 1440 |
|---|---|---|---|---|
| `--gutter` | `clamp(1rem, 0.5rem + 2.5vw, 3rem)` | 16 | 27 | 44 (tope 48) |
| `--section-gap` | `clamp(3rem, 2rem + 4vw, 6rem)` | 48 | 63 | 90 (tope 96) |
| `--stack-gap` (hijos de un bloque) | `clamp(0.75rem, 0.6rem + 0.7vw, 1.5rem)` | 12 | 15 | 20 |
| `--header-height` | 64 px (< 1024) / 72 px (≥ 1024) | 64 | 64 | 72 |

**Reglas**

- El espacio entre secciones es siempre `--section-gap`; no se suma padding de la sección anterior con margen de la siguiente (usar `padding-block`, no `margin` colapsable).
- La separación entre un H2 y su contenido es `--space-8` como máximo; más espacio separa, menos espacio confunde.
- En móvil, el padding lateral es `--gutter` en todos los contenedores; ningún elemento toca el borde salvo las imágenes a sangre (§9).
- Los formularios agrupan campos con `--space-6` y subgrupos con `--space-4`.

---

## 6. Layout y rejilla

### 6.1 Contenedores

| Token | Valor | Uso |
|---|---|---|
| `--container-page` | `75rem` (1200 px) | Ancho máximo de contenido |
| `--container-narrow` | `48rem` (768 px) | Formulario de contacto, bloques de una columna |
| `--container-prose` | `68ch` | Casos de estudio, privacidad |
| `--container-form` | `40rem` (640 px) | Columna del formulario |

El contenedor se centra con `margin-inline: auto` y `padding-inline: var(--gutter)`. Por encima de 1440 px **no** se ensancha el texto: crece el margen. A 1920 px el contenido sigue en 1200 px; no existe un contenedor más ancho para ninguna sección.

### 6.2 Rejilla y breakpoints

| Token | `min-width` | Columnas | Margen (`--gutter`) | Gap de rejilla | Qué cambia |
|---|---|---|---|---|---|
| base | 0 | 4 | 16 px | 16 px | Todo en una columna; cabecera 64 px; menú móvil; hero 36 px |
| `xs` | 360 px | 4 | 16 px | 16 px | Chips del filtro en una fila con scroll horizontal contenido; CTA del hero pueden ir en fila si caben |
| `sm` | 480 px | 4 | 20 px | 20 px | Dos columnas para badges y metadatos; botones del hero en fila |
| `md` | 768 px | 8 | 27 px | 24 px | Proyectos en 2 columnas; contacto en 2 columnas (formulario 7 / datos 5); retrato de "sobre mí" a 240 px en flujo; cabecera sigue en menú móvil |
| `lg` | 1024 px | 12 | 34 px | 32 px | Navegación horizontal visible; cabecera 72 px; caso de estudio con rail de secciones opcional; servicios a ancho completo por bloques |
| `xl` | 1280 px | 12 | 34 px | 32 px | Proyectos en 3 columnas; hero en 2 columnas (7/5) con retrato a la derecha |
| `2xl` | 1440 px | 12 | 44 px | 48 px | Contenedor a 1200 px; escala tipográfica en su máximo |
| `3xl` | 1920 px | 12 | 48 px | 48 px | Sin cambios estructurales: margen exterior mayor |

Reglas de composición:

- Rejilla de 12 columnas con `gap: 32px` (24 en tablet); las tarjetas ocupan 4 columnas, el texto de prosa 7–8 y las columnas laterales 4–5.
- **Prohibido el scroll horizontal**: cualquier patrón que lo provoque (tabs que crecen, tablas, código) usa `overflow-x: auto` en un contenedor propio con `tabindex="0"` y `role="region"` etiquetado, o se replantea.
- Zonas seguras: `env(safe-area-inset-*)` en cabecera y pie para iOS con notch.
- La cabecera fija no tapa anclas: `scroll-margin-top: calc(var(--header-height) + var(--space-4))` en `h2[id]` y en `[id]` enlazable.
- Alturas mínimas: el hero no impone altura de ventana; se resuelve con `padding-block` (`--section-gap`). Prohibido `100vh` (se rompe con la barra del navegador móvil) y `100svh` solo si el contenido no se recorta.

---

## 7. Radios, bordes, sombras

**Radios** (sobrios, sin píldoras salvo donde el elemento lo exige):

| Token | Valor | Uso |
|---|---|---|
| `--radius-none` | 0 | Tablas, bloques de código a sangre, imágenes a sangre |
| `--radius-xs` | 2 px | Badges, chips de filtro, marcas de estado |
| `--radius-sm` | 4 px | Botones, campos, bloques de código |
| `--radius-md` | 6 px | Contenedor de imagen, avisos |
| `--radius-lg` | 8 px | Tarjetas |
| `--radius-full` | 9999 px | Retrato circular (si se elige recorte circular), punto de estado |

Máximo 8 px salvo `full`. Nada de `border-radius` combinados ni de "burbujas".

**Bordes**

| Token | Valor | Uso |
|---|---|---|
| `--border-width` | 1 px | Todos los separadores y bordes en reposo |
| `--border-width-strong` | 2 px | Chip activo, elemento activo de navegación, campo con error, foco |
| `--border-style` | solid | Único estilo permitido |
| Color decorativo | `--border-subtle` | Tarjetas, separadores, cabecera, pie |
| Color funcional | `--border-strong` | Campos, chips, límites interactivos |
| Color de acento | `--accent-text` en ambos temas (en claro coincide con el hex del acento) | Borde de error y de elemento activo |

**Sombras** (casi inexistentes; el borde hace el trabajo):

| Token | Claro | Oscuro | Uso permitido |
|---|---|---|---|
| `--shadow-none` | `none` | `none` | Por defecto en todo |
| `--shadow-xs` | `0 1px 2px rgba(0,0,0,0.05)` | `0 1px 2px rgba(0,0,0,0.60)` | Cabecera fija al hacer scroll (opcional) |
| `--shadow-sm` | `0 2px 6px rgba(0,0,0,0.07)` | `0 2px 6px rgba(0,0,0,0.70)` | Skip link visible, chips flotantes |
| `--shadow-md` | `0 8px 24px rgba(0,0,0,0.10)` | `0 8px 24px rgba(0,0,0,0.75)` | Diálogo del menú móvil únicamente |

Prohibido: sombras de color, `box-shadow` como decoración, `text-shadow`, `filter: drop-shadow`, glassmorphism.

**Z-index** (escala cerrada; nada de `9999`):

| Token | Valor | Capa |
|---|---|---|
| `--z-base` | 0 | Contenido |
| `--z-raised` | 10 | Chips flotantes, figuras con pie superpuesto |
| `--z-sticky` | 20 | Cabecera fija |
| `--z-dialog-backdrop` | 30 | `::backdrop` del menú móvil |
| `--z-dialog` | 40 | Diálogo/menú móvil |
| `--z-skip-link` | 50 | Skip link enfocado |

---

## 8. Iconografía

- **SVG en línea** mediante un componente `Icon` con los trazos en código (tree-shaking); sin fuente de iconos, sin sprite externo, sin librerías (ADR-014). Cada icono pesa 250–600 bytes y se repite poco.
- Rejilla 24×24, `viewBox="0 0 24 24"`, `stroke="currentColor"`, `stroke-width="1.75"`, `fill="none"`, extremos y uniones redondeados.
- Tamaños permitidos: 16 (dentro de texto), 20 (botones y navegación), 24 (solo estados y avisos). Nunca escalar un icono con `width: 37px`.
- Color: hereda `currentColor`. **Prohibido** dar color propio a un icono decorativo; los de acento usan `--accent-text`.
- Accesibilidad: decorativos con `aria-hidden="true"` y `focusable="false"`; si es la única información de un enlace o botón, el nombre accesible va en un `<span class="sr-only">` o en el texto visible, nunca solo en el icono (SC 1.1.1, 2.4.4).

**Juego mínimo (12 iconos):** `menu`, `close`, `sun`, `moon`, `arrow-right`, `arrow-left`, `external-link`, `download`, `check`, `alert`, `info`, `chevron-down`.

Reglas de uso: flecha derecha solo en CTAs de avance y en el enlace "Ver caso de estudio"; `external-link` solo en enlaces que abren fuera del sitio y con `rel="noopener noreferrer"`; `download` junto a "Descargar CV en PDF"; `check` en éxito y en listas de "incluye"; `alert` en error; `info` en avisos neutros.

---

## 9. Imágenes y contenido visual

| Tipo | Proporción | Anchos `srcset` | `sizes` (resumen) | Tratamiento |
|---|---|---|---|---|
| Retrato (sobre mí, hero ≥1280) | 4:5 | 320, 640, 960 | `(min-width: 1280px) 420px, 280px` | Sin filtros, sin borde blanco, radio `--radius-md`, `loading="eager"` + `fetchpriority="low"` |
| Portada de proyecto (tarjeta y detalle) | 16:9 | 320, 640, 960, 1280 | `1 col: 100vw-2gutter`, `2 col: 50vw`, `3 col: 33vw` | Borde `1px --border-subtle`, radio `--radius-md`, sin sombra |
| Captura dentro del caso de estudio | 16:10 | 640, 960, 1280 | `100vw-2gutter` hasta 960 px | Con `<figcaption>` obligatorio |
| Imagen Open Graph | 1200×630 | — | — | Estática, versionada, ≤ 200 KB |

Reglas:

- Dimensiones explícitas `width`/`height` siempre (CLS 0). `loading="lazy" decoding="async"` salvo el LCP.
- **El LCP del sitio es siempre texto** (el H1). El retrato, incluso cuando queda en la primera pantalla de escritorio, usa `loading="eager"` con `fetchpriority="low"`: se muestra rápido sin competir con el texto. Ninguna imagen lleva `fetchpriority="high"`; la única excepción posible es la portada de un caso de estudio, donde el LCP puede ser la imagen (≤ 120 KB en el ancho usado).
- Texto alternativo: describe **qué muestra y para qué sirve** ("Pantalla de inventario con tabla de productos y buscador"). Prohibido "imagen", "foto", el nombre del archivo o repetir el pie de foto.
- Decorativas: `alt=""` y `aria-hidden="true"`, nunca con contenido informativo.
- Fondo de imagen antes de cargar: `--bg-surface` con la proporción reservada (sin "saltos").
- **Placeholder de activo faltante**: caja con fondo `--bg-surface`, borde `--border-subtle`, texto `--text-secondary` centrado con el formato exacto `[PENDIENTE: descripción del activo]`. Es contenido de desarrollo; `STRICT_CONTENT=1` impide publicarlo.
- Prohibido: carruseles, imágenes de fondo con texto encima, degradados y marcos decorativos.

---

## 10. Movimiento

| Token | Valor | Uso |
|---|---|---|
| `--duration-0` | 0 ms | Cambios instantáneos (tema, filtro, hover de color) |
| `--duration-fast` | 100 ms | Hover/pressed de botones y enlaces |
| `--duration-base` | 150 ms | Aparición del skip link, subrayados |
| `--duration-slow` | 200 ms | Apertura del menú móvil y del diálogo |
| `--duration-slower` | 300 ms | Solo el velo del diálogo |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Entradas y cambios de estado |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Salidas |

Reglas:

- Se anima **solo**: color de fondo/borde, opacidad y `transform: translateY(4px → 0)` en el diálogo. Nada más.
- Prohibido: animaciones de entrada por scroll, parallax, contadores animados, `transition: all`, animación de propiedades de layout (`height`, `top`, `left`), autoplay, carruseles.
- El cambio de tema es **instantáneo** (sin transición de color global): evita el "barrido" y el coste de repintado.
- `@media (prefers-reduced-motion: reduce)`: `--duration-*` a `0.01ms` y `animation: none`, manteniendo los estados finales visibles. El menú móvil aparece sin desplazamiento.
- Ninguna animación debe durar más de 300 ms ni ejecutarse en bucle.

---

## 11. Estados globales

| Estado | Definición visual | Tokens | Señal no cromática | Notas |
|---|---|---|---|---|
| **Reposo** | Superficie base, borde `--border-strong` (controles) o `--border-subtle` (contenedores) | — | — | — |
| **Hover** | Botón primario: fondo `--accent-hover`. Secundario: fondo `--bg-surface` + borde `--border-strong`. Enlace: subrayado 1 px → 2 px y `text-underline-offset` 0.18em → 0.25em (*sin* cambio de color) | `--duration-fast` | Subrayado más grueso | Solo `@media (hover: hover)` para no dejar estados pegados en táctil |
| **Focus visible** | `outline: 2px solid var(--focus-ring); outline-offset: 2px` (y `border-radius` coherente) | `--focus-ring` | Anillo + desplazamiento | Nunca `outline: none` sin sustituto; ≥3:1 contra el fondo de la página |
| **Active (pressed)** | Primario: fondo `--accent-primary` (vuelve) + `translateY(1px)`; secundario: fondo `--bg-surface` + borde 2 px | — | Desplazamiento de 1 px | Sin cambio de tamaño |
| **Disabled** | Fondo `--bg-surface`, borde `--border-subtle`, texto `--text-secondary`, `cursor: not-allowed`, sin sombra | — | `aria-disabled="true"` + `cursor` | No se aplica `opacity` (rompe el contraste); WCAG exime el contraste de componentes inactivos, pero se mantiene ≥7:1 |
| **Loading** | Botón: etiqueta "Enviando…" + indicador de 16 px con `aria-hidden`; región `role="status"` con el texto | `--duration-*` (el spinner puede rotar; ver reduced-motion) | Texto + `aria-busy` | El botón pasa a `aria-disabled="true"` y se ignoran activaciones: impide el doble envío sin perder el foco (nunca `disabled` en un botón enfocado) |
| **Error** | Borde 2 px `--accent-text`, icono `alert`, mensaje `--text-xs` bajo el campo, fondo del campo `--bg-surface` | `--accent-text` | Icono + texto + `aria-invalid` + `aria-describedby` | Nunca solo color; el mensaje empieza con el nombre del campo cuando aparece fuera de contexto |
| **Success** | Bloque con fondo `--bg-surface`, borde 1 px `--border-subtle` y **borde izquierdo 4 px `--accent-text`**, icono `check`, título `--text-lg` 600 y cuerpo `--text-base` | `--accent-text` (en claro coincide con el hex de `--accent-primary`) | Icono + título + texto + `role="status"` | Sin verde inventado: el éxito se reconoce por la barra, el icono y el texto |
| **Info** | Igual que success con icono `info` y sin barra de acento | — | Icono + texto | Para notas de privacidad y avisos |
| **Selección** | `::selection` con fondo `--accent-primary` y color `--accent-on-strong` | — | — | 10,26:1 |
| **Actual (nav)** | Texto `--text-primary`, subrayado 2 px `--accent-text` y `aria-current="page"` | `--accent-text` | Subrayado + atributo | No se usa solo negrita |

---

## 12. Tema claro y oscuro

- Atributo único: `<html data-theme="light" | "dark">`. No hay clases CSS por componente ni tercer tema.
- Orden de arranque (ADR-013): `theme-init.js` externo y síncrono en `<head>` fija `data-theme` antes del primer pintado → **sin FOUC**. Detalle del algoritmo y pruebas en `06-handoff-frontend.md`.
- Sin preferencia guardada → `prefers-color-scheme`. Con preferencia guardada → gana la elección del usuario, siempre.
- El cambio de tema se aplica sin recargar, sin transición de color y sin recolocar el foco.
- Componentes sensibles: la **imagen de retrato y las portadas** no se invierten ni se filtran; las capturas con fondo blanco se muestran tal cual (no se les aplica `filter: invert`). Si una captura resulta ilegible en oscuro, se envuelve en un marco `--bg-surface` de 8 px.
- El control de tema es un botón de 44×44 px con icono `sun`/`moon`, nombre accesible constante "Tema oscuro" y `aria-pressed`. Ver `03-paginas-y-componentes.md` §3.2 y §5.2.
- Contraste verificado en ambos temas por la tabla §3.4; cualquier color nuevo obliga a recalcular C1–O14.
- **Degradación**: si `theme-init.js` falla o JS está desactivado, el sitio queda en claro (`:root`). Es aceptable y está declarado en ADR-013.

---

## 13. Impresión

No hay CV en HTML (el CV es un PDF con URL estable). La impresión se especifica para quien imprime `/sobre-mi/` como resumen y un caso de estudio como documento.

- `@media print` en `print.css`, aplicado a todas las rutas.
- Fuerza tema claro: `background: #FFFFFF; color: #000000` en `html` y `body`, ignorando `[data-theme]`.
- Oculta: cabecera fija, menú, pie de navegación, selector de tema, botones, formulario, filtros, navegación anterior/siguiente y el skip link.
- Muestra una cabecera de impresión con `Profile.fullName`, `headline`, email y URL del sitio (texto, no enlace).
- Tipografía: cuerpo 11 pt / 1,45; H1 20 pt; H2 14 pt; sin sombras, sin superficies, sin radios; bordes 0,5 pt `#000000` solo para separar secciones.
- Enlaces: subrayados; en el cuerpo de prosa, `a[href^="http"]::after { content: " (" attr(href) ")"; font-size: 9pt }`.
- Saltos: `break-inside: avoid` en tarjetas, figuras y pasos de proceso; `break-after: avoid` en todos los encabezados.
- Márgenes `18mm` y sin elementos fijos (`position: static` para todo).
- Los `[PENDIENTE]` no se ocultan al imprimir: si quedan en el documento, es que el contenido no estaba listo y la política de publicación ya lo impide.

---

## 14. Anti-patrones (rechazo explícito en revisión)

1. Inventar un color (verde de éxito, azul de enlace, morado de visitado) o usar hex sueltos en un componente.
2. Usar `--accent-primary` como texto en tema oscuro o como fondo de una sección completa.
3. Delimitar un campo con `--border-subtle`.
4. Dos botones primarios en la misma pantalla o sección.
5. Texto sobre imagen, degradados, glassmorphism, sombras de color.
6. Iconos sin nombre accesible cuando son la única etiqueta.
7. `outline: none` sin sustituto, o foco solo con cambio de color.
8. Animaciones de entrada, parallax, carruseles, "reveal on scroll".
9. Tarjetas clicables sin enlace textual dentro (rompe el teclado y el lector).
10. `[PENDIENTE]` sustituido por texto inventado, testimonios ficticios o métricas no medidas.
11. Tamaños fuera de la escala tipográfica o de espaciado.
12. Contenedores que crecen más allá de 1200 px de texto.

---

## 15. Verificación de este documento

| Qué | Cómo | Responsable |
|---|---|---|
| Todos los pares de la tabla §3.4 con ratio correcto | Recalcular con axe/contrast-checker sobre los hex de `tokens.json` | `qa` |
| Ningún hex fuera de `tokens.json` en `src/` | `grep -RInE "#[0-9a-fA-F]{6}" src --include=*.css --include=*.tsx` → solo `tokens.css` | `frontend` + `revisor` |
| Escala tipográfica y de espaciado respetada | Revisión de utilidades Tailwind; prohibido `text-[..]`, `p-[..]` | `revisor` |
| Contraste real en navegador | axe DevTools + Lighthouse en las 7 rutas, ambos temas | `qa` |
| Sin FOUC | Ver procedimiento en `06-handoff-frontend.md` §7 | `qa` |
