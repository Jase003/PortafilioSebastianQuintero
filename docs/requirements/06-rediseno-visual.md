# 06 · Rediseño visual — Bento Grid técnico + Glassmorphism sutil

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `producto` · **Estado:** propuesto (validación de `lead`; ejecución por `diseno`, `frontend`, `qa`)
**Base vinculante:** `01-vision.md` … `05-preguntas.md` (D-01…D-33, NFR-01…NFR-10), `docs/design/01-sistema-visual.md` + `tokens.json`, `docs/design/03-paginas-y-componentes.md`, `docs/architecture/01-stack.md` (presupuesto 110 KB, CSP con hashes), `README.md` y el estado real de `feat/portfolio-mvp`.

---

## 0. Qué es y qué no es este documento

Este documento define el **qué** del rediseño visual aprobado: alcance, criterios de aceptación verificables, métricas, riesgos y trazabilidad. **No** define el cómo: los valores exactos de radio, la técnica del visual CSS del hero o los spans concretos del Bento los fija `diseno` versionando `docs/design/`; la implementación es de `frontend`; la verificación, de `qa`.

**Autoridad y conflicto documental.** El rediseño **no puede** ejecutarse solo con `docs/design/` vigente: su §7 y §14 prohíben explícitamente el *glassmorphism* y limitan los radios a 8 px. Por eso este documento registra las decisiones `D-RV-*` (§2) que **sustituyen parcialmente** esas reglas, y exige que `diseno` publique la revisión correspondiente antes de implementar. Si `docs/design/` y este archivo difieren en alcance, manda este archivo; si difieren en valores de token, manda `tokens.json` **una vez versionado** conforme a `D-RV-03`.

**Restricción de forma:** el rediseño es **solo presentación**. Cualquier criterio que exija tocar contenido, rutas, contratos del API, textos, SEO o presupuesto de JS está fuera de alcance por definición (§1.2).

---

## 1. Objetivo y no-objetivos

### 1.1 Objetivo

Elevar la calidad percibida del sitio —hoy correcto, sobrio y algo plano— a un lenguaje visual **técnico y contemporáneo** (Bento Grid de 12 columnas, cápsula de navegación flotante con desenfoque sutil, jerarquía tipográfica más marcada, geometría más amable) **sin mover una sola pieza del producto**: mismo contenido, mismas rutas, mismos contratos, misma paleta, mismos presupuestos y mismos tests.

El criterio de éxito no es "se ve moderno": es **"se ve mejor y demuestra el mismo rigor"**. El sitio es la prueba del oficio (OB-3), y un rediseño que baje Lighthouse, rompa un test o introduzca un color fuera de tokens es un retroceso, no una mejora.

**Por qué ahora:** el MVP está cerrado, con CI verde, 235 tests, Lighthouse 1.00 y `noindex` por contenido provisional (D-22, D-33). Es el momento de menor riesgo para un cambio puramente visual: no hay usuarios en producción y la línea base está medida y documentada.

### 1.2 No-objetivos (explícito y verificable)

| # | No se toca | Cómo se comprueba |
|---|---|---|
| N1 | **Paleta**: los 14 hex canónicos y los 4 derivados (`--accent-on-strong`, `--border-strong`, `--focus-ring`, `--overlay-scrim`) | Diff vacío en las secciones de color de `tokens.css` y `tokens.json`; `grep` de hex fuera de `tokens.css` = 0 |
| N2 | **Contenido**: textos, microcopy, proyectos, servicios, política, `[PENDIENTE]` | `git diff` vacío en `src/content/**`; `content:check` con la misma salida |
| N3 | **Rutas y navegación**: 9 rutas, slugs, orden, destinos de enlaces | `verify:build` (manifiesto ↔ HTML ↔ sitemap) |
| N4 | **Contratos del API y formulario**: campos, validaciones, códigos 200/422/429/5xx, honeypot, consentimiento | Tests de contrato y de `ContactPage` sin cambios de aserción |
| N5 | **SEO**: `<title>`, `description`, canonical, OG, JSON-LD `Person`, `lang="es-CO"`, `noindex` | `verify:build` gates 1–5; HTML comparado |
| N6 | **Presupuesto JS**: ≤ 110 KB gzip por ruta (medido 105,58 KB) y CSS ≤ 20 KB | Medición del artefacto `dist/assets/*.js|css` gzip |
| N7 | **Número de tests**: no baja de 235, sin `skip` ni `only` | `npm run test` + revisión del diff de tests |
| N8 | **CSP estricta**: sin `unsafe-inline`, sin `<style>` inline, hashes SHA-256 intactos | `verify:build` gate 8–9; 0 atributos `style` en JSX |
| N9 | **CSS/JS de terceros**: 0 librerías nuevas, 0 iconos en fuente, 0 CDN | `package.json` sin cambios de dependencias; red de red vacía a terceros |
| N10 | **Despliegue, dominio, hosting, CI** | Sin cambios en `deploy/`, `.github/`, `vercel.json` |

---

## 2. Decisiones de alcance del rediseño

Registradas aquí porque modifican reglas vigentes. El `lead` debe consolidarlas en `05-preguntas.md` como `D-34`…`D-43` (ver §9).

