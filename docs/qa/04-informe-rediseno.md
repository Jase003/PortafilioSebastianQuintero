# QA · Informe de verificación del rediseño visual (Bento Grid + Glass sutil)

**Producto:** Portafolio web profesional de Sebastián Quintero
**Rama:** `feat/bento-glass-redesign` (base `feat/portfolio-mvp`)
**Alcance funcional del brief:** commits `c2a09ae..51f0937`
**Estado real verificado:** **snapshot congelado del árbol de trabajo en `f2bb396`** (14 commits desde `feat/portfolio-mvp`; el HEAD siguió después hasta `5296153`, ver nota de proceso) + cambios sin comitear de contenido (`src/content/profile.ts`)
**Fecha:** 2026-12-13 · **Autor:** `qa`
**Documentos usados como contrato:** `docs/requirements/06-rediseno-visual.md` (06), `docs/design/07-bento-glass.md` (07), `docs/design/01-sistema-visual.md`, `docs/design/03-paginas-y-componentes.md`, `docs/design/04-formulario-y-estados.md` (04), `docs/design/05-accesibilidad.md` (05), `docs/design/tokens.json` y `docs/architecture/01-stack.md`.

> **Nota de proceso (deriva del entorno).** Al iniciar la verificación el HEAD era `51f0937`, como indicaba el brief. **Durante la ejecución la rama avanzó con varios commits** (`585cfcc`, `da9e35e`, `5d561a2`, `a83b98c`, `eec514d`, `f2bb396` y, ya al cerrar el informe, `034de42` y `5296153`) que corrigen hallazgos de `revisor` y alinean la documentación de diseño, y el `dist/` se reconstruyó varias veces; además aparecieron cambios sin comitear de `diseno` y del autor en `src/content/profile.ts`. Al detectar que el artefacto cambiaba bajo la medición, **se congeló un snapshot** (copia del árbol sin `node_modules`, `dist` ni `.git`, con `node_modules` por *junction*), se construyó allí y **todas las cifras de este informe se midieron contra ese snapshot**, inmutable antes y después de la batería:
> `snapshot tree sha256 = cfd1178a1f9bc771e0c0b4c77e855a99c6e106c9d240f47c1207abc301e6419a` (100 archivos de `src/ scripts/ api/ shared/ public/ deploy/` + configs).
> Los dos commits posteriores al snapshot (`034de42`: documentación de diseño; `5296153`: `z-index` del skip link `100→50` y tamaño del icono de tema `18→20 px`) no alteran ninguno de los ítems medidos aquí. Las mediciones intermedias sobre `51f0937` se descartaron cuando el código cambió (mismo criterio que `03-regresion-ciclo2.md` §9.1). Si el `lead` necesita el veredicto sobre un HEAD posterior a `f2bb396`, basta repetir E1–E4 y la regresión de §11.

---

## 1. Veredicto

### **APROBADO CON OBSERVACIONES**

- **Bloqueantes:** 0 · **Altos:** 0.
- **Medios:** 3 (`QA-RV-01`, `QA-RV-02`, `QA-RV-03`).
- **Bajos:** 8 (`QA-RV-04` … `QA-RV-11`).
- **Criterios AC-RV:** **24 cumplidos**, **5 parciales** (`AC-RV-02`, `AC-RV-04`, `AC-RV-11`, `AC-RV-19`, `AC-RV-20`), **2 no cumplidos** (`AC-RV-13` en `/sobre-mi/` y `AC-RV-26` impresión) y **1 no verificable** (`AC-RV-32`, Lighthouse no instalado).

El rediseño es sólido en lo que más riesgo tenía: **paleta intacta**, vidrio acotado a la cápsula y con **contraste medido sobre el peor caso real** (`#D6D6D6` claro / `#282828` oscuro), **0 violaciones de axe en 18 auditorías**, **0 desbordamientos en 54 combinaciones de ancho × ruta**, foco completo sin recorte, menú móvil con foco atrapado y retorno, `prefers-reduced-motion` neutralizado, y **CI + smoke en verde con 235 tests y 0 skip**. No hay librerías, fuentes ni imágenes nuevas y la CSP sigue intacta.

Lo que impide el cierre limpio son dos criterios de aceptación que **no se ejecutaron** (`AC-RV-13` en la ruta secundaria `/sobre-mi/` y `AC-RV-26` en impresión), un **borde de error que no se aplica por orden de capas CSS** (la regla existe y la anulan las utilidades), y detalles acotados (checkbox 4 px, LCP, `rel=prev/next`, `scrollbar-gutter`, deriva documental). **Si el `lead` considera `AC-RV-13` y `AC-RV-26` contractuales sin excepción, deben corregirse antes del merge y el veredicto pasaría a CAMBIOS REQUERIDOS** (ver §10.2).

---

