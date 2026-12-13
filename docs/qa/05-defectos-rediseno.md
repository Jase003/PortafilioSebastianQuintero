# QA · Defectos del rediseño visual

**Producto:** Portafolio web profesional de Sebastián Quintero
**Rama:** `feat/bento-glass-redesign` · **Artefacto verificado:** snapshot del árbol en `f2bb396` (`snapshot tree sha256 cfd1178a1f9bc771e0c0b4c77e855a99c6e106c9d240f47c1207abc301e6419a`)
**Fecha:** 2026-12-13 · **Autor:** `qa`
**Informe asociado:** [`04-informe-rediseno.md`](./04-informe-rediseno.md)

Sin bloqueantes ni altos. **3 medios** y **8 bajos**. Todos con pasos, criterio afectado y evidencia medida sobre el snapshot. Los IDs de criterio remiten a `docs/requirements/06-rediseno-visual.md` (AC-RV) y `docs/design/07-bento-glass.md` (07) / `04-formulario-y-estados.md` (04).

| ID | Sev. | Criterio | Título |
|---|---|---|---|
| QA-RV-01 | Medio | AC-RV-13 · 06 §3.5 | `/sobre-mi/` no tiene el Bento de “Cómo trabajo” |
| QA-RV-02 | Medio | AC-RV-26 · 06 §3.9 | La impresión conserva cabecera, radios y no evita cortes de página |
| QA-RV-03 | Medio | 04 §5 · 07 §4.8 | El campo con error no muestra el borde de 2 px (una regla `@layer base` la anulan las utilidades) |
| QA-RV-04 | Bajo | AC-RV-04 · 07 §2.1 | El checkbox no tiene radio de 4 px (0 px computado) |
| QA-RV-05 | Bajo | AC-RV-11 | El elemento LCP medido es la propuesta de valor, no el `H1` |
| QA-RV-06 | Bajo | AC-RV-19 | Caso de estudio: sin `rel=prev/next` y prosa a ~76 ch |
| QA-RV-07 | Bajo | 07 §4.1 / AC-RV-09 | Separación entre enlaces de la cápsula de 4 px (diseño: 8 px) |
| QA-RV-08 | Bajo | 07 §6.4 | Falta `scrollbar-gutter: stable`; posible salto al abrir el menú |
| QA-RV-09 | Bajo | AC-RV-02 · N1 | El bloque `@media print` introduce hex fuera de `tokens.css` |
| QA-RV-10 | Bajo | M-RV-12 · AC-RV-05/06 | El texto de AC-RV-05 y AC-RV-06 contradice `07`/`tokens.json` 1.2.0 |
| QA-RV-11 | Bajo | 06 §3.4 · 07 §4.10 | Rutas secundarias sin el tratamiento visual previsto (prev/next, 404/gracias) |

---

## Medios

### QA-RV-01 · `/sobre-mi/` no tiene el Bento de “Cómo trabajo”

- **Criterio afectado:** AC-RV-13 (“Dado que visito `/` y `/sobre-mi/`… en `lg` se disponen en una rejilla de 12 columnas con spans asimétricos”) y 06 §3.5 (“Bento de ‘Cómo trabajo’ coherente con el inicio”).
- **Pasos:** 1) servir el artefacto; 2) abrir `/sobre-mi/` a 1440 px; 3) bajar a “Enfoque de trabajo”; 4) comparar con “Cómo trabajo” de `/`.
- **Esperado:** 3 celdas en rejilla 12 columnas con spans `5/4/3` en `lg`, 2 columnas en `md`, 1 en base, numeración `01–03` `aria-hidden` y superficie `--bg-surface`, igual que el inicio.
- **Actual:** lista vertical `<ul class="mt-4 space-y-3">` con `<li class="border-l-2 border-accent-text pl-4">`; sin rejilla, sin celdas, sin numeración.
- **Entorno:** Chrome 152 headless, 1440/1024/768/360 px, tema claro y oscuro.
- **Evidencia:** HTML/CSS del artefacto (`dist/sobre-mi/index.html`); DOM medido: 3 `<li>` a ancho completo apilados. Contraste y semántica son correctos; el defecto es de composición/alcance.
- **Archivo sospechoso:** `src/pages/about/AboutPage.tsx` (sección `#enfoque-trabajo`, líneas ~77–88).
- **Dirección:** extraer el Bento del inicio a un componente reutilizable (o replicar el mismo `<ol>` con spans y numeración) sin cambiar textos ni orden. **Nota:** 07 §4.10 lo describe como opcional (“puede reutilizar”), pero 06 §3.5 y AC-RV-13 lo incluyen en alcance; manda 06.