| ID | Decisión | Sustituye / afecta | Motivo |
|---|---|---|---|
| **D-RV-01** | El rediseño es **solo presentación**: no cambia alcance funcional, contenido, rutas ni contratos | `02-alcance.md` (sin cambios de MoSCoW) | Aprobación del usuario; el MVP funcional está cerrado |
| **D-RV-02** | *Glassmorphism* **sutil autorizado únicamente** en la cabecera flotante (cápsula) y en el panel del menú móvil. Sigue **prohibido** en tarjetas, formularios, prosa, pie y cualquier superficie con texto largo | `design/01` §7 (sombras/glass prohibido), §14.5, §3.5 ("cabecera opaca, sin desenfoque") | El brief aprobado introduce la cápsula con `backdrop-blur`; se acota a la superficie con menos texto y más control de contraste |
| **D-RV-03** | Nueva escala de radios: **control 12 px**, **tarjeta 16 px**, **panel 20 px**, **píldora `full`** para badges y cápsula. Máximo 20 px salvo `full` | `tokens.json.radius` y `design/01` §7 ("máximo 8 px") | El brief fija 10–12 / 16–20 / píldoras; los valores actuales (2/4/6/8) contradicen el encargo |
| **D-RV-04** | El hero pasa a **2 columnas 7/5 desde `lg` (1024 px)**, no desde `xl` (1280 px) | `design/03` §4.1 tabla responsive | Simplifica la progresión y es el breakpoint que pide el brief |
| **D-RV-05** | La "cabecera visual" de las tarjetas de proyecto es **CSS puro** mientras `Project.cover` no exista (hoy: en ningún proyecto). Si existe `cover`, se usa con 16:9 y dimensiones explícitas | `design/03` §5.2 `ProjectCard` | El modelo de datos ya prevé `cover?`; no se inventan imágenes ni se altera contenido |
| **D-RV-06** | El **Bento numerado** de "Cómo trabajo" reutiliza `profile.approach` (3 elementos, hoy en `01/02/03`): sin añadir, quitar o reordenar contenido. La numeración es derivada del índice y decorativa (`aria-hidden`) | `HomePage` §"Cómo trabajo" y `design/03` §4.4 | El número ya existe en el diseño actual; el Bento es solo su composición |
| **D-RV-07** | Los iconos de servicio son **SVG inline** del componente `Icon` (≤ 4 glifos nuevos, 250–600 B, `stroke-width` 1,75, `currentColor`), decorativos. Sin glifo ⇒ se muestra el índice | `design/01` §8 (juego de 12 iconos) | Necesario para el 2×2 sin introducir librerías ni sprites |
| **D-RV-08** | La **translucidez se expresa solo como alfa de `--bg-primary`** (`color-mix`/`oklab` equivalente) y **solo con `blur()`**; prohibidos `saturate`, `brightness`, `contrast` y cualquier filtro que altere el color del token | `design/01` §3 y §7 | Evita colores nuevos y desviaciones de contraste no medibles |
| **D-RV-09** | El **hover de tarjeta** se expresa con borde (`--border-strong`) y subrayado del título, **sin** `transform: scale` ni desplazamientos | `design/01` §10 (movimiento) | Escala rompe la rejilla y provoca repintados; el brief pide sutileza |
| **D-RV-10** | Si un test depende de estructura o clases, se **actualiza el selector conservando la aserción conductual** y el total de tests | `docs/qa/*` | Cambio de presentación no puede degradar la red de seguridad |
| **D-RV-11** | Uso de sombra **`--shadow-sm` exclusivamente** para elevar la cápsula sobre el contenido; ninguna otra sombra nueva | `design/01` §7 tabla de sombras | La cápsula flotante necesita separación; `--shadow-md` sigue reservada al diálogo |
| **D-RV-12** | El **Lighthouse 1.00** se mide en el mismo entorno y método que la checklist de release; no se publican capturas ni cifras sin medición reproducible (D-21) | `devops/05-checklist-release.md` | Hoy el 1.00 está *declarado*, no reproducido en el repo |

---

## 3. Alcance por pantalla

Leyenda: **Sí** = se rediseña; **No** = intacto; **Sí\*** = se admite cambio condicionado.

### 3.1 Navegación y estructura global (afecta a las 9 rutas)

| Elemento | Se toca | Detalle del cambio | No se toca |
|---|---|---|---|
| `Header` / `Nav` | **Sí** | Cápsula flotante (`position: sticky`, separación superior, `--radius-full`, borde 1 px `--border-subtle`, fondo translúcido derivado de `--bg-primary` + `backdrop-filter: blur()`), enlace activo con `aria-current` y subrayado 2 px | Orden y etiquetas de los 5 enlaces, enlace CV, botón de tema, botón "Menú", `aria-*`, targets ≥ 44 px |
| `MobileMenu` (`<dialog>`) | **Sí** | Panel con superficie translúcida + `blur`, radios de panel y separadores de 1 px | Foco atrapado, `Escape`, retorno de foco, bloqueo de scroll, contenido |
| `Footer` | **No** | Solo hereda radios si contiene tarjetas (hoy no) | Estructura, columnas, enlaces, copyright, "Volver arriba" |
| `SkipLink` | **No** | — | Comportamiento y primera posición de foco |
| `ThemeToggle` | **Sí\*** | Radio de control y hover sobre superficie translúcida | Nombre accesible, `aria-pressed`, iconos, 44×44 |
| Orden del documento | **No** | — | `skip-link` → `header` → `main#contenido` → `footer` → `dialog`; un `<main>`, un `<h1>` |

### 3.2 `/` — Inicio

| Bloque | Se toca | Detalle | No se toca |
|---|---|---|---|
| Hero | **Sí** | Rejilla de 12 columnas con **texto 7 / visual 5** desde `lg`; gutters y ritmo del brief; CTA alineados; H1 con el mismo texto | Nombre, rol, propuesta de valor, los **dos** CTA ("Ver proyectos" / "Hablemos") con sus destinos, enlace de CV, línea de disponibilidad, LCP = texto |
| Visual del hero | **Sí** | Composición **CSS puro** (sin `<img>`, sin SVG remoto, sin iconos de librería), decorativa (`aria-hidden="true"`), sin encabezados, sin información necesaria | Datos de perfil: no inventa ni representa métricas |
| "Cómo trabajo" | **Sí** | **Bento numerado** sobre 12 columnas con spans asimétricos (`lg`), 2 columnas (`md`), 1 columna (base); celdas con borde 1 px y radio de tarjeta | Los 3 textos de `profile.approach` y su orden; H2 "Cómo trabajo" |
| "Proyectos" (destacados) | **Sí** | Tarjetas con cabecera visual CSS; rejilla 1/2/3 columnas según ancho | Título, enlaces ("Ver caso de estudio", "Ver los N proyectos"), orden y datos |
| "Servicios" | **Sí** | Rejilla **2×2** desde `md` (nunca 4 en fila), iconos SVG inline decorativos | Los 4 servicios, sus nombres y `audience`; enlace "Ver servicios y proceso" |
| Bloque de contacto final | **Sí\*** | Superficie `--bg-surface`, radios de panel, jerarquía tipográfica | H2 y microcopy actuales; CTA "Escribirme" (secundario) |