## 2. Evidencia ejecutada

| # | Comando / método | Resultado real (snapshot `cfd1178a…`) |
|---|---|---|
| E1 | `npm run ci` (typecheck → lint → content:check → test → build → sitemap → verify:build) en el snapshot | **Verde, exit 0.** `content:check OK — 2 proyectos, 4 servicios, 6 rutas`; **19 archivos / 235 tests pasados, 0 skip**; SSG de 10 documentos; `postbuild: .htaccess (example.com, 3 hashes CSP)`, `version.json (0.1.0)`; `sitemap: 8 URLs`; `verify:build OK — 9 páginas` |
| E2 | `npm run smoke` con `BASE_URL=http://127.0.0.1:4321` (snapshot servido con `serve:dist`) | **`smoke OK — 13 comprobaciones`**. `api/health` omitido: en `:3000` responde otro servicio (`Farmanimal API`) |
| E3 | `npm run build` + suma gzip nivel 9 de los `.js` referenciados por `dist/index.html` | Inicial **106,76 KB** (`vendor-react` 95,39 + `app` 11,37) · CSS **6,62 KB** · fuente 47,23 KB |
| E4 | Chrome 152 *headless* vía CDP (WebSocket), `axe-core 4.11` inyectado en cada documento | **18 auditorías (9 rutas × 2 temas): 0 violaciones** |
| E5 | Medición de contraste WCAG 2.2 + **muestreo de píxel compuesto** de la cápsula en captura PNG (peor caso: negro sólido detrás en claro, blanco sólido en oscuro) | Vidrio claro **#D6D6D6**, oscuro **#282828**; ratios en §4.1 |
| E6 | Reflow: 320/360/768/1024/1440/1920 × 9 rutas; 640 px (≈200 % de 1280) × 5 rutas; espaciado de texto a 320; horizontal 800×360 | **54/54 sin `scrollWidth > clientWidth`**; 640/640 en 5 rutas; 320/320 con text-spacing; 800/800 horizontal |
| E7 | Teclado con `Input.dispatchKeyEvent` (CDP) | Skip link primero, 12 paradas en orden visual; anillo `2 px` + offset `2 px`; `Enter` en skip → `MAIN#contenido` y `#contenido`; cambio de ruta → foco en `MAIN#contenido` y anuncio `Página cargada: Proyectos` |
| E8 | Menú móvil a 360 px; `Escape`; cruce a `lg` con el menú abierto | Abre con foco en “Inicio” (dentro del diálogo), `aria-expanded=true`, `html.scroll-locked` y `overflow:hidden`; `Escape` cierra, devuelve el foco al botón “Menú” y retira el bloqueo; al pasar a 1100 px se cierra y desbloquea |
| E9 | `Emulation.setEmulatedMedia`: `prefers-reduced-motion`, `print` | `.pulse-dot` → `animation-name: none`; `transition-duration: 1e-05s`; hover sin `translateY`; impresión en §4.5 |
| E10 | Formulario: validación cliente real + `window.fetch` sustituido por `Response` para `422/429/500/200`; HTML pre-renderizado para el envío sin JS | Estados y anuncios correctos (§4.6); `action="/api/contact" method="post"` en el artefacto; transporte real **NO VERIFICABLE** |
| E11 | Artefacto: CSP, hashes, estilos inline, sitemap, 404, `version.json` | **3 hashes únicos declarados = 3 usados**; **0 `style` inline / 0 `<style>`**; `style-src 'self'`; 404 real con `noindex`; sitemap 8 URLs; `version.json` 0.1.0 |
| E12 | Comparación programática de tokens contra `feat/portfolio-mvp` (`git show` + JSON parse) | Los 14 valores de color y los 4 derivados son **idénticos**; `tokens.json` 1.2.0 solo cambia metadatos y `--container-page` |
| E13 | PerformanceObserver con Slow 4G (1,6 Mbps / 150 ms RTT) + CPU 4× | `/` LCP **1456 ms**, `/servicios/` 1252 ms, `/contacto/` 1272 ms, `/proyectos/` 1168 ms; **CLS 0**; TBT 0–72 ms |
| E14 | Consola y red en sesión limpia (9 rutas) | **0 errores**, 0 fallos de red |

**Métodos:** scripts CDP propios en `docs/qa/.tmp/` (eliminados al cerrar), `npm run ci`, `npm run smoke`, `serve:dist` del snapshot en un puerto libre (`:4190` está en la lista de *puertos bloqueados* de `fetch`/undici; se usó `:4321`), lectura del artefacto y de los tokens. **No se modificó código, tests ni documentación de otros roles**; solo se escribe en `docs/qa/`.

---

## 3. Matriz de criterios de aceptación (AC-RV-01 … AC-RV-32)