### QA-RV-02 · La impresión conserva cabecera, radios y no evita cortes de página

- **Criterio afectado:** AC-RV-26 y 06 §3.9 (“oculta cabecera, navegación, CTAs y skip link… sin sombras ni radios… celdas y tarjetas con `break-inside: avoid`”).
- **Pasos:** 1) abrir `/`, `/contacto/` y un caso de estudio a 1280 px; 2) DevTools → *Rendering* → *Emulate CSS media type: print* (o `Emulation.setEmulatedMedia({media:'print'})`); 3) inspeccionar cabecera, radios y cortes.
- **Esperado:** cabecera ausente; 0 sombras, 0 superficies translúcidas y 0 radios; Bento y tarjetas con `break-inside: avoid`; CTAs ocultos.
- **Actual:** `header` con `display: block` y `visibility: visible`; cápsula con `border-radius: 9999px`; campos `12 px`, aside y tarjetas `16 px`; `break-inside: auto` en Bento y tarjetas; los CTA que son `<a>` siguen visibles. Sí se corrigieron sombras (`box-shadow: none`) y vidrio (`backdrop-filter: none`).
- **Entorno:** Chrome 152, emulación de medio `print`, 1280 px, tema claro.
- **Evidencia:** valores computados en impresión: `headerDisplay=block`, `capsuleRadius=9999px`, `fieldRadius=12px`, `asideRadius=16px`, `cardBreakInside=auto`, `bentoBreak=auto`, `capsuleBackdrop=none`, `buttonDisplay=none`.
- **Archivo sospechoso:** `src/styles/base.css` → `@media print` (bloque final).
- **Dirección:** añadir `header { display: none !important }` (o al menos ocultar marca y enlaces-CTA), `* { border-radius: 0 !important; box-shadow: none !important }`, `article, li { break-inside: avoid }` y ocultar enlaces que actúen como CTA, conservando la impresión de la prosa.

### QA-RV-03 · El campo con error no muestra el borde de 2 px

- **Criterio afectado:** 04 §5 (“Campo con error: borde 2 px + fondo `--bg-surface` + icono + `aria-invalid`”) y 07 §4.8 (`border-2 border-accent-text`).
- **Pasos:** 1) abrir `/contacto/`; 2) pulsar “Enviar mensaje” con el formulario vacío; 3) inspeccionar `#name` y su borde computado.
- **Esperado:** `aria-invalid="true"` + borde **2 px** `--accent-text` (9,73:1 en claro / 5,63:1 en oscuro) + icono + mensaje.
- **Actual:** `aria-invalid="true"` y mensaje con icono correctos, pero el borde computado es **1 px** `rgb(107,107,112)` (`--border-strong`); no cambia de color ni de grosor.
- **Entorno:** Chrome 152, 1280 px, tema oscuro y claro.
- **Evidencia:** `formEmpty` → `invalid=5`, `nameBorderWidth="1px"`, `nameBorderColor="rgb(107,107,112)"`. La regla `input[aria-invalid='true']{border-color:var(--accent-text);border-width:2px}` existe en el CSS generado, pero vive en `@layer base` y las utilidades `border`/`border-line-strong` de la capa `utilities` la sobrescriben.
- **Archivo sospechoso:** `src/styles/base.css` (bloque `@layer base`) y clases de `src/pages/contact/ContactPage.tsx`.
- **Dirección:** mover la regla de error a `@layer utilities`/componentes con la misma especificidad que la utilidad, o aplicarla por clase condicional en el componente (`aria-invalid:border-2 aria-invalid:border-accent-text`) respetando la transición segura de `.control`.