### 3.3 `/proyectos/`

| Se toca | No se toca |
|---|---|
| Tarjetas con cabecera visual, radios de tarjeta, badges en píldora, hover por borde, rejilla 1/2 (md)/2–3 (xl), presentación del select de filtro y del contador | Filtrado por tipo, contador `role="status"`, estado "sin resultados" con "Limpiar filtro", aviso de "portafolio en construcción", orden (`featured` → `year`), enlaces y sus nombres accesibles |

### 3.4 `/proyectos/<slug>/` — Caso de estudio

| Se toca | No se toca |
|---|---|
| Composición de cabecera (meta, H1, badges, enlaces), paneles de sección con radios, navegación anterior/siguiente con superficie y radio, cabecera de portada **solo si `cover` existe** | Las 5 secciones y sus títulos, el orden, la prosa ≤ 68ch, breadcrumb, `<nav aria-label="Otros proyectos">`, `rel=prev/next`, `[PENDIENTE]` de enlaces, un único H1 |

### 3.5 `/sobre-mi/`

| Se toca | No se toca |
|---|---|
| Rejilla retrato/texto, celdas de habilidades con radio, Bento de "Cómo trabajo" coherente con el inicio, panel de cierre | Biografía, formación, honestidad de etapa, habilidades como listas (nunca barras o %), retrato opcional con `alt`, CTA "Hablemos" (único primario) y CV |

### 3.6 `/servicios/`

| Se toca | No se toca |
|---|---|
| Cada servicio como panel con radio de panel, cabecera con icono, "incluye/no incluye" en columnas, proceso como `<ol>` estilizado, panel lateral de plazo/precio/CTA | `<section aria-labelledby>`, H2 por servicio, listas completas (incluido "no incluye"), `<ol>` semántico, plazo, `priceNote`, CTA con nombre accesible, enlaces a `/contacto/?motivo=freelance&servicio=…` |

### 3.7 `/contacto/` y `/contacto/gracias/`

| Se toca | No se toca |
|---|---|
| Radios de control (12 px), superficies, espaciado, presentación de `Field`/`Alert`, panel lateral con radio | Campos, orden, `label for`, `autocomplete`, `inputmode`, obligatorios, microcopy, honeypot, consentimiento, enlace a privacidad, estados (idle/validating/submitting/422/429/5xx/success), comportamiento sin JS |
| — | **El formulario no usa `backdrop-filter`** (D-RV-02): el contraste de campos y errores no puede depender de una superficie translúcida |

### 3.8 `/privacidad/` y `404`

| Se toca | No se toca |
|---|---|
| Radios de contenedor si hay bloques (hoy prosa), ancho de medida | Prosa 68ch, índice opcional, fecha `<time>`, versión de política; en 404: estado HTTP 404 real, `noindex`, cabecera y pie, textos y enlaces |

### 3.9 Impresión

| Se toca | No se toca |
|---|---|
| Celdas Bento y tarjetas con `break-inside: avoid` | Forzar tema claro, ocultar cabecera/nav/pie de navegación/CTAs, márgenes 18 mm, sin sombras ni radios, URL de enlaces externos |

---

## 4. Criterios de aceptación verificables

IDs `AC-RV-xx`. Todo criterio es observable por `qa` sin interpretación. Los cuantitativos se miden; los de comportamiento van en Gherkin.

### 4.1 Identidad visual y tokens (N1)

**AC-RV-01 · Los 14 hex canónicos no cambian**
```gherkin
Dado que comparo src/styles/tokens.css y docs/design/tokens.json contra feat/portfolio-mvp
Cuando extraigo las declaraciones de color de :root y [data-theme="dark"]
Entonces los 14 valores son idénticos carácter por carácter
Y los 4 tokens derivados (accent-on-strong, border-strong, focus-ring, overlay-scrim) conservan su valor
Y el diff de esas secciones está vacío
```

**AC-RV-02 · Ningún color nuevo fuera de tokens**
```gherkin
Dado el árbol src/ tras el rediseño
Cuando ejecuto la búsqueda de hex y de rgb()/hsl()/oklch() en .css y .tsx
Entonces el único archivo con literales de color es src/styles/tokens.css
Y no existe ningún literal con nombre de color CSS (white, black, gray…)
Y la translucidez solo aparece como alfa de var(--bg-primary) o de var(--overlay-scrim)
```

**AC-RV-03 · Los ratios AA medidos se mantienen**

| Par | Valor exigido | Tolerancia |
|---|---|---|
| C1–C12 (claro) y O1–O12 (oscuro) | Idénticos a `tokens.json.contrast` | ±0,01 por redondeo |
| C13 y O12 | Siguen siendo **solo decorativos** (no delimitan controles) | — |
| C14, O13, O14 | Siguen **prohibidos** como uso | — |

**AC-RV-04 · Geometría (D-RV-03)**

| Elemento | Radio exigido |
|---|---|
| Botones, campos, select, chips de filtro, toggle de tema | **10–12 px** (nominal 12) |
| Tarjetas (proyecto, servicio) | **16–20 px** (nominal 16) |
| Paneles y bloques grandes (contacto final, servicio completo, menú móvil) | **16–20 px** (nominal 20) |
| Badges de tecnología/tipo/estado | **píldora** (`--radius-full`) |
| Cápsula de navegación | **píldora** (`--radius-full`) |
| Prosa, bloques de código, tablas | 0–4 px (sin cambio) |

Ningún radio intermedio (7, 9, 14, 18 px…) puede aparecer en el código. Los tokens de radio quedan documentados en `tokens.json` y en `design/01` §7 (D-RV-03).