Leyenda: ✅ cumple · ⚠️ cumple parcial / con observación · ❌ no cumple · ⏳ no verificable.

| AC | Estado | Evidencia / observación |
|---|---|---|
| **AC-RV-01** 14 hex canónicos | ✅ | `tokens.json`: valores de `color` y `colorDerived` idénticos a `feat/portfolio-mvp` (comparación programática, 100 % iguales). `tokens.css`: diff **solo aditivo** en `:root`/`[data-theme='dark']`; ningún hex canónico cambia. `tokens.json` sube a 1.2.0 solo por metadatos y `--container-page` (75→64 rem) |
| **AC-RV-02** ningún color nuevo | ⚠️ | 0 hex en `.tsx`; 0 `rgb()/hsl()/oklch()` en `src` fuera de `tokens.css`; translucidez solo con `color-mix` de `--bg-primary`/`--text-secondary` y alfas de `--overlay-scrim`/sombras. **Excepción:** el bloque `@media print` de `base.css` conserva hex preexistentes (`#FFFFFF/#000000/#333333/#CCCCCC`) y el fix `5d561a2` añadió `.glass-surface { background:#FFFFFF; border-color:#CCCCCC }` (print). Es un literal fuera de tokens (ver `QA-RV-09`) |
| **AC-RV-03** ratios AA | ✅ | Pares base recalculados desde tokens sin cambios: C texto 21,00 / 19,92; secundario 7,73 / 7,33; acento 10,26 / 9,73; borde 3,26 / 3,09; foco 10,26 / 9,73. Oscuro: 19,80 / 18,42; 7,85 / 7,30; 6,05 / 5,63; 3,74 / 3,48; 6,05 / 5,63; blanco/acento 10,26 y 7,20. Vidrio en §4.1 |
| **AC-RV-04** geometría | ⚠️ | Controles `12 px` (inputs/select/textarea/botones/toggle), tarjetas `16 px`, ventana de código y CTA final `20 px`, badges y cápsula `9999 px`, menú móvil `20 px`, `code` en línea `4 px`. **Checkbox: `0 px`** (ver `QA-RV-04`) |
| **AC-RV-05** superficies/elevación | ✅ | Solo `--bg-primary`/`--bg-surface`; bordes 1 px `--border-line`; sombra `--elevation-elevated` en cápsula/código/hover; sin sombras de color, `text-shadow` ni `drop-shadow`. **Conflicto documental:** el texto de AC-RV-05 habla de `--shadow-sm` y `--shadow-md`, pero `tokens.json` 1.2.0 y 07 §2.2 definen `--shadow-control/elevated` (ver `QA-RV-10`) |
| **AC-RV-06** cápsula flotante | ✅ | Cápsula `sticky`, `top: 8 px`, radio `9999 px`, `backdrop-filter: blur(12px)`, borde 1 px, sombra; a 1280 px: marca + 5 enlaces + tema + CV; “Menú” oculto ≥`lg` (07 §4.1). Ancla `#enfoque` aterriza a 88 px con cabecera de 72 px (`scroll-padding-top`) |
| **AC-RV-07** contraste de la cápsula | ✅ | Claro: marca 14,45; inactivos 5,32; activo 19,92; anillo 7,06; borde 3,56 sobre vidrio / 4,57 sobre página. Oscuro: 14,74; 5,84; 18,42; 4,51; 4,29 / 5,29. Todos ≥ 4,5 (texto) y ≥ 3 (UI) |
| **AC-RV-08** degradación sin desenfoque | ✅ (inspección) | `@supports not ((backdrop-filter: blur(1px)) or (-webkit-…))` → `background: var(--glass-fallback-bg)`, `border-color: var(--glass-fallback-border)`, `backdrop-filter: none`. Añadidos además fallbacks `color-mix`, `prefers-reduced-transparency/contrast` y `forced-colors` (`5d561a2`). **Runtime sin la función: NO VERIFICABLE** (no hay conmutador CDP fiable) |
| **AC-RV-09** foco no recortado | ✅ | `outline: 2px solid var(--focus-ring); outline-offset: 2px`, sin `border-radius` en la regla; cápsula `overflow: visible`; link de 93×44 dentro de la cápsula con anillo completo. Separación entre enlaces **4 px** (07 pide 8) → los anillos se tocan (`QA-RV-07`) |
| **AC-RV-10** menú móvil | ✅ | Diálogo nativo a 360 px y a 1023 px (breakpoint `lg`): foco al primer enlace, foco atrapado, `Escape` cierra y devuelve foco al disparador, `html.scroll-locked`, panel opaco `20 px`, sin vidrio. A ≥1024 no se abre y la nav completa sustituye al botón |
| **AC-RV-11** hero 7/5 | ⚠️ | Rejilla de **12 columnas** y **7/5** (543 / 377 px, gap 40, contenedor 1024) a 1024/1280/1440; 1 columna con visual debajo a 320/360/768; sin `100vh`/`100svh` en el hero; 2 CTA (“Ver proyectos” primario, “Hablemos” secundario) + enlace CV; sin scroll horizontal. **El elemento LCP medido es el párrafo de propuesta de valor, no el H1** (`QA-RV-05`) |
| **AC-RV-12** visual sin imágenes | ✅ | `aria-hidden="true"`, 0 `img/picture/video/svg`, 0 encabezados, 0 focusables; solo tokens; altura 252 px renderizada en servidor; `CLS = 0`; texto decorativo (ventana `enfoque.ts`) sin métricas ni testimonios |
| **AC-RV-13** Bento numerado | ❌ | **`/`**: 3 celdas con spans `5/4/3` (388/307/225 px), `md` 2 columnas (342/342/704), base 1 columna; números `01–03` `aria-hidden`, radio `full`; `order: 0`. **`/sobre-mi/`**: “Enfoque de trabajo” sigue siendo `<ul class="space-y-3">` con `border-l-2`, sin rejilla ni números → `QA-RV-01` |
| **AC-RV-14** jerarquía | ✅ | `/`: 1 `H1`, “Cómo trabajo” es `H2`, las celdas no añaden encabezados; total de `H1` = 1 en las 9 rutas |
| **AC-RV-15** cabecera de proyecto | ✅ | `.project-visual` CSS `aspect-ratio 5/2`, `aria-hidden`, 0 texto, `img` = 0; altura 187 px idéntica en la rejilla; patrón de tokens |
| **AC-RV-16** semántica de tarjeta | ✅ | `article`; título en `H2` con enlace; enlaces secundarios fuera del enlace del título (2 enlaces por tarjeta); sin `div` clicable ni `role="link"`; tecnologías en `<ul aria-label="Tecnologías" role="list">`; enlace final con `.sr-only` con el título |
| **AC-RV-17** filtros y estados | ✅ | Filtro nativo: 2 → 0 tarjetas con “No hay proyectos con ese filtro”, botón “Limpiar filtro” operativo y retorno a 2; contador en `role="status"` (“2 proyectos en esta vista” / “0 proyectos en esta vista”); nota de construcción no aplica con 2 proyectos |
| **AC-RV-18** servicios 2×2 | ✅ | 2×2 desde 768 px (cuatro tarjetas en 342×2 y 470×2) y 1 columna en móvil; **4 SVG inline** `24×24`, `stroke-width 1,75`, `currentColor`, `aria-hidden`, `focusable="false"`; sin sprite/fuente; glifo de reserva por índice |
| **AC-RV-19** caso de estudio | ⚠️ | 5 secciones en orden y con los mismos títulos; 1 `H1`; `nav[aria-label="Otros proyectos"]` presente; 0 imágenes. **`rel=prev/next` ausente** (0 enlaces con `rel`) y **prosa a 768 px ≈ 76 ch** (> 68 ch). Ambos preexistentes, no introducidos por el rediseño (`QA-RV-06`) |
| **AC-RV-20** formulario intacto | ⚠️ | Campos, etiquetas, orden, `required`, `autocomplete`, `inputmode`, honeypot fuera de flujo (`absolute -left-[9999px]`, contenedor 1×1) y enlace de privacidad `target="_blank" rel="noopener noreferrer"` intactos; **0 `backdrop-filter`** en el formulario; estados `422/429/500/200` y anuncios verificados. **Borde de error de 1 px, no 2 px** (`QA-RV-03`). Envío sin JS: HTML con `action`/`method` correctos; transporte real **NO VERIFICABLE** |
| **AC-RV-21** privacidad/gracias/404 | ✅ | Privacidad con su estructura y ancho; gracias y 404 con `noindex` y textos; `/ruta-que-no-existe/` → **HTTP 404 real** con cabecera/pie rediseñados |
| **AC-RV-22** dos temas | ✅ | axe **0/18**; contraste medido en ambos temas (§4.1); cápsula y menú incluidos; no hay pares nuevos bajo el mínimo |
| **AC-RV-23** reduced motion | ✅ | Con `prefers-reduced-motion: reduce`: `.pulse-dot` `animation-name: none`, duraciones `0,01 ms`, hover sin `translateY`, segmento de servicio sin transición; estados finales visibles; blur estático |
| **AC-RV-24** foco y objetivos | ✅ | Anillo 2 px + offset 2 px en todo interactivo; skip link primero; nav/toggle/CV/Menú/CTA/campos ≥ 44 px; checkbox 24×24; **enlaces del pie 17 px** (preexistente, excepción de espaciado de 2.5.8) |
| **AC-RV-25** zoom y anchos | ✅ | 320–1920 px sin scroll horizontal; 200 % aproximado a 640 px: nav al menú móvil, grids a 1 columna, `scrollWidth == clientWidth`; text-spacing a 320 px sin desborde; horizontal 800×360 correcto |
| **AC-RV-26** impresión | ❌ | Con `@media print` emulado: `header` **visible** (`display:block`, `visibility:visible`), cápsula con radio `9999 px`, campos/asides/tarjetas conservan `12/16 px`, `break-inside: auto` en Bento y tarjetas, y los CTA que son `<a>` siguen visibles. Sí se corrigieron sombras y translucidez (`box-shadow:none`, `backdrop-filter:none`). Ver `QA-RV-02` |
| **AC-RV-27** CSP y estilos | ✅ | 0 atributos `style` y 0 `<style>` en 10 documentos; `style-src 'self'`; **3 hashes únicos declarados y usados** por los 20 scripts inline ejecutables (el bloque JSON-LD no ejecutable no requiere hash); `verify:build` verde; sin `unsafe-inline` en directivas (solo 2 menciones en comentarios) |
| **AC-RV-28** 0 librerías | ✅ | `package.json` y `package-lock.json` sin diff en todo el rango; 0 fuentes/imágenes nuevas; 0 CDN |
| **AC-RV-29** presupuesto de peso | ✅ | Inicial **106,76 KB gzip** ≤ 110 y ≤ umbral blando 107 fijado por **D-34** (`f2bb396`); CSS **6,62 KB** (+0,31 sobre 6,31; ≤ 4 KB nuevos y ≤ 20); fuente 47,23 KB; total inicial ≈ 114 KB ≪ 600 |
| **AC-RV-30** pipeline | ✅ | `npm run ci` verde (E1) y `npm run smoke` 13/13 (E2) contra el artefacto del snapshot |
| **AC-RV-31** 235 tests | ✅ | **235 tests en 19 archivos, 0 skip/only/todo**; ningún archivo de test cambia en el rango; `content:check` pasa sin cambios |
| **AC-RV-32** Lighthouse | ⏳ | **NO VERIFICABLE**: `lighthouse` no está instalado (ni local ni en caché de `npx`) y su instalación requiere aprobación. Se midieron LCP/CLS/TBT con PerformanceObserver (§4.4); accesibilidad/SEO/BP se cubren con axe, estructura y artefacto, **pero no se firma el 1,00** |