---

## Bajos

### QA-RV-04 · El checkbox no tiene radio de 4 px

- **Criterio afectado:** AC-RV-04 y 07 §2.1 (“el checkbox mantiene 4 px”).
- **Pasos:** 1) `/contacto/`; 2) inspeccionar `#consent` → `border-radius` computado; 3) comparar con un `<input type="checkbox" class="rounded-sm">` de prueba.
- **Esperado:** `4 px` (`rounded-sm` / `--radius-sm`).
- **Actual:** `0 px`. La clase y la variable existen (`--radius-sm: .25rem`, `.rounded-sm{border-radius:var(--radius-sm)}`) pero Chrome no aplica `border-radius` al checkbox nativo (`appearance: auto`); el control de prueba también da `0 px`.
- **Entorno:** Chrome 152.
- **Evidencia:** `consent.radius="0px"`, `appearance="auto"`, `--radius-sm=".25rem"`; probe con la misma clase → `0px`.
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx` (checkbox de consentimiento).
- **Dirección:** si se quiere que sea observable, usar `appearance: none` con borde y marca propios (manteniendo 24×24, foco y `accent-color` como respaldo), o aceptar que la affordance cuadrada nativa cumple y documentarlo en 07.

### QA-RV-05 · El elemento LCP medido es la propuesta de valor, no el `H1`

- **Criterio afectado:** AC-RV-11 (“el H1… sigue siendo el elemento LCP”).
- **Pasos:** 1) emular Slow 4G (1,6 Mbps/150 ms) + CPU 4×; 2) cargar `/`; 3) leer `PerformanceObserver('largest-contentful-paint')` y su `element`.
- **Esperado:** `H1` (nombre) como LCP.
- **Actual:** LCP = `P.mt-6 max-w-2xl text-lg … sm:text-xl` (propuesta de valor), 1456 ms; el `H1` no es el elemento LCP. Ocurre también con el contenido comiteado, así que no lo provoca el cambio de contenido sin comitear.
- **Entorno:** Chrome 152 headless, 375×800, throttling móvil.
- **Evidencia:** `/` LCP **1456 ms**, elemento `P`; `/servicios/`, `/contacto/` y `/proyectos/` también con `P` como LCP (1168–1272 ms). `CLS = 0`.
- **Archivo sospechoso:** `src/pages/home/HomePage.tsx` (orden/tamaño de H1 y entradilla).
- **Dirección:** decisión de `producto`/`diseño`: o se actualiza AC-RV-11 (el LCP es texto del hero y cumple el objetivo de rendimiento), o se refuerza el H1 (mayor tamaño/línea) para que sea el bloque más grande.

### QA-RV-06 · Caso de estudio: sin `rel=prev/next` y prosa a ~76 ch

- **Criterio afectado:** AC-RV-19 (“la navegación anterior/siguiente mantiene `rel=prev/next`” y “la prosa no supera 68ch”).
- **Pasos:** 1) abrir `/proyectos/proyecto-academico-1/`; 2) inspeccionar `nav[aria-label="Otros proyectos"]` y los `rel`; 3) medir el ancho del párrafo y `68ch` en px con la fuente del sitio.
- **Esperado:** enlaces con `rel="prev"`/`rel="next"`; párrafo ≤ 68 ch.
- **Actual:** nav presente pero **0 enlaces con `rel`**; párrafo de **768 px**; `68ch` = **686,4 px** (Inter 16 px) → **≈ 76 ch**.
- **Entorno:** Chrome 152, 1280 px.
- **Evidencia:** `relPrev=0`; `paragraphWidth=768`, `chPx=686,4`, `fontSize=16px`, contenedor `max-w-3xl` (768 px).
- **Archivo sospechoso:** `src/pages/project-detail/ProjectDetailPage.tsx` (nav líneas 112–127; contenedor `max-w-3xl` línea 99).
- **Dirección:** añadir `rel` a los enlaces de navegación y limitar la prosa a `max-w-[68ch]` (o `--container-prose`). Ambos son preexistentes: no los introdujo el rediseño, pero AC-RV-19 los exige.

### QA-RV-07 · Separación entre enlaces de la cápsula de 4 px

- **Criterio afectado:** 07 §4.1 (`gap-2`, 8 px, para que el anillo no toque al vecino) y AC-RV-09.
- **Pasos:** 1) `/` a 1280 px; 2) enfocar el segundo enlace de la nav con teclado; 3) medir la distancia al enlace anterior y observar el anillo.
- **Esperado:** 8 px entre enlaces; cada anillo completo y separado.
- **Actual:** `gap: 4px` (clase `gap-1`); el anillo mide 2 px + offset 2 px y toca el borde del enlace contiguo. No se recorta (la cápsula no tiene `overflow: hidden`).
- **Entorno:** Chrome 152, 1280 px.
- **Evidencia:** `gapToPrev=4`; anillo `rgb(136,0,0) solid 2px`, offset `2px`, `insideCapsule=true`.
- **Archivo sospechoso:** `src/components/layout/Header.tsx` (nav principal).
- **Dirección:** `gap-2` en la nav (y ajustar padding si el ancho a 1024 justo cabe).

### QA-RV-08 · Falta `scrollbar-gutter: stable`

- **Criterio afectado:** 07 §6.4 (“`html { scrollbar-gutter: stable; }` evita el salto de ancho al abrir el diálogo y bloquear el scroll”).
- **Pasos:** 1) escritorio con barra de scroll clásica; 2) abrir el menú a <1024; 3) observar el desplazamiento horizontal del contenido al bloquear el scroll.
- **Esperado:** sin salto de 15 px al abrir/cerrar el menú.
- **Actual:** la propiedad no existe en `base.css` ni en el CSS generado. El bloqueo (`html.scroll-locked`) sí funciona.
- **Entorno:** NO VERIFICABLE en headless (Chrome oculta la barra); ausencia comprobada por `grep` y CSS generado.
- **Evidencia:** `scrollbar-gutter` → 0 ocurrencias en `src/`; `html` computa `overflow: hidden` solo al abrir el menú.
- **Archivo sospechoso:** `src/styles/base.css`.
- **Dirección:** añadir `html { scrollbar-gutter: stable; }` y verificar el ancho de la cápsula.

### QA-RV-09 · El bloque `@media print` introduce hex fuera de `tokens.css`

- **Criterio afectado:** AC-RV-02 / N1 (“el único archivo con literales de color es `tokens.css`”).
- **Pasos:** 1) `grep` de hex en `src/**`; 2) comparar con `feat/portfolio-mvp`.
- **Esperado:** 0 literales de color fuera de `tokens.css`.
- **Actual:** `base.css` conserva el bloque print preexistente (`#FFFFFF/#000000/#333333/#CCCCCC`) y el fix `5d561a2` añade `.glass-surface { background:#FFFFFF; border-color:#CCCCCC }`. `#CCCCCC` no es un token canónico.
- **Entorno:** inspección estática del artefacto.
- **Evidencia:** `git grep -nIE "#[0-9a-fA-F]{3,8}" src` → solo `tokens.css` y `base.css:380-420` (print).
- **Archivo sospechoso:** `src/styles/base.css` (`@media print`).
- **Dirección:** mover los valores de impresión a variables (o reutilizar `--bg-primary`/`--border-subtle`) para que el criterio “solo `tokens.css`” sea literal, o documentar la excepción en 06.

### QA-RV-10 · El texto de AC-RV-05 y AC-RV-06 contradice `07`/`tokens.json` 1.2.0

- **Criterio afectado:** M-RV-12 (0 contradicciones documentales) y coherencia de AC-RV-05/AC-RV-06 con el diseño vigente.
- **Pasos:** 1) leer AC-RV-05 (“la única sombra nueva es `--shadow-sm` en la cápsula y `--shadow-md` al diálogo”) y AC-RV-06 (“a 1280 px… el botón ‘Menú’ sigue presente”); 2) comparar con `tokens.json` 1.2.0 (`--shadow-control/elevated`, sin `--shadow-sm/md`) y 07 §2.2/§4.1 (cápsula y diálogo con `elevated`; “Menú” solo <`lg`).
- **Esperado:** criterios y diseño dicen lo mismo.
- **Actual:** el código sigue `07`/`tokens.json` (correcto por precedencia), pero los AC quedan literalmente incumplibles. Es deriva documental, no defecto de implementación.
- **Entorno:** lectura documental.
- **Evidencia:** `tokens.json` 1.2.0 no define `--shadow-sm`; 07 §4.1 oculta “Menú” en `lg`; la implementación computa `shadow-elevated` y `Menú` oculto a 1024 px.
- **Archivo sospechoso:** `docs/requirements/06-rediseno-visual.md` (AC-RV-05/06).
- **Dirección:** actualizar AC-RV-05/06 para referenciar `--shadow-elevated` y el comportamiento <`lg`, o registrar la excepción en 07. Responsable: `producto`/`lead`.

### QA-RV-11 · Rutas secundarias sin el tratamiento visual previsto

- **Criterio afectado:** 06 §3.4 (“navegación anterior/siguiente con superficie y radio” en el caso de estudio) y 07 §4.10 (prev/next como tarjetas; 404/gracias con tarjeta `rounded-card`; `/sobre-mi/` con habilidades en celdas).
- **Pasos:** 1) abrir un caso de estudio y el 404; 2) comparar con §3.4/§4.10.
- **Esperado:** prev/next con superficie y radio; 404 y gracias como tarjeta `rounded-card`; CTA “Ver proyectos” primario en 404/gracias.
- **Actual:** prev/next siguen siendo enlaces de texto separados por un borde superior; 404 y gracias son prosa con botones (el primario es “Volver al inicio”, no “Ver proyectos”); `/sobre-mi/` conserva el texto y el CV con radio, pero sin celdas de habilidades.
- **Entorno:** Chrome 152, 1280/360 px, ambos temas.
- **Evidencia:** HTML del artefacto (`nav` sin tarjetas; 404/gracias sin contenedor con radio); no afecta textos, rutas ni `noindex` (AC-RV-21 se cumple).
- **Archivo sospechoso:** `src/pages/project-detail/ProjectDetailPage.tsx`, `src/pages/not-found/NotFoundPage.tsx`, `src/pages/contact-thanks/ThanksPage.tsx`, `src/pages/about/AboutPage.tsx`.
- **Dirección:** aplicar radios/superficies previstos sin cambiar copy ni CTA salvo decisión de `producto`.

---

## Criterios no verificables (no son defectos)

| Criterio | Motivo |
|---|---|
| **AC-RV-32** Lighthouse 1,00 | `lighthouse` no instalado; se midieron LCP/CLS/TBT y axe, pero no se firma el 1,00 |
| **AC-RV-08** (runtime sin `backdrop-filter`) | No hay conmutador fiable; se verificó el bloque `@supports` en el CSS |
| Fallbacks `color-mix` / `forced-colors` / `prefers-contrast` en runtime | Sin emulación fiable en headless |
| Navegadores Firefox/WebKit/iOS/Android reales | Sin Playwright/dispositivos (requiere aprobación) |
| Transporte real del formulario | `:3000` ocupado por otro servicio; se validó la UI con `Response` |
| INP y zoom 200 % real | Sin instrumentación / aproximado por ancho de 640 px |