**AC-RV-05 · Superficies y elevación**
```gherkin
Dado cualquier componente del sitio
Cuando reviso su superficie
Entonces usa --bg-primary o --bg-surface (más translucidez solo donde D-RV-02 lo permite)
Y sus bordes son de 1 px con --border-subtle (decorativo) o --border-strong (control)
Y la única sombra nueva es --shadow-sm en la cápsula y --shadow-md sigue reservada al diálogo
Y no existe ninguna sombra de color, text-shadow ni filter: drop-shadow
```

### 4.2 Navegación (D-RV-02, D-RV-08, D-RV-11)

**AC-RV-06 · Cápsula flotante con desenfoque**
```gherkin
Dado que visito cualquier ruta a 1280 px de ancho
Cuando la página está en el inicio del scroll
Entonces la cabecera se presenta como una cápsula separada del borde superior, con radio de píldora
Y su fondo es translúcido con desenfoque (backdrop-filter: blur(...)) y borde de 1 px
Y al hacer scroll permanece visible sin cubrir el contenido en el punto de ancla
Y el nombre del sitio, los 5 enlaces, el botón de tema, el enlace CV y el botón "Menú" siguen presentes y operativos
```

**AC-RV-07 · Contraste del texto sobre la cápsula**
```gherkin
Dado que hago scroll hasta que el texto --text-primary del contenido pasa por debajo de la cápsula
Cuando mido el contraste efectivo del texto de la navegación contra el píxel resultante
Entonces es ≥ 4,5:1 en tema claro y en tema oscuro
Y el indicador de elemento activo y el anillo de foco son ≥ 3:1
Y si no se alcanza, la opacidad efectiva del fondo sube hasta alcanzarlo (nunca al revés)
```

**AC-RV-08 · Degradación sin desenfoque**
```gherkin
Dado un navegador sin soporte de backdrop-filter (o con la función desactivada)
Cuando cargo cualquier ruta
Entonces la cabecera usa fondo opaco --bg-primary y conserva radio, borde y separación
Y todos los contrastes se mantienen
Y no hay ningún otro cambio visual ni funcional
```

**AC-RV-09 · El foco no se recorta**
```gherkin
Dado que recorro la cápsula con Tab
Cuando el foco llega a cada enlace, al toggle de tema, al enlace CV y al botón "Menú"
Entonces el anillo de foco (2 px, offset 2 px) se ve completo, sin recorte por el radio ni por overflow
Y el orden de tabulación coincide con el orden visual
```

**AC-RV-10 · Menú móvil intacto**
```gherkin
Dado un viewport de 320 px
Cuando abro el menú, recorro sus enlaces y lo cierro con Escape
Entonces el foco entra en el panel, queda atrapado, y vuelve al botón que lo abrió
Y el scroll del documento queda bloqueado mientras está abierto
Y el panel mantiene contraste AA (o pasa a fondo opaco si no lo alcanza)
```

### 4.3 Hero y Bento

**AC-RV-11 · Hero 7/5 desde `lg`**
```gherkin
Dado que visito "/" a 1024, 1280 y 1440 px
Entonces el hero se compone en una rejilla de 12 columnas con el bloque de texto en 7 y el visual en 5
Y a 320, 360, 480 y 768 px se apila en una columna con el visual debajo del texto
Y el H1 es el primer contenido textual y sigue siendo el elemento LCP
Y existen exactamente dos CTA ("Ver proyectos", "Hablemos") y un enlace de CV
Y no se usa 100vh ni 100svh para la altura del hero
Y no aparece scroll horizontal en ningún ancho de 320 a 1920 px
```

**AC-RV-12 · Visual del hero sin imágenes**
```gherkin
Dado el HTML pre-renderizado de "/"
Cuando inspecciono el visual de la columna derecha
Entonces no contiene ningún elemento img, picture, video ni SVG remoto
Y está marcado aria-hidden="true" y no aporta información necesaria
Y no contiene encabezados (h1–h6) ni texto que duplique el del hero
Y su altura está reservada (sin salto de layout al cargar)
Y se construye solo con tokens (color, borde, tipografía monoespaciada del sistema)
```

**AC-RV-13 · Bento numerado en "Cómo trabajo"**
```gherkin
Dado que visito "/" y "/sobre-mi/"
Cuando llego a la sección "Cómo trabajo"
Entonces veo las mismas celdas de texto que en feat/portfolio-mvp, en el mismo orden y sin texto añadido
Y en lg se disponen en una rejilla de 12 columnas con spans asimétricos (al menos una celda de 7 y otra de 5)
Y en md son 2 columnas y en base 1 columna
Y cada celda muestra su número derivado del índice, con aria-hidden="true"
Y la celda destacada usa --bg-surface o un borde de acento, nunca un relleno que oculte el texto
Y el orden del DOM coincide con el orden visual (no se usa la propiedad order)
```

**AC-RV-14 · El Bento no rompe la jerarquía**
```gherkin
Cuando audito el esquema de encabezados de "/"
Entonces "Cómo trabajo" sigue siendo un H2 y las celdas no introducen encabezados nuevos
Y el número total de H1 de la página es 1
```

### 4.4 Proyectos

**AC-RV-15 · Cabecera visual de tarjeta**
```gherkin
Dado un proyecto sin cover (estado actual de todos)
Cuando veo su tarjeta en "/" y en "/proyectos/"
Entonces la tarjeta muestra una cabecera visual construida con CSS, sin elemento img
Y su altura está reservada y es igual en todas las tarjetas de la misma rejilla
Y no contiene texto informativo (cualquier rótulo es decorativo y aria-hidden)
Y no introduce color fuera de tokens
Dado un proyecto con cover
Entonces la cabecera muestra la imagen en 16:9, con width y height explícitos y loading="lazy"
Y el texto alternativo proviene de cover.alt
```