---

## 4. Mediciones

### 4.1 Contraste del vidrio (peor caso real)

Método: capa sólida inyectada detrás de la cabecera (negro en claro, blanco en oscuro), captura PNG y muestreo del píxel central de la cápsula; contraste WCAG 2.2 con el color de texto computado. Los colores son los tokens; el píxel medido coincide con el composite declarado en 07 §3.3.

| Par | Declarado 07 | Medido | Mínimo | Estado |
|---|---|---|---|---|
| Vidrio claro sobre negro | `#D6D6D6` | **`#D6D6D6`** (214,214,214) | — | ✔ |
| Marca `#000000` / vidrio claro | G1 14,45 | **14,45** | 4,5 | ✔ |
| Enlace inactivo `#52525B` / vidrio claro | G2 5,32 | **5,32** | 4,5 | ✔ |
| Activo `#000000` / `#F8F9FA` | N3 19,92 | **19,92** | 4,5 | ✔ |
| Anillo `#880000` / vidrio claro | G3 7,06 | **7,06** | 3 | ✔ |
| Borde efectivo `#6C6C74` / vidrio claro | G5 3,58 | **3,56** (−0,02 por redondeo 8-bit) | 3 | ✔ |
| Borde efectivo / página blanca | G8 4,57 | **4,57** (cálculo alfa) | 3 | ✔ |
| Vidrio oscuro sobre blanco | `#272727` | **`#282828`** (40,40,40; +1 nivel de 8 bits) | — | ✔ (peor caso equivalente) |
| Marca `#FFFFFF` / vidrio oscuro | G10 14,94 | **14,74** | 4,5 | ✔ |
| Enlace inactivo `#A3A3A3` / vidrio oscuro | G11 5,92 | **5,84** | 4,5 | ✔ |
| Activo `#FFFFFF` / `#141414` | N3 18,42 | **18,42** | 4,5 | ✔ |
| Anillo `#FF4D4D` / vidrio oscuro | G12 4,57 | **4,51** | 3 | ✔ |
| Borde efectivo `#8A8A8A` / vidrio oscuro | G14 4,33 | **4,29** | 3 | ✔ |
| Borde efectivo / página `#0A0A0A` | G15 5,29 | **5,29** (cálculo alfa) | 3 | ✔ |