**AC-RV-16 · Semántica de la tarjeta intacta**
```gherkin
Dado cualquier listado de proyectos
Entonces cada tarjeta sigue siendo un article
Y el título sigue siendo un encabezado con enlace al caso de estudio
Y los enlaces secundarios (repositorio, demo) no anidan dentro del enlace del título
Y no existe ningún div clicable ni role="link"
Y las tecnologías siguen en una lista con aria-label
```

**AC-RV-17 · Filtros y estados sin regresión funcional**
```gherkin
Dado que estoy en "/proyectos/"
Cuando cambio el filtro por tipo
Entonces la lista se actualiza en cliente sin recargar
Y el contador se anuncia en role="status"
Y al no haber coincidencias aparece el estado vacío con "Limpiar filtro" operativo
Y si hay menos de 2 proyectos se mantiene el aviso de "portafolio en construcción"
```

### 4.5 Servicios, contacto y resto de rutas

**AC-RV-18 · Servicios 2×2 con iconos inline**
```gherkin
Dado que visito "/" a 768 px o más
Entonces los 4 servicios se muestran en una rejilla 2×2 (nunca 4 en una fila)
Y a menos de 768 px se muestran en 1 columna
Y cada servicio muestra un icono SVG inline de 24 px, stroke-width 1,75, currentColor, aria-hidden="true"
Y si un servicio no tiene glifo asignado se muestra su índice, sin inventar iconografía
Y no se carga ningún sprite, fuente de iconos ni librería
```

**AC-RV-19 · Caso de estudio intacto**
```gherkin
Dado que abro un caso de estudio
Entonces encuentro las 5 secciones en el mismo orden y con los mismos títulos
Y la prosa no supera 68ch
Y la navegación anterior/siguiente mantiene <nav aria-label="Otros proyectos"> y rel=prev/next
Y el documento tiene un único H1
Y no aparece ninguna imagen que no venga de cover
```

**AC-RV-20 · Formulario de contacto intacto**
```gherkin
Dado que abro "/contacto/"
Entonces los campos, sus etiquetas, el orden, los obligatorios y el microcopy son idénticos a feat/portfolio-mvp
Y el formulario no usa superficies translúcidas ni backdrop-filter
Y los estados submitting, 422, 429, 5xx y success se comportan igual y se anuncian igual
Y el enlace a privacidad junto a la casilla sigue abriendo en pestaña nueva con aviso accesible
Y el honeypot sigue fuera del flujo y sin etiqueta visible
```

**AC-RV-21 · Privacidad, gracias y 404**
```gherkin
Dado que visito "/privacidad/", "/contacto/gracias/" y una URL inexistente
Entonces la prosa de privacidad conserva su estructura y su ancho de medida
Y "/contacto/gracias/" y el 404 conservan noindex y sus textos
Y el 404 responde con estado HTTP 404 real y conserva cabecera y pie rediseñados
```

### 4.6 Temas, accesibilidad y movimiento

**AC-RV-22 · Dos temas con contraste verificable**
```gherkin
Dado que recorro las 9 rutas
Cuando aplico data-theme="light" y data-theme="dark"
Entonces todo texto cumple ≥ 4,5:1 (y ≥ 3:1 si es texto grande)
Y todo componente de interfaz, borde funcional y anillo de foco cumple ≥ 3:1
Y no hay ningún par nuevo por debajo del mínimo, incluida la cápsula translúcida y el menú móvil
Y axe reporta 0 violaciones en ambos temas
```

**AC-RV-23 · `prefers-reduced-motion`**
```gherkin
Dado un sistema con prefers-reduced-motion: reduce
Cuando navego, abro el menú y cambio de tema
Entonces las duraciones efectivas son 0,01 ms y no hay animaciones en bucle
Y el tema cambia sin transición de color
Y el menú aparece sin desplazamiento
Y los estados finales (hover, foco, activo) siguen siendo visibles
Y el desenfoque de la cápsula es estático (no animado)
```

**AC-RV-24 · Foco y objetivos táctiles**
```gherkin
Dado que navego solo con teclado en las 9 rutas
Entonces todo elemento interactivo muestra foco visible (outline 2 px + offset 2 px, sin outline: none)
Y los objetivos táctiles miden ≥ 24×24 px y los controles principales ≥ 44 px de alto
Y el skip link sigue siendo el primer elemento enfocable y lleva a #contenido
```

**AC-RV-25 · Zoom y anchos extremos**
```gherkin
Dado que aplico zoom al 200 % y pruebo 320 y 1920 px
Entonces no hay pérdida de contenido, solapamiento ni scroll horizontal
Y la cápsula y el Bento se reflotan sin desbordar el contenedor
```

**AC-RV-26 · Impresión**
```gherkin
Cuando imprimo cualquier ruta
Entonces el documento fuerza tema claro, oculta cabecera, navegación, CTAs y skip link
Y las celdas del Bento y las tarjetas no se cortan entre páginas
Y no aparecen sombras, superficies translúcidas ni radios
```

**AC-RV-27 · CSP y estilos**
```gherkin
Dado el artefacto dist/ tras el build
Cuando reviso los HTML y el JSX
Entonces no existe ningún atributo style en línea ni bloque <style>
Y el .htaccess mantiene style-src 'self' y script-src con hashes SHA-256
Y verify:build confirma que no falta ningún hash
```

### 4.7 Rendimiento, dependencias y red de seguridad

**AC-RV-28 · 0 librerías nuevas**
```gherkin
Dado el package.json del rediseño
Cuando lo comparo con feat/portfolio-mvp
Entonces las listas dependencies y devDependencies no tienen altas ni bajas
Y el lockfile no incorpora paquetes nuevos
```

**AC-RV-29 · Presupuesto de peso**
```gherkin
Dado el artefacto de producción
Cuando mido el peso gzip por ruta
Entonces el JS inicial es ≤ 110 KB en todas las rutas
Y no supera 105,58 KB en el inicio salvo justificación escrita y medida aceptada por lead
Y el CSS total es ≤ 20 KB gzip
Y el peso total del inicio es ≤ 600 KB
Y la fuente sigue siendo un único woff2 ≤ 60 KB
```

> **Re-baseline aceptado (D-34, 2026-12-13):** la medición del rediseño es **106,92 KB gzip** de JS inicial (`vendor-react` 95,53 + `app` 11,39), dentro del límite duro de 110 KB. El incremento de +1,34 KB respecto del umbral blando se debe a la ventana de código del hero, los 4 iconos SVG inline y las píldoras; no hay dependencias nuevas. El umbral blando operativo pasa a **107 KB** y el gate duro sigue en 110 KB. Medición reproducible con `npm run build` y suma gzip de los `.js` referenciados por `dist/index.html`.

**AC-RV-30 · Pipeline en verde**
```gherkin
Cuando ejecuto npm run ci
Entonces typecheck, lint, content:check, test, build, sitemap y verify:build terminan en verde
Y content:check no requiere cambios de contenido para pasar
Cuando ejecuto npm run smoke contra el artefacto de preview
Entonces todas las comprobaciones pasan
```

**AC-RV-31 · Los 235 tests se conservan**
```gherkin
Cuando ejecuto npm run test
Entonces se ejecutan ≥ 235 tests y todos pasan
Y no existe ningún .skip, .todo ni .only en el suite
Y ningún test ha sido eliminado
Y si un test cambió, su aserción conductual es equivalente y el motivo está documentado en el PR
```

**AC-RV-32 · Línea base de Lighthouse**
```gherkin
Dado el artefacto de la rama servido en el mismo entorno que la checklist de release
Cuando ejecuto Lighthouse móvil (4G simulada) en las 9 rutas
Entonces accesibilidad, buenas prácticas y SEO son 1,00 en las rutas indexables
Y en "/contacto/gracias/" y 404 accesibilidad y buenas prácticas son 1,00 y SEO no baja de la línea base
Y el rendimiento no baja de la línea base registrada (gate del plan: ≥ 95)
Y LCP ≤ 2,5 s, CLS ≤ 0,01 e INP < 200 ms
Y la medición queda archivada en docs/qa/ con fecha, URL y comando
```

---

## 5. Métricas de éxito del rediseño

Sin analítica (D-04) y sin objetivos de tráfico (D-12): todas las métricas son de calidad verificable, no de negocio.

| ID | Métrica | Objetivo | Línea base | Método | Responsable |
|---|---|---|---|---|---|
| M-RV-01 | Lighthouse · accesibilidad | **1,00** en las 9 rutas | 1,00 declarado y no reproducido (`devops/05`) | Lighthouse móvil sobre preview estable | `qa` |
| M-RV-02 | Lighthouse · SEO | **1,00** en las 7 rutas indexables | 1,00 declarado | Ídem | `qa` |
| M-RV-03 | Lighthouse · buenas prácticas | **1,00** en las 9 rutas | 1,00 declarado | Ídem | `qa` |
| M-RV-04 | Lighthouse · rendimiento | **≥ 95** y no inferior a la línea base | Línea base registrada en `docs/qa/` | Ídem | `qa` |
| M-RV-05 | axe | **0 violaciones** en 9 rutas × 2 temas (18 auditorías) | 0 declarado en componentes (`docs/review` REV-12 pide cerrar el gate) | axe DevTools/CI + auditoría manual | `qa` |
| M-RV-06 | Contraste | **0 pares nuevos** < 4,5:1 (texto) o < 3:1 (UI); C1–O14 sin cambios | Tabla §3.4 de `design/01` | Cálculo WCAG + medición en navegador sobre cápsula con scroll | `qa` + `revisor` |
| M-RV-07 | Core Web Vitals | LCP ≤ 2,5 s · INP < 200 ms · **CLS ≤ 0,01** | CLS 0 medido en localhost | Lighthouse con throttling móvil | `qa` |
| M-RV-08 | Peso | JS inicial ≤ 110 KB/ruta (inicio ≤ 105,58 KB sin justificar); CSS ≤ 20 KB | 105,58 KB JS · 6,3 KB CSS | gzip sobre `dist/assets` | `frontend` + `qa` |
| M-RV-09 | Dependencias | **0 altas** | 0 | Diff de `package.json` y lockfile | `revisor` |
| M-RV-10 | Red de seguridad | **≥ 235 tests**, 0 skip, `ci` y `smoke` verdes | 235 tests, CI verde | `npm run ci`, `npm run smoke` | `lead` + `qa` |
| M-RV-11 | Fidelidad de contenido | **0 cambios** en `src/content/**` y en microcopy | Estado actual | `git diff` + `content:check` | `revisor` |
| M-RV-12 | Deriva documental | 0 contradicciones entre `docs/design/` versionado y este documento | `design/01` §7/§14 contradice D-RV-02 y D-RV-03 | Revisión cruzada | `producto` + `revisor` |

**Nota:** no se fijan métricas de tráfico, rebote, conversión ni percepción ("se ve más moderno") porque no hay instrumentación ni usuarios, y cualquier cifra sería inventada (D-21).

---

## 6. Riesgos y supuestos

### 6.1 Riesgos