> Diferencias ≤ 0,06 atribuibles al redondeo del composite a 8 bits; ninguna acerca el par a su umbral (el margen mínimo sigue siendo 1,51 en el anillo oscuro). La opacidad del vidrio es 84 % claro / 88 % oscuro y el borde 80 % (verificado en el CSS y en `tokens.json`), por encima de los umbrales de 07 §3.4.

### 4.2 Tokens y geometría

- Los 14 valores de color y 4 derivados son idénticos a `feat/portfolio-mvp`; `tokens.json` v1.2.0 solo cambia `meta` y `--container-page` (1200→1024 px).
- Radios computados: inputs/select/textarea **12 px**; botones y toggle **12 px**; tarjeta de proyecto y aside del formulario **16 px** (servicios, enfoque y cabecera de proyecto usan `rounded-card`, 16 px); ventana de código y menú móvil **20 px** (el CTA final usa `rounded-card-lg`, 20 px); badges, píldora de disponibilidad, números del Bento y cápsula **9999 px**; `code` en línea **4 px**; **checkbox 0 px** (`QA-RV-04`).
- Único elemento con `backdrop-filter` en cada ruta: `div.glass-surface` de la cabecera. Formulario, tarjetas, prosa, pie, 404 y gracias: **0**.

### 4.3 Rejillas y composición