| ID | Riesgo | Prob. | Impacto | Mitigación | Responsable |
|---|---|---|---|---|---|
| R-RV-01 | **Contraste sobre superficies translúcidas**: el texto de la cápsula se mide contra un fondo variable (contenido que pasa por debajo) y puede caer bajo 4,5:1 en algún punto del scroll | Alta | Alto | Opacidad efectiva ≥ 80 %; borde 1 px; `blur` alto; prohibido glass en superficies con texto largo (D-RV-02); medición con contenido crítico bajo la cápsula; si falla, subir opacidad o pasar a opaco | `diseno` + `qa` |
| R-RV-02 | **Degradación de Lighthouse** por coste de pintura del desenfoque y más CSS | Media | Alto | `blur` ≤ 12 px, estático y sin `saturate`; sin animación del filtro; CSS ≤ 20 KB; medir antes/después por ruta; plan de recorte: reducir blur → quitar blur → cápsula opaca | `frontend` + `qa` |
| R-RV-03 | **Tests que asumen estructura**: `ProjectCard.test`, `ThemeToggle.test`, `ContactPage.a11y.test` pueden depender de clases o del árbol actual | Alta | Medio | D-RV-10: se ajustan selectores, nunca aserciones; total ≥ 235; revisión del diff de tests por `revisor` | `frontend` + `qa` |
| R-RV-04 | **Diferencia entre sistemas con y sin desenfoque**: Windows/macOS/Android lo soportan con matices; Safari requiere prefijo; algunos entornos lo desactivan (ahorro de energía, accesibilidad) | Media | Medio | Fallback opaco obligatorio (AC-RV-08); matriz de navegadores de NFR-06; verificación con la función desactivada | `frontend` + `qa` |
| R-RV-05 | **El foco se recorta** por el radio de la cápsula o por `overflow: hidden` en contenedores con radio | Media | Alto | AC-RV-09; padding interno suficiente; prohibido `overflow: hidden` en contenedores con focos | `frontend` |
| R-RV-06 | **Deriva documental**: `design/01` prohíbe glass y limita radios a 8 px; si no se versiona, `revisor` rechaza el cambio o se implementa contra dos verdades | Alta | Medio | `diseno` publica revisión de `01-sistema-visual.md`, `tokens.json` y `03-paginas-y-componentes.md` **antes** de implementar; M-RV-12 | `diseno` + `producto` |
| R-RV-07 | **Bento usado para reordenar contenido** (`order`, `grid-auto-flow: dense`), rompiendo el orden de lectura (SC 1.3.2) | Media | Alto | AC-RV-13: orden del DOM = orden visual; prohibido `order` y `dense` | `frontend` + `qa` |
| R-RV-08 | **El visual del hero introduce encabezados o texto nuevo** y rompe la jerarquía o el principio de "contenido real" | Media | Medio | AC-RV-12 y AC-RV-14; `aria-hidden`; prohibido inventar métricas en el visual | `diseno` + `revisor` |
| R-RV-09 | **Presión sobre el presupuesto de JS**: se cuela una librería de iconos, animación o utilidades | Baja | Alto | AC-RV-28; 4,4 KB de margen hasta 110 KB; cualquier alta exige ADR | `revisor` + `lead` |
| R-RV-10 | **Regresión de contenido disfrazada de diseño**: se "aprovecha" para reescribir textos | Media | Alto | N2, M-RV-11; diff de `src/content/**` vacío | `producto` + `revisor` |
| R-RV-11 | **Lighthouse no reproducible** (en QA previa el navegador estaba bloqueado por permisos) y el 1.00 sigue sin evidencia | Media | Medio | Ejecutar desde la sesión del `lead` o en CI; guardar informe con fecha y URL en `docs/qa/`; si no se puede, se declara "no verificado" (no se afirma 1.00) | `qa` + `lead` |
| R-RV-12 | **CLS por el visual y las cabeceras de tarjeta** sin altura reservada (fuente, rejilla asimétrica, badges que envuelven) | Media | Medio | Alturas y proporciones reservadas; CLS ≤ 0,01 como gate | `frontend` + `qa` |

### 6.2 Supuestos

| ID | Supuesto | Si es falso |
|---|---|---|
| S-RV-01 | El usuario aprueba el rediseño como **cambio de presentación** y acepta que `diseno` modifique radios, cabecera y breakpoint del hero | Se detiene la implementación y se renegocia alcance con el `lead` |
| S-RV-02 | Los **235 tests** y el **Lighthouse 1.00 declarado** son la línea base correcta de `feat/portfolio-mvp` | Se re-mide la línea base antes de comparar; ninguna métrica se da por buena sin medir (D-21) |
| S-RV-03 | `Project.cover` y `Profile.photo` **seguirán ausentes** durante el rediseño (contenido provisional, `noindex`) | Las rutas con `cover` deben cumplir AC-RV-15 sin retrabajo del layout |
| S-RV-04 | No habrá contenido real durante el rediseño: los `[PENDIENTE]` permanecen | Cualquier texto nuevo entra por `producto` y `content:check`, no por el rediseño |
| S-RV-05 | `backdrop-filter` está disponible en los navegadores de NFR-06 (con prefijo en Safari) | El fallback opaco es el estado por defecto; se revisa la matriz |
| S-RV-06 | La CSP `style-src 'self'` no cambia: todo el estilo va a clases y tokens, sin `style` en línea | Si se necesitara estilo inline, se requiere decisión de `arquitecto` (hash de estilo) — fuera de alcance |
| S-RV-07 | El presupuesto de CSS (20 KB) absorbe Bento, radios y blur; hoy hay 6,3 KB | Si se supera, se recorta el efecto (menos blur, menos celdas) antes que subir el presupuesto |
| S-RV-08 | El rediseño no reabre accesibilidad ya auditada: no se cambia el patrón de teclado, foco ni anuncios | Cualquier cambio de patrón exige revisión de `design/05-accesibilidad.md` |
| S-RV-09 | `npm run smoke` puede ejecutarse contra el artefacto de la rama (preview local o staging) | Se documenta como "no verificable" con motivo, sin firmar el gate |

---

## 7. Trazabilidad criterio → pantalla/componente → verificación

| Criterio | Pantalla / componente | Verificación prevista (QA) | Herramienta / evidencia |
|---|---|---|---|
| AC-RV-01 | `src/styles/tokens.css`, `tokens.json` | Diff de color contra `feat/portfolio-mvp` | `git diff` + extracción de variables |
| AC-RV-02 | Todo `src/**` | Búsqueda de literales de color | `grep -RInE "#[0-9a-fA-F]{3,8}|rgba?\(|oklch\("` |
| AC-RV-03 | Sistema de color | Recalcular C1–O14 | Contrast checker + tabla de `tokens.json` |
| AC-RV-04 | `Button`, `Field`, `Card`, `Badge`, `Header` | Inspección de radios computados por elemento | DevTools + revisión de utilidades |
| AC-RV-05 | Superficies globales | Revisión de fondos, bordes y sombras | Inspección + `grep` de `box-shadow`/`filter` |
| AC-RV-06 | `Header` (9 rutas) | Cápsula visible, sticky, sin cubrir anclas | Manual 1024/1280/1440 + teclado |
| AC-RV-07 | `Header` + contenido | Contraste con contenido bajo la cápsula, 2 temas | Medición sobre píxel + axe |
| AC-RV-08 | `Header` | Fallback sin `backdrop-filter` | DevTools (desactivar la función) |
| AC-RV-09 | Enlaces de la cápsula | Foco completo y orden de tabulación | Recorrido de teclado + capturas |
| AC-RV-10 | `MobileMenu` | Foco atrapado, `Escape`, retorno, scroll bloqueado | Manual a 320 px |
| AC-RV-11 | `/` hero | Rejilla 7/5 y apilado | Manual 320/360/480/768/1024/1280/1440/1920 |
| AC-RV-12 | `/` visual del hero | 0 imágenes, `aria-hidden`, altura reservada | Inspección del HTML pre-renderizado |
| AC-RV-13 | `/`, `/sobre-mi/` "Cómo trabajo" | Contenido igual, spans, numeración decorativa | Diff de texto + inspección |
| AC-RV-14 | `/` jerarquía | Un H1, sin encabezados nuevos | axe + outline de encabezados |
| AC-RV-15 | `ProjectCard` | Cabecera CSS sin `img`; altura estable | Inspección + capturas lado a lado |
| AC-RV-16 | `ProjectCard` | Semántica y anidamiento de enlaces | axe + revisión de DOM |
| AC-RV-17 | `/proyectos/` | Filtro, contador, vacío, aviso | Prueba funcional + test existente |
| AC-RV-18 | `/` servicios | 2×2, iconos inline decorativos | Manual + inspección de DOM |
| AC-RV-19 | Caso de estudio | 5 secciones, 68ch, nav, H1 único | Manual + axe |
| AC-RV-20 | `/contacto/` | Campos, microcopy, estados, honeypot | Test `ContactPage` + manual 422/429/5xx |
| AC-RV-21 | Privacidad, gracias, 404 | Estructura, `noindex`, 404 real | `verify:build` + `serve:dist` |
| AC-RV-22 | 9 rutas × 2 temas | Contraste y axe | axe + Lighthouse + medición manual |
| AC-RV-23 | Global | Movimiento reducido | DevTools (emular `prefers-reduced-motion`) |
| AC-RV-24 | Global | Foco y objetivos táctiles | Teclado + medición de cajas |
| AC-RV-25 | Global | Zoom 200 %, 320–1920 px | Manual + DevTools |
| AC-RV-26 | `print.css` | Impresión de `/`, `/sobre-mi/`, caso | Vista previa de impresión / PDF |
| AC-RV-27 | `dist/`, `deploy/.htaccess` | Sin `style` inline, hashes intactos | `npm run verify:build` |
| AC-RV-28 | `package.json` | 0 altas | Diff + lockfile |
| AC-RV-29 | `dist/assets` | Peso gzip por ruta | Medición del artefacto |
| AC-RV-30 | Pipeline | `ci` y `smoke` | Ejecución con log adjunto |
| AC-RV-31 | Suite | ≥ 235 tests, 0 skip | `npm run test` + diff de tests |
| AC-RV-32 | 9 rutas | Lighthouse móvil | Informe archivado en `docs/qa/` |

**Fuera de este documento:** la actualización material de `04-trazabilidad.md` (filas REQ-01…REQ-11 → rediseño) y del sistema visual corresponde al `lead` y a `diseno`; aquí queda la matriz criterio → pantalla → verificación que `qa` puede ejecutar sin más contexto.

---

## 8. Preguntas al `lead`

No bloquean la planificación: cada una lleva opción recomendada y se resuelve como supuesto si no hay respuesta.

| ID | Pregunta | Impacto | Opción recomendada |
|---|---|---|---|
| P-RV-01 | ¿Se confirma que `diseno` versiona `01-sistema-visual.md`, `tokens.json` y `03-paginas-y-componentes.md` con D-RV-02/03/04 antes de implementar? | Sin versión, `revisor` rechaza el cambio por contradicción documental (R-RV-06) | Sí: revisión del sistema visual como primer entregable del rediseño |
| P-RV-02 | ¿Se acepta el riesgo de contraste de la cápsula translúcida o se prefiere cápsula opaca con sombra? | Legibilidad y medición (R-RV-01) | Translúcida con opacidad ≥ 80 % y fallback opaco, medida con axe antes de cerrar |
| P-RV-03 | ¿El rediseño entra en la misma rama `feat/portfolio-mvp` o se abre `feat/visual-redesign`? | Historial y rollback | Rama nueva `feat/visual-redesign`, y el MVP queda como referencia medible |
| P-RV-04 | ¿Se admite un aumento de CSS hasta 12 KB gzip si el efecto lo justifica? | Presupuesto (hoy 6,3 KB de 20 KB) | No hace falta: hay 13,7 KB de margen; mantener 20 KB |
| P-RV-05 | ¿Quién ejecuta Lighthouse si el navegador sigue bloqueado para subagentes? | M-RV-01…04 y AC-RV-32 | El `lead` o CI; el informe se archiva en `docs/qa/` |

---

## 9. Verificación de este documento

| Qué | Cómo | Responsable |
|---|---|---|
| El rediseño no cambia alcance funcional | Cada criterio se contrasta con `02-alcance.md` y `03-historias.md`: no añade REQ ni US | `producto` |
| Ningún criterio exige contenido nuevo | Revisión de §3 y §4 contra `src/content/**` | `producto` + `revisor` |
| Conflictos con `docs/design/` resueltos | D-RV-02/03/04 reflejados en la revisión del sistema visual | `diseno` |
| Decisiones consolidadas en el registro vivo | `lead` traslada D-RV-01…12 a `05-preguntas.md` como D-34…D-45 | `lead` |
| Los criterios son ejecutables | `qa` recorre AC-RV-01…32 y marca ✅/❌ con evidencia | `qa` |