| Comprobación | Medido |
|---|---|
| Hero 1024/1280/1440 | 12 columnas, texto **543 px** / visual **377 px** (ratio 1,44 ≈ 7/5), gap 40, contenedor 1024 |
| Hero ≤768 | 1 columna, visual debajo (320/360: 280/320 px de ancho; 768: 704/448) |
| Bento `lg` | 388 / 307 / 225 px = **5/4/3**; `md` 342/342/704 (tercera a ancho completo); base 320/320/320 |
| Proyectos | 2 columnas, tarjetas 470 px, cabecera 468×187 px iguales y vacías |
| Servicios | 2×2 a 768 y 1024 (470×2 y 342×2); 4 SVG correctos; `::before` `scaleX(0)` → `scaleX(1)` con `:focus-within` y `:hover` |
| CTA primario por pantalla | `/`: solo “Ver proyectos”; `/proyectos/`: ninguno; `/servicios/`: ninguno; `/contacto/`: “Enviar mensaje” |

### 4.4 Core Web Vitals (1 pasada, Slow 4G + CPU 4×, localhost)

| Ruta | LCP | Elemento LCP | CLS | TBT |
|---|---|---|---|---|
| `/` | **1456 ms** | `P` (propuesta de valor) | **0** | 0 ms |
| `/servicios/` | 1252 ms | `P` (lead) | **0** | 72 ms |
| `/contacto/` | 1272 ms | `P` (lead) | **0** | 0 ms |
| `/proyectos/` | 1168 ms | `P` (lead) | **0** | 0 ms |

LCP ≤ 2,5 s y CLS ≤ 0,01: ✔ en laboratorio. **Lighthouse (puntuaciones) y INP: NO VERIFICABLES** (§8).

### 4.5 Impresión (emulación `print`)

`header` visible; cápsula `border-radius: 9999px`; `box-shadow: none` y `backdrop-filter: none` (corregido); campos `12 px`, aside `16 px`, tarjetas `16 px`; `break-inside: auto`; botones ocultos, **enlaces-CTA visibles**. Resultado: `AC-RV-26` parcial → `QA-RV-02`.

### 4.6 Peso del artefacto (gzip nivel 9)

| Recurso | Medido | Presupuesto | Estado |
|---|---|---|---|
| JS inicial (`vendor-react` 95,39 + `app` 11,37) | **106,76 KB** | ≤ 110 (duro) · ≤ 107 (blando D-34) | ✔ (+1,18 sobre la línea base 105,58; documentado en D-34) |
| `ContactPage` (ruta) | 5,73 KB | — | ✔ |
| Resto de rutas | 0,58–1,58 KB | — | ✔ |
| CSS | **6,62 KB** | ≤ 20 (nuevo ≤ 4) | ✔ (+0,31) |
| Fuente `inter-latin.woff2` | 47,23 KB | ≤ 60 | ✔ |
| HTML inicio | 20,31 KiB | — | ✔ |

---

## 5. Accesibilidad

| Comprobación | Resultado |
|---|---|
| axe-core 4.11, 9 rutas × 2 temas | **0 violaciones / 18 auditorías** |
| Teclado | Skip link primero y visible; orden visual coherente (marca → 5 enlaces → CV → tema → CTA → CV del hero); `Enter` en skip → `MAIN#contenido` |
| Foco | `2 px` sólido + offset `2 px`; sigue el radio del elemento (cápsula y píldoras sin recorte) |
| Cambio de ruta | Foco en `MAIN#contenido`; anuncio `Página cargada: Proyectos` |
| Menú móvil | Foco al primer enlace, trampa nativa, `Escape`, retorno al disparador, scroll bloqueado; se cierra al cruzar a `lg` |
| `prefers-reduced-motion` | Sin pulso (`animation-name: none`), sin `translateY` en hover, transiciones 0,01 ms |
| Objetivos | Nav/CTA/campos/botones ≥ 44 px; checkbox 24×24; enlaces del pie 17 px (preexistente, excepción 2.5.8) |
| Zoom 200 % / 320 px | Sin scroll horizontal ni pérdida de contenido; nav al menú móvil |
| Semántica | 1 `H1` por ruta; landmarks (`header/nav/main/footer`); listas reales con `role="list"` cuando se quita el marcador; números y visuales decorativos `aria-hidden` |

---

## 6. Regresión y release (artefacto del snapshot)

- **Formulario:** vacío → 1 `alert`, foco en `#name`, 5 `aria-invalid`; `422` → foco `#email`; `429` → botón de envío `aria-disabled="true"` y cuenta atrás; `500` → alerta + “Reintentar”; `200` → foco en `H2` “Mensaje enviado”, `role="status"` con fecha. Sin JS: `form action="/api/contact" method="post"` con campos nativos.
- **404:** estado HTTP 404 real, `noindex`, cabecera y pie.
- **Sitemap/robots:** 8 URLs, `Sitemap:` absoluto; gracias y CV fuera.
- **CSP:** 3 hashes SHA-256 únicos declarados y usados; sin `unsafe-inline`; `style-src 'self'`.
- **`version.json`:** 0.1.0 + `builtAt`.
- **Tests:** 235/235, 19 archivos, 0 skip; sin archivos de test modificados.
- **Dependencias:** 0 altas/bajas.
- **Contenido:** `src/content/**` **sin cambios comiteados**; 57 marcadores `[PENDIENTE]` en el artefacto del snapshot (los cambios sin comitear del autor reducen el recuento desde 63 y están fuera de alcance, §9).

---

## 7. Estado de los seis hallazgos mayores de `revisor`

`revisor` emitió CAMBIOS REQUERIDOS en `docs/review/05-revision-rediseno.md`. El snapshot verificado incluye sus correcciones; se comprobaron:

| Hallazgo | Estado en el snapshot | Evidencia |
|---|---|---|
| REV-RV-01 filtro `featured` eliminado | **Corregido** | `/` muestra **1** tarjeta (solo la destacada) y “Ver los 2 proyectos”; lógica `filter(featured)` restaurada (`da9e35e`) |
| REV-RV-02 `prefers-reduced-motion` inoperante por capas | **Corregido** | `.pulse-dot` `animation-name: none`; reglas movidas a `@layer components` (`5d561a2`) |
| REV-RV-03 `--accent-primary` como borde en oscuro (O13) | **Corregido** | “Enfoque de trabajo” usa `border-accent-text` (`eec514d`); contraste 5,63:1 |
| REV-RV-04 sistema visual sin versionar | **Corregido** | `034de42` versiona `docs/design/01/03/05/06` y `tokens.json` 1.2.0 (sin cambios de valores de color) |
| REV-RV-05 menú abierto + cruce a `lg` sin scroll | **Corregido** | `matchMedia('(min-width: 64rem)')` cierra el diálogo; verificado 360→1100 px: cierra y `html` recupera `overflow: visible` |
| REV-RV-06 JS sobre umbral blando | **Aceptado y documentado** | D-34 re-baseline 107 KB (`f2bb396`); medido **106,76 KB** |

---

## 8. Riesgos no cubiertos / NO VERIFICABLE

| Vacío | Motivo | Qué falta |
|---|---|---|
| **Lighthouse** (Performance/a11y/BP/SEO = 1,00; AC-RV-32, M-RV-01…04) | `lighthouse` no está instalado ni en caché de `npx`; instalar herramientas requiere aprobación | Aprobación para `npx lighthouse` o ejecución del `lead`/CI; archivar informe con fecha, URL y comando |
| **INP** | Sin instrumentación de interacciones | `web-vitals` en producción o Lighthouse con throttling |
| **Firefox, WebKit, Safari/iOS, Android reales** | No hay Playwright en `devDependencies` (requiere aprobación) | Matriz de 3 motores + dispositivo real (NFR-06) |
| **Fallo real de `backdrop-filter` / `color-mix` / `forced-colors` / `prefers-contrast`** | No hay conmutador CDP fiable para desactivar la función o simular contraste alto real | Prueba manual en Windows High Contrast y navegador antiguo (iOS 16.0/16.1) |
| **Lectores de pantalla** | No disponibles | Guion de `05` §13 ejecutado por una persona |
| **Transporte real del formulario** (`422/429/5xx` del API) | `:3000` está ocupado por otro servicio | Release a staging con API real |
| **Zoom 200 % real del navegador** | Aproximado con viewport de 640 px | `Ctrl +` manual |
| **Impresión física/PDF** | Solo emulación de `@media print` | Imprimir a PDF y revisar saltos de página |
| **Impacto de `scrollbar-gutter`** | Chrome headless oculta barras | Prueba visual con barra de scroll en escritorio |
| **Cabeceras HTTP reales** | Sin despliegue | Smoke en staging con `curl -I` |

---

## 9. Observaciones fuera de alcance

1. **Cambios sin comitear del autor en `src/content/profile.ts`** (22 líneas): nueva propuesta de valor, `location` a `[Bogotá, Colombia]`, universidad/programa/semestre, disponibilidad y lista de habilidades. **No forman parte del rediseño** y no se evalúan como defecto; explican los textos vistos en las capturas y que `[PENDIENTE]` baje de 63 a 57. Si se comitean, deben pasar por `producto`/`content:check` y revisarse los criterios de contenido (N2, M-RV-11).
2. **Documentación de diseño** (`01`, `03`, `05`, `06`, `tokens.json` 1.2.0): estaba en edición durante la batería y quedó versionada en `034de42`. No se edita ni se valida como entrega de `diseno`; solo se comprobó que los valores de color de `tokens.json` siguen idénticos y que `--container-page` pasa a 64 rem.
3. **Doble titulación semántica del pie** (`H2` “Navegación” y “Enlaces” dentro de `footer`): preexistente, no rompe la jerarquía (no hay salto de nivel).
4. **Texto decorativo del hero**: la ventana de código dice `JS` y las píldoras dicen `TypeScript`; es `aria-hidden` y no transmite información, pero conviene unificarlo si se toca el contenido.

---

## 10. Decisiones y supuestos

1. **Objetivo verificado:** snapshot del árbol de trabajo en `f2bb396` (no el `51f0937` del brief), porque la rama avanzó durante la ejecución con correcciones del bucle `revisor`. Snapshot inmutable (`cfd1178a…`) y mediciones repetibles; las cifras de estados intermedios se descartaron.
2. **Servidor:** el `dist/` de `:4173` cambió a mitad de la sesión; para las cifras finales se sirvió el `dist/` del snapshot en `:4321`. `:4190` no se usó porque `fetch`/undici lo considera puerto bloqueado.
3. **Tema:** el navegador headless arranca en oscuro; antes de medir colores se fijó `data-theme` y se esperó 600 ms para que terminaran las transiciones de color de 150 ms.
4. **Vidrio:** el peor caso se forzó con una capa sólida detrás de la cabecera y muestreo de píxel en captura; es una ayuda de medición (se retira después) y no altera el HTML/CSS del producto.
5. **Formulario:** los estados de servidor se simulan sustituyendo `window.fetch` por `Response`; se valida la UI, no el transporte. El envío sin JS se valida sobre el HTML pre-renderizado, no contra un API real.
6. **Impresión:** medida con `Emulation.setEmulatedMedia({media:'print'})` y estilos computados, no con impresora física.
7. **Severidad de AC-RV-13 y AC-RV-26:** se clasifican **Medio** por impacto acotado (una ruta secundaria y un modo no principal). Si el `lead` los considera contractuales sin excepción, pasan a **Alto** y el veredicto debe ser CAMBIOS REQUERIDOS (ver §1).
8. **Lighthouse:** no se firma el 1,00. Se reportan LCP/CLS/TBT medidos y la cobertura de axe; no se extrapolan puntuaciones.
9. **Sin cambios de código:** solo se escribió en `docs/qa/`; los scripts de auditoría y los JSON de resultados se eliminaron al cerrar.

---

## 11. Recomendación de regresión y despliegue

**Antes del merge (si se aceptan los medios como condición de cierre):**

1. `npm run ci` y `npm run smoke` sobre el artefacto final (235 tests, 0 skip).
2. Re-verificar únicamente: `/sobre-mi/` (Bento), impresión de `/`, `/contacto/` y un caso, y borde de error del formulario.
3. axe en `/`, `/proyectos/`, `/servicios/`, `/contacto/`, `/sobre-mi/` en ambos temas y contraste de la cápsula si se toca el vidrio.

**Si se corrigen `QA-RV-01/02/03`:** repetir E1–E4, E6, E9–E11 y la matriz de formulario (§6). No hace falta repetir la medición de tokens ni de rejillas si no se tocan `tokens.css`/`base.css`/`HomePage`.

**Despliegue:** el rediseño no añade dependencias ni JS de terceros y mantiene la CSP; el artefacto es publicable a *staging*. Se mantiene la condición de release de contenido (`[PENDIENTE]`, `STRICT_CONTENT=1`), configuración de dominio/API y `noindex` global hasta cerrar el contenido. El rollback visual es limpio: revertir el rango de commits devuelve el MVP sin cambios de datos ni contratos.
