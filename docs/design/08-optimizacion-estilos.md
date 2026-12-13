# 08 · Optimización de estilos y refactor a Presentational / Container

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `diseno` · **Estado:** propuesto para `frontend` (validación de `lead`, `qa` y `revisor`)
**Rama de referencia:** `feat/bento-glass-redesign` · **Alcance:** refactor de estilos y de arquitectura de componentes **sin cambio visual**.
**Base vinculante:** `01-sistema-visual.md` v2.0, `03-paginas-y-componentes.md` v2.0, `05-accesibilidad.md` v1.2, `06-handoff-frontend.md` v1.2, `07-bento-glass.md` v1.0, `tokens.json`, y el código real de `src/pages/**`, `src/components/**` y `src/styles/**`.

> **Precedencia.** Este documento **no redefine** identidad visual, color, tipografía, radios, sombras ni microcopy. Manda en todo lo relativo a *cómo se factoriza y se limpia* el CSS y los componentes. En valores visuales sigue mandando `07` (detalle del rediseño) → `01` (base del sistema) → `tokens.json` (valores concretos); en accesibilidad manda `05`. Donde este documento propone una corrección que implicaría píxeles distintos, queda **explícitamente marcada como opcional y sujeta a aprobación** (§7, O-1…O-5). Nada de lo marcado como obligatorio cambia un solo píxel en las 9 rutas × 2 temas.

> **Medición de partida (real, no estimada):** 9 rutas pre-renderizadas · JS inicial **106,92 KB gzip** · CSS **6,6 KB gzip** (un único archivo: `cssCodeSplit: false`) · Lighthouse **1.00**.
>
> **Actualización 2026-12-13 (D-35):** la medición reproducible del commit base `a438be9` es **7,07 KB gzip** y la del refactor **6,98 KB**; el techo operativo se fija en **7,0 KB** hasta que el WIP del autor se estabilice. El objetivo de 6,4 KB se mantiene como meta, no como gate del hito.

**Correspondencia con el encargo** (para verificación rápida del `lead`):

| Punto pedido | Sección |
|---|---|
| 1. Auditoría de duplicación con tabla de patrones y primitiva propuesta | §1.1 (más §1.2 deuda CSS y §1.3 defectos fuera de alcance) |
| 2. Sistema de primitivas: API, variantes cerradas, composición | §3 (con §5 para el corte presentacional) |
| 3. Plan de limpieza CSS, capas, `@source not`, presupuesto | §4 |
| 4. Contratos visuales invariantes y tolerancia | §2 |
| 5. Guía de migración, antes/después, "listo", verificación visual | §6 |
| 6. Riesgos | §8 |

---

## 0. Resumen ejecutivo

| Decisión | Resultado |
|---|---|
| **Una sola fuente de verdad por patrón** | 6 primitivas (`ButtonLink`/`Button`, `Card`, `Pill`, `Section`, `SectionHeader`, `Field`) absorben **97 apariciones auditadas** de cadenas de clases repetidas (§1.1); el resto sigue siendo utilidad directa (§3) |
| **Umbral de extracción** | Se extrae con **≥ 3 apariciones idénticas** o **≥ 5 utilidades** con semántica propia; 1–2 apariciones se quedan inline (§3.0) |
| **CSS: cada regla con un dueño** | Si el TSX ya sobrescribe una declaración de una clase propia, esa declaración sale del CSS; si necesita `@supports`, `:hover` con media query o pseudoelementos, vive en CSS (§4) |
| **Capas** | `theme → base → components → utilities` (orden de Tailwind 4) + **un único bloque sin capa** (borde de error) + `print.css` sin capa cargado al final (§4.2) |
| **Código muerto fuera** | `.glass-surface` (sin uso real) + sus 4 bloques de fallback, `.glass-bg` (sin consumo), `padding: auto` inválido, regla de error duplicada, `header nav` redundante en print (§1.2) |
| **`@source not`** | Se conserva `@source not "../../docs"` en `tokens.css`; se verifica con 3 sondas de utilidades que solo existen en `docs/` (§4.3) |
| **Presupuesto CSS** | Techo duro **≤ 6,6 KB gzip**; objetivo **≤ 6,4 KB**; la consolidación en React **no aumenta** el CSS (Tailwind deduplica utilidades) — el ahorro viene del código muerto y de la infrautilización de tokens (§4.4) |
| **Presupuesto JS** | Objetivo **≤ 106,92 KB gzip** (techo de ADR-015: 110 KB). Las primitivas son neutrales en bytes (±0,3 KB esperado, a medir) |
| **Tolerancia visual** | **0 píxeles de diferencia** en 9 rutas × 2 temas × 5 anchos (90 capturas) y 0 diferencia en print, salvo las mejoras aprobadas en §7 |
| **Presentational / Container** | Los `*Page.tsx` conservan datos, estado, efectos, SEO y foco; las primitivas no importan `@/content` ni hooks (§5) |

---

## 1. Auditoría

### 1.0 Método

Lectura de las 9 páginas, los 8 componentes de `components/**` y los 2 archivos CSS. Cada patrón se contó por búsqueda literal de la cadena de clases (no por impresión visual), con archivo y línea. Las cifras son **apariciones exactas de la cadena**, no estimaciones.

### 1.1 Duplicación de patrones en TSX

#### Botón primario (relleno de acento)

| # | Archivo | Línea | Cadena | Delta respecto de la canónica |
|---|---|---|---|---|
| 1 | `components/ui/ButtonLink.tsx` | 8 | `lift inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-accent px-5 py-3 text-sm font-semibold text-on-accent no-underline hover:bg-accent-hover active:translate-y-px` | **Canónica** |
| 2 | `pages/about/AboutPage.tsx` | 96 | `lift inline-flex min-h-11 items-center gap-2 rounded-control bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover` | Sin `justify-center`, sin `no-underline`, sin `active:` |
| 3 | `pages/contact/ContactPage.tsx` | 552 | `lift inline-flex min-h-14 min-w-44 items-center justify-center rounded-control bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover aria-disabled:cursor-not-allowed sm:min-h-11` | Sin `gap-2`, sin `no-underline`, con tamaño `lg` (56 px) y `aria-disabled` |

→ **3 implementaciones** del mismo botón. La #2 y la #3 deben converger en la primitiva sin cambiar píxeles en reposo (los deltas son `gap` con un solo hijo, `no-underline` que Preflight ya resuelve y `active:` que solo actúa al pulsar).

#### Botón secundario (borde)

| # | Archivo | Línea | Cadena | Contexto |
|---|---|---|---|---|
| 1 | `components/ui/ButtonLink.tsx` | 10 | `lift inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-line-strong px-5 py-3 text-sm font-semibold text-ink no-underline hover:bg-surface hover:border-ink active:translate-y-px` | **Canónica** (páginas) |
| 2 | `pages/projects/ProjectsPage.tsx` | 80 | `control mt-4 inline-flex min-h-11 items-center rounded-control border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink hover:bg-canvas` | `px-4 py-2.5`, `control`, `hover:bg-canvas` |
| 3 | `pages/contact/ContactPage.tsx` | 304 | `control inline-flex min-h-11 items-center rounded-control border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink aria-disabled:cursor-not-allowed` | Estado bloqueado de #4 |
| 4 | `pages/contact/ContactPage.tsx` | 312 | `control inline-flex min-h-11 items-center rounded-control border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface` | Idéntica a #2 con otro hover |
| 5 | `components/layout/Header.tsx` | 93 | `control hidden min-h-11 items-center rounded-control border-2 border-glassline px-3 text-sm font-medium text-ink no-underline hover:bg-surface lg:inline-flex` | **`border-2` + `border-glassline`**, `font-medium`, `px-3` |
| 6 | `components/layout/Header.tsx` | 101 | `control inline-flex min-h-11 items-center rounded-control border-2 border-glassline px-3 text-sm font-medium text-ink hover:bg-surface lg:hidden` | Igual a #5 |
| 7 | `components/layout/Header.tsx` | 153 | `control inline-flex min-h-11 w-full items-center justify-center rounded-control border-2 border-line-strong px-3 text-sm font-semibold text-ink no-underline hover:bg-surface` | Menú móvil, ancho completo |
| 8 | `pages/projects/ProjectsPage.tsx` | 51 | `control min-h-11 rounded-control border border-line-strong bg-surface px-4 py-2.5 text-base text-ink` | Es un `<select>`, no un botón (ver *campo*) |

→ **Dos familias de secundario**: páginas (`ButtonLink`, borde 1 px, `px-5 py-3`) y cabecera (`border-2 border-glassline`, `px-3 text-sm font-medium`). **No se unifican**: son contextos distintos (barra de herramientas vs acción de contenido) y unificarlas cambiaría píxeles. La primitiva expone **dos variantes cerradas**: `secondary` (contenido) y `secondary-toolbar` (cabecera) con las cadenas exactas.

#### Tarjeta / superficie

| Variante de uso | Archivos y líneas | Cadena | Diferencias |
|---|---|---|---|
| Proyecto | `ProjectCard.tsx:14` | `lift flex h-fit flex-col overflow-hidden rounded-card border border-line bg-surface hover:border-line-strong` | `h-fit`, `overflow-hidden` |
| Servicio | `ServicesPage.tsx:32` | `service-card lift flex h-full flex-col rounded-card border border-line bg-surface p-6 hover:border-line-strong lg:p-8` | `service-card`, `h-full`, `lg:p-8` |
| Enfoque (Bento) | `HomePage.tsx:129` | `lift rounded-card border border-line bg-surface p-6 hover:border-line-strong lg:p-8` | Sin flex |
| Panel info | `AboutPage.tsx:40,60,78` · `ContactPage.tsx:564` | `rounded-card border border-line bg-surface p-6` | Sin `lift` |
| Vacío | `ProjectsPage.tsx:72` · `HomePage.tsx:174` | `rounded-card border border-line bg-surface p-8` / `… bg-canvas p-8` | **Home usa `bg-canvas`** |
| Alerta / éxito | `ProjectsPage.tsx:88` · `ContactPage.tsx:245,286,325` | `rounded-card border border-line border-l-2 border-l-accent-text bg-surface p-4` (+`p-6` en éxito) | Barra izquierda de 2 px |
| CTA grande | `HomePage.tsx:189` | `relative overflow-hidden rounded-card-lg border border-line bg-surface p-6 sm:p-10` | `card-lg`, `sm:p-10` |
| Ventana de código | `HomePage.tsx:87` | `overflow-hidden rounded-card-lg border border-line bg-surface shadow-elevated` | Sombra constante |

→ **16 apariciones en 6 archivos** (`HomePage`, `ServicesPage`, `ProjectCard`, `AboutPage`, `ProjectsPage`, `ContactPage`) con 8 combinaciones. Un solo `Card` con props ortogonales las cubre (§3.2).

#### Píldora / badge

| Uso | Archivo:línea | Cadena | Divergencia |
|---|---|---|---|
| Tecnología (héroe) | `HomePage.tsx:106` | `rounded-full border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-muted` | `px-2.5` |
| Tecnología (tarjeta) | `ProjectCard.tsx:44` | `rounded-full border border-line bg-canvas px-3 py-1 font-mono text-xs text-ink-muted` | `px-3` |
| Tecnología (caso) | `ProjectDetailPage.tsx:72` | `rounded-full border border-line px-2 py-1 font-mono text-[11px] text-ink-muted` | **sin fondo, `px-2`, `11px`** |
| Destacado | `ProjectCard.tsx:23` | `rounded-full border border-accent-text px-2 py-0.5 text-accent-text` | Sin `font-mono` (lo hereda) |
| Disponibilidad (héroe) | `HomePage.tsx:80` | `inline-flex max-w-full items-start gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs leading-relaxed text-ink-muted` + punto | `bg-surface` |
| Disponibilidad (CTA) | `HomePage.tsx:202` | Ídem anterior | **`bg-canvas`** |
| Número Bento | `HomePage.tsx:135` | `inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-canvas font-mono text-xs text-accent-text` | Forma fija 32×32 |

→ **7 apariciones en 3 archivos** (`HomePage`, `ProjectCard`, `ProjectDetailPage`). Las divergencias de `px` y de fondo **se preservan** como variantes explícitas; la de `[11px]` queda marcada como deuda (F-04), porque normalizarla a 12 px cambia píxeles.

#### Cabecera de sección

| Rol | Archivo:línea | Cadena | Apariciones |
|---|---|---|---|
| Eyebrow | 9 archivos (`HomePage:53,191`, `ProjectsPage:32`, `ServicesPage:16`, `AboutPage:16`, `ContactPage:230`, `ThanksPage:16`, `PrivacyPage:16`, `NotFoundPage:16`, `ProjectDetailPage:60`) | `font-mono text-xs uppercase tracking-widest text-ink-muted` | **10** |
| H1 de página | `ProjectsPage:33`, `ServicesPage:17`, `AboutPage:17`, `ContactPage:231`, `ThanksPage:17`, `PrivacyPage:17`, `NotFoundPage:17` | `mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl` | **7** |
| Lead de página | `ProjectsPage:36`, `ServicesPage:20`, `ContactPage:234`, `ThanksPage:20`, `NotFoundPage:20` | `mt-4 text-base leading-relaxed text-ink-muted` | **5** |
| H2 de sección | `HomePage:119,151` | `text-2xl font-semibold tracking-tight text-ink sm:text-3xl` | **2** |
| H2 compacto | `AboutPage:41,61,79`, `ProjectDetailPage:102` | `text-xl font-semibold tracking-tight text-ink` | **4** |
| Micro-etiqueta H3 | `ServicesPage:51,66,81`, `ContactPage:566,576,582`, `Footer:18,38` | `text-xs font-semibold uppercase tracking-widest text-ink-muted` | **8** |

→ **36 apariciones** del bloque "eyebrow + título + entradilla". Es la mayor fuente de deriva tipográfica del proyecto y la que más se beneficia de `SectionHeader`. (Sobre mí y el caso de estudio no usan el patrón de entradilla: su primer párrafo va a prosa; su H2 de sección sí cae en `compact`.)

#### Grid Bento

| Patrón | Archivo:línea | Cadena |
|---|---|---|
| Proyectos 2 col | `HomePage:168` (`mt-8`), `ProjectsPage:66` (`mt-8`), `ServicesPage:26` (`mt-10`) | `grid gap-5 md:grid-cols-2` |
| Bento 5/4/3 | `HomePage:125` + spans en `:130` | `grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-12` |
| Hero 7/5 | `HomePage:51` | `grid gap-8 py-12 sm:py-16 lg:grid-cols-12 lg:items-center` |
| Contacto 8/4 | `ContactPage:240` | `grid gap-10 lg:grid-cols-12` |
| Sobre mí 5/7/12 | `AboutPage:39` | `grid gap-5 lg:grid-cols-12` |
| Sobre mí retrato | `AboutPage:14` | `grid gap-10 md:grid-cols-[1fr_240px]` |
| Servicios internos | `ServicesPage:49` | `grid gap-6 lg:grid-cols-2` |

→ **Decisión: no se extrae primitiva de grid.** Cada rejilla tiene spans y gaps distintos, no hay dos idénticas y un `BentoGrid` con props de span sería una envoltura de 3 utilidades (contra la regla de §3.0). Se **documenta la matriz** en §3.7 para que nadie invente un gap nuevo; los grids siguen siendo utilidad directa.

#### Enlace con flecha / enlace de acento

| Archivo:línea | Cadena | Uso |
|---|---|---|
| `ProjectCard.tsx:53` | `mt-5 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text` | Ver caso de estudio |
| `HomePage.tsx:161` | `inline-flex min-h-11 items-center text-sm font-semibold text-accent-text` | Ver los N proyectos → |
| `HomePage.tsx:178` | `mt-4 inline-flex min-h-11 items-center text-sm font-semibold` | Ver servicios (sin acento) |
| `HomePage.tsx:74,212` | `inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text underline decoration-1 underline-offset-4 hover:decoration-2` | Descargar CV (×2) |
| `ProjectDetailPage.tsx:114,121` | `text-sm font-semibold` | Anterior / siguiente |
| `ContactPage.tsx:261,262,317` | `text-sm font-semibold` | Enlaces de estado |

→ **9 apariciones** en 3 formas: `quiet` (acento, con flecha opcional), `quiet-underline` (CV), `plain` (sin acento). La flecha es un `<span aria-hidden="true">→</span>` o el carácter `→` dentro del texto; **no se unifica** en un icono SVG (cambiaría el glifo y el ancho).

#### Campo de formulario

| Archivo:línea | Cadena | Defecto |
|---|---|---|
| `ContactPage:363,395,419,449,485` | `mt-2 w-full control min-h-11 w-full rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink` | **`w-full` duplicado 5 veces** |
| `ProjectsPage:51` | `control min-h-11 rounded-control border border-line-strong bg-surface px-4 py-2.5 text-base text-ink` | `py-2.5` (compacto) |
| Etiqueta `ContactPage:347,377,406,438,468` | `block text-sm font-semibold text-ink` | 5 |
| Ayuda `ContactPage:365,487` | `mt-1 text-xs text-ink-muted` | 2 |
| Error `ContactPage:369,398,429,459,492,541` | `mt-1 text-sm font-medium text-accent-text` + `⚠` | **6** |
| Checkbox `ContactPage:529` | `mt-1 h-6 w-6 shrink-0 rounded-sm accent-[var(--accent-primary)]` | `accent-[…]` es valor arbitrario (permitido solo aquí; ver F-05) |

→ **Un único archivo concentra 5 campos, 5 etiquetas y 6 mensajes de error idénticos**. `Field` los reduce a 5 llamadas de 4 props (§3.6).

### 1.2 Deuda de CSS (`tokens.css` + `base.css`)

| # | Hallazgo | Evidencia | Impacto | Acción |
|---|---|---|---|---|
| C-01 | `.glass-surface` **no se usa en ninguna parte** del TSX | `grep -rn "glass-surface" src` → solo `base.css:162` | ~600 B de CSS muerto + 4 bloques `@supports`/media (~700 B) que nadie activa | **Eliminar**; mover la semántica de fallback a `.nav-bar` (§4.2) |
| C-02 | `--glass-bg` sin consumo (el header usa `--nav-bg`) | `tokens.css:34,76`; `Header.tsx:52` | Token muerto | **Eliminar** del CSS; `07` §2.3 conserva la fórmula para la cápsula futura |
| C-03 | `.item-menu` tiene `padding: auto` | `base.css:155-157` | **Declaración inválida**: el navegador la descarta; el efecto real es solo `border: 4px solid var(--accent-primary)` | **Eliminar la línea** (0 píxeles: ya se ignora) y renombrar a `.nav-item-active` |
| C-04 | Borde de error **duplicado** | `base.css:92-97` (`@layer base`) **y** `base.css:452-457` (sin capa) | Dos fuentes para lo mismo; la de `base` nunca gana | **Eliminar** la de `@layer base`; conservar la sin capa con el comentario que ya explica el porqué |
| C-05 | `bg-[var(--nav-bg)]` en el header | `Header.tsx:52` | Valor arbitrario prohibido por `06` §4.1; obliga a que Tailwind detecte una clase con `[]` | **Sustituir** por `.nav-bar` con las mismas declaraciones (0 píxeles) |
| C-06 | `.mobile-menu` está **sobrescrita** por utilidades | `base.css:353-363` vs `Header.tsx:117` (`rounded-xl`, `border-2`, `border-line`, `bg-canvas`, `m-auto`, `w-[calc(100%-2rem)]`, `max-w-sm`, `p-0`, `text-ink`) | **6 de sus 9 declaraciones** no se aplican nunca (`width`, `margin`, `border`, `border-radius`, `background-color`, `color`) | **Eliminar las sobrescritas**; conservar `max-height`, `overflow-y`, `box-shadow` (las únicas que mandan) |
| C-07 | `--duration-fast` / `--duration-base` sin consumo en CSS | `tokens.css:41-42`; `base.css` solo usa `--duration-slow` | Tokens declarados para nada | **Consumir** `--duration-slow` en `.lift` y `.control` (sustituye los `200ms` literales; mismo valor) y **retirar** `--duration-fast`/`--duration-base`, que no tienen consumidor (el nav usa la utilidad `duration-150`, valor idéntico, que no depende del token) |
| C-08 | `--header-height` sin consumo | `base.css:24` usa `scroll-padding-top: 66px` en duro | El token no gobierna nada | Se conserva; ver O-1 (opcional) |
| C-09 | `.prose` usa valores fuera de escala | `base.css:125` (`font-weight: 650`), `:131` (`font-size: 1.175rem` = 18,8 px) | Contradice `01` §4.3/§4.2 | **Solo documentar** (F-06); cambiarlo altera la política de privacidad |
| C-10 | Print: `header nav` redundante y tokens de acento no forzados | `base.css:401` (dentro de `header { display:none }`) ; `:385-399` no fuerza `--accent-*` | En tema oscuro, imprimir deja `--accent-text: #FF4D4D` sobre blanco | Dedupe obligatorio; acento forzado = **O-2** (solo print) |
| C-11 | `@source not "../../docs"` sin verificación reproducible | `tokens.css:2` | Si la ruta relativa falla, `docs/` vuelve a emitir utilidades | Protocolo de 3 sondas (§4.4) |
| C-12 | `--breakpoint-xs: 20rem` ≠ `06` §4 (`22.5rem`); no hay clases `xs:` en `src` | `tokens.css:106` | Deriva documental, 0 bytes emitidos | Documentar (F-07); alinear en la próxima revisión de `06` |
| C-13 | Valores arbitrarios restantes | `text-[11px]` (`ProjectDetailPage:72`), `aspect-[4/5]` y `max-w-[240px]` (`AboutPage:104`), `w-[calc(100%-2rem)]` (`Header:117`), `leading-[1.05]` (`HomePage:58`), `accent-[var(--accent-primary)]` (`ContactPage:529`) | Prohibidos por `06` §4.1 | `max-w-[240px]` → `max-w-60` (15rem = 240 px) y `aspect-[4/5]` → `aspect-4/5` (equivalentes exactos, 0 píxeles). El resto se mantiene y se justifica (§6). Ver F-04 |

**Código muerto confirmado (no existe en `src`):** `.glass-pill`, `.elevated`, `.ui-transition`, `.link-hover`, `.container-page`, `.focus-ring`, `--duration-0`, `--duration-slower`, `--radius-xs/md/lg`, `--shadow-xs/sm/md`, `--text-2xs`, `--space-*`, `--z-*`. **No se crean**: `06` §4.2 los lista como vocabulario permitido, no como obligación. `08` fija la lista real en §3.8.

### 1.3 Defectos encontrados **fuera del alcance** (no se corrigen aquí)

Estos hallazgos son reales y deben quedar registrados, pero corregirlos cambia píxeles o comportamiento: **no forman parte de este refactor**. Se listan para que no se confundan con el trabajo de optimización ni se "arreglen de paso".

| ID | Defecto | Evidencia | Por qué no se corrige ahora | Salida |
|---|---|---|---|---|
| **F-01** | La cabecera es una **barra ancha fija con `border-b-2`**, no la cápsula flotante `rounded-full` a 8 px del borde que especifica `07` §4.1 | `Header.tsx:52` (`border-b-2`), `07` §4.1 | Cambiaría la silueta de todas las rutas | Decisión de `lead`; `08` mide contra la implementación (S-01) |
| **F-02** | La píldora de disponibilidad usa `bg-surface` en el héroe y `bg-canvas` en el CTA | `HomePage:80` vs `:202` | Es un cambio de material visible | Unificar cuando se apruebe; hoy se preserva como `tone`/`surface` |
| **F-03** | El panel móvil se renderiza a **12 px de radio y 2 px de borde** porque las utilidades ganan a `.mobile-menu` (que declara 20 px y 1 px, `07` §4.1) | `Header.tsx:117` vs `base.css:353` | Cambio visible en el menú | O-4 |
| **F-04** | Píldoras de tecnología del caso de estudio a **11 px** (`text-[11px]`), fuera de la escala; `--text-2xs` (12 px) no está en `@theme` | `ProjectDetailPage:72`; `tokens.css:80-107` | +1 px de texto y cambio de fondo | O-5 |
| **F-05** | `accent-[var(--accent-primary)]` es un valor arbitrario | `ContactPage:529` | Es la única vía para teñir un checkbox nativo; sustituirlo cambiaría el control | Se acepta y se documenta (§6.5) |
| **F-06** | `.prose` usa `font-weight: 650` y `font-size: 1.175rem` (18,8 px), fuera de la escala de `01` §4.2/§4.3 | `base.css:125,131` | Altera la política de privacidad impresa y en pantalla | Ticket de `01` §4 |
| **F-07** | `--breakpoint-xs: 20rem` ≠ `22.5rem` de `06` §4; no hay ninguna clase `xs:` en `src` | `tokens.css:106` | 0 bytes emitidos, 0 efecto | Alinear en la revisión 1.3 de `06` |
| **F-08** | Los mensajes de error de campo usan el carácter `⚠` en lugar del icono `alert` del juego mínimo de `01` §8 | `ContactPage:370,399,430,460,493,542` | Cambia el glifo y el ancho del mensaje | Ticket de contenido/iconografía |
| **F-09** | `--header-height` no gobierna nada: `scroll-padding-top` está en `66px` en duro, así que A11Y-KBD-05 se cumple por coincidencia | `tokens.css:29,48-52`; `base.css:24` | Cambia la posición de scroll con anclas | O-1 |
| **F-10** | El borde inferior de la cabecera usa 2 px sobre `--border-subtle` (1,27:1), fuera de la escala de bordes (1 px reposo) | `Header.tsx:52`; `01` §7 | Cambia la línea visible de la cabecera | Con F-01 |

---

## 2. Contratos visuales invariantes (gate de 0 píxeles)

Todo lo obligatorio de este documento debe cumplir esta tabla **antes y después**. Es el contrato contra el que `qa` compara capturas.

### 2.1 Identidad no negociable

| Contrato | Valor exigido | Verificación |
|---|---|---|
| **Paleta de 14 hex** | Claro: `#FFFFFF` `#F8F9FA` `#E4E4E7` `#880000` `#660000` `#880000` `#000000` `#52525B` + derivados `#FFFFFF` `#8E8E93` `#880000` `rgba(0,0,0,.45)` · Oscuro: `#0A0A0A` `#141414` `#262626` `#880000` `#B30000` `#FF4D4D` `#FFFFFF` `#A3A3A3` + `#FFFFFF` `#6B6B70` `#FF4D4D` `rgba(0,0,0,.65)` | `grep -RInE "#[0-9a-fA-F]{6}" src` → solo `tokens.css`; ninguna primitiva nueva introduce color |
| **Radios** | `12` controles · `16` tarjetas · `20` superficies grandes · `full` píldoras · `4` checkbox · `0` a sangre | Las primitivas solo usan `rounded-control\|card\|card-lg\|full\|sm` |
| **Sombras** | `--elevation-control` / `--elevation-elevated` exclusivamente | Sin `shadow-xs/sm/md`, sin sombras de color |
| **Contraste AA** | C1–C14 y O1–O14 de `01` §3.4 + G1–G16 de `07` §3.3 + N1–N10 | `qa`: axe + cuentagotas en ambos temas |
| **Vidrio** | Solo la barra de navegación. Prohibido en tarjetas, formularios, prosa, pie, hero y menú móvil | `grep -rn "backdrop" src` → `base.css` (`.nav-bar`), `Header.tsx` (clase) y **solo ahí** |
| **Foco** | `outline: 2px solid var(--focus-ring); outline-offset: 2px` global; los primitivos **no** lo redefinen ni fuerzan radio | Inspección CSS |
| **Movimiento reducido** | Duraciones a `0.01 ms`, `animation: none`, sin `transform` en hover | Emulación + captura |
| **Print** | Tema claro forzado, sin sombras ni radios, cabecera/menú/botones ocultos, URLs externas visibles | PDF en 2 rutas × 2 temas |
| **Un solo acento por pantalla** | Máximo 1 relleno `--accent-primary` visible | Recuento visual (§5 DoD) |

### 2.2 Matriz de capturas (90 imágenes + 4 PDF)

| Eje | Valores | Total |
|---|---|---|
| Rutas | `/`, `/proyectos/`, `/proyectos/proyecto-academico-1/`, `/proyectos/proyecto-academico-2/`, `/sobre-mi/`, `/servicios/`, `/contacto/`, `/contacto/gracias/`, `/privacidad/` (+ `404.html` servido como página) | 9 |
| Temas | claro / oscuro (`data-theme` explícito) | ×2 |
| Anchos | **320, 360, 768, 1024, 1440** | ×5 |
| Preferencias | `prefers-reduced-motion: reduce` **activado en todas** (congela el pulso del punto de disponibilidad: sin esto, ninguna captura es comparable) | — |
| Print | `/sobre-mi/` y un caso de estudio, ambos temas (PDF) | 4 |

**Cómo capturar sin herramientas nuevas** (Chrome/Edge del equipo, sin instalar nada):

1. `npm run build` y `npm run preview`; anotar `git rev-parse HEAD` como *baseline*.
2. DevTools → **Rendering** → *Emulate CSS media feature `prefers-reduced-motion`* = `reduce` y *Emulate `forced-colors`* = none.
3. DevTools → **Device toolbar**: ancho fijo, DPR 1, sin zoom de página.
4. Fijar tema: en la consola, `localStorage.setItem('theme','dark')` y recargar (`light` para el otro pase). Comprobar `document.documentElement.dataset.theme`.
5. **Capture full size screenshot** (menú ⋮ de DevTools). Nombre `RUTA_TEMA_ANCHO.png` con rutas sin barras (`home_dark_320.png`, `proyectos-slug_light_1024.png`).
6. Guardar en `%TEMP%\portfolio-baseline\` y `%TEMP%\portfolio-after\` — **fuera del repositorio** (no se comitean capturas).
7. Comparar sin instalar nada: un HTML local de 20 líneas con las dos imágenes superpuestas y `mix-blend-mode: difference`, más un `range` que alterna opacidad 0→1. Cualquier píxel distinto se ve como mancha de color; una diferencia de 0 px deja la imagen en negro absoluto. Alternativa sin escribir HTML: alternar las dos pestañas en la misma posición de scroll.

**Definición de "0 píxeles":** las 90 imágenes idénticas byte a byte (o negro absoluto en el *difference*) y los 4 PDF con el mismo número de páginas y de líneas.

---

## 3. Sistema de primitivas

### 3.0 Reglas de extracción (para no sobre-abstract)

1. **Umbral:** se extrae un componente con **≥ 3 apariciones idénticas** o **≥ 5 utilidades** con una semántica estable. Con 1–2 apariciones se queda inline.
2. **Nada por átomo:** no hay componentes para `label`, `hint`, `dot`, `arrow` ni `icon`; se componen dentro de la primitiva que los necesita.
3. **Sin dependencias nuevas:** ni `clsx`, ni `cva`, ni `tailwind-merge`. Los mapas de variantes son `Record<Variant, string>` con **cadenas literales completas**.
4. **Sin concatenación dinámica:** prohibido `` `bg-${tone}` ``, `'rounded-' + radius` o construir clases por `map`. Cada clase usada debe aparecer literal en el código (§6.3).
5. **`className` solo para layout:** spans de grid, `max-w-*`, `mt-*`, `order-*`. Nunca color, tipografía, radio ni sombra.
6. **Cadenas canónicas:** la cadena de cada variante se copia **verbatim de la aparición más frecuente** del código actual; si dos apariciones difieren, se crean dos variantes cerradas (no se elige una y se cambia la otra).
7. **Presentacional puro:** sin hooks, sin `@/content`, sin acceso a `window` (hidratación SSG idéntica en servidor y cliente). Ver §5.

### 3.1 `ButtonLink` / `Button` — `src/components/ui/ButtonLink.tsx`

Un archivo, dos exportaciones (`ButtonLink` para navegar → `<a>`/`<Link>`; `Button` para ejecutar → `<button>`), **una sola tabla de clases**.

| Prop | Tipo | Valores permitidos | Por defecto |
|---|---|---|---|
| `href` | `string` | Ruta interna (`/…`) o URL absoluta | — (`ButtonLink` obligatorio) |
| `variant` | `'primary' \| 'secondary' \| 'secondary-compact' \| 'secondary-toolbar' \| 'quiet' \| 'quiet-underline'` | Lista cerrada | `primary` |
| `size` | `'sm' \| 'md' \| 'lg'` | `sm` = `px-4 py-2.5`, `md` = `px-5 py-3` (44 px), `lg` = `min-h-14 min-w-44 sm:min-h-11` (56 px en móvil) | `md` |
| `arrow` | `boolean` | Solo válido con `quiet` | `false` |
| `external` | `boolean` | Añade `target` + `rel="noopener noreferrer"` | autodetectado por `href` |
| `download` | `boolean \| string` | `true` → atributo vacío; `string` → nombre sugerido (`site.cvFileName`) | `false` |
| `blocked` | `boolean` | `aria-disabled="true"` + `cursor-not-allowed`; **nunca `disabled`** (A11Y-KBD-12) | `false` |
| `loading` | `boolean` | Solo `Button`; etiqueta “Enviando…” + `aria-busy` | `false` |
| `className` | `string` | **Solo layout** | `''` |

**Clases por combinación usada (copiar literal; son las 7 combinaciones que existen hoy):**

| # | Uso | `variant` + `size` | Cadena final |
|---|---|---|---|
| 1 | CTA de contenido (héroe, servicios, gracias, 404) | `primary` + `md` | `lift inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-accent px-5 py-3 text-sm font-semibold text-on-accent no-underline hover:bg-accent-hover active:translate-y-px` |
| 2 | Envío del formulario (56 px en móvil) | `primary` + `lg` | `lift inline-flex min-h-14 min-w-44 items-center justify-center gap-2 rounded-control bg-accent px-5 py-3 text-sm font-semibold text-on-accent no-underline hover:bg-accent-hover active:translate-y-px sm:min-h-11` |
| 3 | Acción secundaria de contenido | `secondary` + `md` | `lift inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-line-strong px-5 py-3 text-sm font-semibold text-ink no-underline hover:bg-surface hover:border-ink active:translate-y-px` |
| 4 | Botón secundario compacto (reintentar, limpiar) | `secondary-compact` + `sm` | `control inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface` |
| 5 | Control de la cabecera (CV, Menú, Cerrar) | `secondary-toolbar` + `md` | `control inline-flex min-h-11 items-center justify-center gap-2 rounded-control border-2 border-glassline px-3 text-sm font-medium text-ink no-underline hover:bg-surface` |
| 6 | Enlace de acento con flecha | `quiet` + `md` | `inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text no-underline` |
| 7 | Enlace de CV subrayado | `quiet-underline` + `md` | `inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text underline decoration-1 underline-offset-4 hover:decoration-2` |

**Estados cubiertos:** reposo, hover (`@media (hover:hover)` dentro de `.lift`), focus-visible (global), active (`translate-y-px`), bloqueado (`aria-disabled` + `cursor-not-allowed`), loading (`Button`). **Prohibido** añadir un séptimo estado o una séptima variante.

**Mapeo y delta respecto del código actual** (el delta se declara para que `qa` sepa qué NO debe cambiar en la captura en reposo):

| Aparición actual | Pasa a | Delta real |
|---|---|---|
| `AboutPage:96` CV | `ButtonLink` `primary` `md` `download="cv.pdf"` | `justify-center`/`gap-2` son no-op con un solo hijo; `active:` solo al pulsar. **Reposo idéntico** |
| `ContactPage:552` envío | `Button` `primary` `lg` `blocked={blocked}` | Ídem; `min-h-14` conservado. **Reposo idéntico** |
| `ContactPage:304` bloqueado / `:312` activo | `Button` `secondary-compact` `sm` `blocked` | Misma cadena + `justify-center`/`gap-2` (no-op). **Reposo idéntico**; se unifican las dos ramas en una llamada |
| `ProjectsPage:80` "Limpiar filtro" | **Se queda inline** | Su hover es `hover:bg-canvas`, único en el proyecto; cambiarlo a `hover:bg-surface` sería un píxel distinto en hover (regla 6 de §3.0) |
| `Header:93,101` CV y Menú | `secondary-toolbar` `md` | `justify-center`/`gap-2` no-op. **Reposo idéntico** |
| `Header:153` CV del menú móvil | `secondary-toolbar` `md` `className="w-full justify-center"` | El `justify-center` ya está en la variante; `w-full` es layout. **Idéntico** |
| `HomePage:161`, `ProjectCard:53` | `quiet` + `arrow` | La flecha se emite como `<span aria-hidden="true">→</span>`. `gap-1` ya está en la tarjeta; en el Home el texto forma un único ítem anónimo de flex, así que no añade separación. **Idéntico** |
| `HomePage:74,212` CV | `quiet-underline` | **Idéntico** |

> **Nota de comportamiento que sí cambia (a mejor):** `ButtonLink` hoy emite `download=""` cuando `download` es booleano; el CV debe conservar el nombre sugerido, así que `download` acepta `string` y **se pasa `site.cvFileName`**. Es un cambio de atributo, no de píxel.

### 3.2 `Card` — `src/components/ui/Card.tsx`

Props **ortogonales y cerradas**; las "variantes de pantalla" son recetas documentadas, no código nuevo.

| Prop | Tipo | Valores | Efecto |
|---|---|---|---|
| `as` | elemento | `'article' \| 'section' \| 'div' \| 'li'` | Etiqueta semántica; `section` exige `labelledBy` |
| `padding` | `'none' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `none` (0), `sm` (`p-4`), `md` (`p-6`), `lg` (`p-6 lg:p-8`), `xl` (`p-6 sm:p-10`) | — |
| `tone` | `'surface' \| 'canvas'` | Fondo `bg-surface` / `bg-canvas` | — |
| `radius` | `'card' \| 'card-lg'` | 16 / 20 px | — |
| `lift` | `boolean` | `translateY(-2px)` + sombra + `hover:border-line-strong` (gated por hover) | — |
| `accent` | `'none' \| 'left'` | `border-l-2 border-l-accent-text` (alertas y éxito) | — |
| `clip` | `boolean` | `overflow-hidden` (necesario para la cabecera geométrica) | — |
| `elevated` | `boolean` | `shadow-elevated` constante (ventana de código) | — |
| `height` | `'auto' \| 'fit' \| 'full'` | `h-fit` / `h-full` | — |
| `stack` | `boolean` | `flex flex-col` (tarjetas y paneles cuyo contenido se apila) | `false` |

**Recetas (cadenas exactas, sin inventar):**

| Receta | Props | Cadena resultante |
|---|---|---|
| Proyecto | `as="article" stack lift clip height="fit"` | `lift flex h-fit flex-col overflow-hidden rounded-card border border-line bg-surface hover:border-line-strong` |
| Servicio | `as="article" stack lift height="full" padding="lg"` + `className="service-card"` | `service-card lift flex h-full flex-col rounded-card border border-line bg-surface p-6 hover:border-line-strong lg:p-8` |
| Enfoque | `lift padding="lg"` | `lift rounded-card border border-line bg-surface p-6 hover:border-line-strong lg:p-8` |
| Panel | `padding="md"` | `rounded-card border border-line bg-surface p-6` |
| Vacío | `padding="lg"` (o `tone="canvas"` en Home) | `rounded-card border border-line bg-surface p-8` |
| Alerta | `padding="sm" accent="left"` | `rounded-card border border-line border-l-2 border-l-accent-text bg-surface p-4` |
| CTA | `radius="card-lg" padding="xl" clip` + `className="relative"` | `relative overflow-hidden rounded-card-lg border border-line bg-surface p-6 sm:p-10` |
| Código | `radius="card-lg" clip elevated` | `overflow-hidden rounded-card-lg border border-line bg-surface shadow-elevated` |

**Reglas:** el `Card` **no es clicable** (sin `onClick`, sin `role="link"`); el foco va siempre a un enlace interno (A11Y-STR / anti-patrón 11 de `01`). No expone `hover:` de color de texto ni de fondo.

### 3.3 `Pill` — `src/components/ui/Pill.tsx`

`size` **incluye** tamaño de letra y padding, porque en el código real cambian juntos (es la única forma de no inventar una combinación que hoy no existe). Cinco valores, cinco apariencias.

| Prop | Valores | Por defecto |
|---|---|---|
| `size` | `'tech' \| 'tech-sm' \| 'tech-case' \| 'badge' \| 'status'` | `tech` |
| `tone` | `'neutral' \| 'accent'` | `neutral` |
| `surface` | `'canvas' \| 'none' \| 'surface'` | `canvas` |
| `dot` | `boolean` | `false` (solo `status`; el punto es `aria-hidden` y lleva `.pulse-dot`) |
| `as` | `'span' \| 'li'` | `span` |

**Tabla de clases (copiar literal):**

| `size` | Clases propias del tamaño | Cadena completa con `tone="neutral"`, `surface="canvas"` |
|---|---|---|
| `tech` | `px-3 py-1 font-mono text-xs` | `rounded-full border border-line bg-canvas px-3 py-1 font-mono text-xs text-ink-muted` |
| `tech-sm` | `px-2.5 py-1 font-mono text-xs` | `rounded-full border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-muted` |
| `tech-case` | `px-2 py-1 font-mono text-[11px]` | `rounded-full border border-line px-2 py-1 font-mono text-[11px] text-ink-muted` (**deuda F-04**) |
| `badge` | `px-2 py-0.5` | `rounded-full border border-accent-text px-2 py-0.5 text-accent-text` (hereda `font-mono text-xs` de la fila de metadatos) |
| `status` | `inline-flex max-w-full items-start gap-2 px-4 py-2 text-xs leading-relaxed` | `inline-flex max-w-full items-start gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs leading-relaxed text-ink-muted` |

| Aparición | Props |
|---|---|
| `ProjectCard:44` tecnología | `size="tech"` |
| `HomePage:106` tecnología del héroe | `size="tech-sm"` |
| `ProjectDetailPage:72` tecnología del caso | `size="tech-case" surface="none"` |
| `ProjectCard:23` Destacado | `size="badge" tone="accent"` |
| `HomePage:80` disponibilidad | `size="status" surface="surface" dot` |
| `HomePage:202` disponibilidad del CTA | `size="status" surface="canvas" dot` |
| `HomePage:135` número Bento | **No se extrae** (1 uso, forma 32×32 fija): se queda inline |

### 3.4 `Section` — `src/components/ui/Section.tsx`

| Prop | Valores | Efecto |
|---|---|---|
| `as` | `'section' \| 'div'` | `section` obliga `labelledBy`; sin encabezado → `div` (A11Y-STR-04) |
| `labelledBy` | `string` | `aria-labelledby` |
| `spacing` | `'section' \| 'page' \| 'roomy'` | `py-12 sm:py-16` (Home) · `py-14` (páginas) · `py-20` (gracias y 404) |
| `container` | `boolean` | Envuelve en `Container` (`mx-auto w-full max-w-5xl px-5 sm:px-8`) |
| `className` | `string` | Solo layout (grid, `hero-grid`) |

`Section` **no introduce** `--section-gap` ni paddings nuevos: usa exactamente los tres ritmos que existen hoy. Un cuarto ritmo es un defecto de especificación.

### 3.5 `SectionHeader` — `src/components/ui/SectionHeader.tsx`

| Prop | Valores | Efecto |
|---|---|---|
| `eyebrow` | `string` | `font-mono text-xs uppercase tracking-widest text-ink-muted` |
| `title` | `string` | Texto del encabezado |
| `as` | `'h1' \| 'h2' \| 'h3'` | Nunca se salta nivel (A11Y-STR-03) |
| `id` | `string` | Para `aria-labelledby` |
| `lead` | `string` | Entradilla |
| `level` | `'page' \| 'section' \| 'compact'` | `page`: `mt-3 text-3xl … sm:text-4xl` + lead `mt-4 text-base` · `section`: `text-2xl … sm:text-3xl` + lead `mt-2 text-sm` · `compact`: `text-xl …` sin lead |
| `action` | `ReactNode` | Se coloca a la derecha en `flex flex-wrap items-end justify-between gap-4` (Home “Ver los N proyectos”) |

Valores por defecto del ancho: el `max-w-*` de la entradilla lo pone el **llamador** vía `className` (hoy varía entre `max-w-xl` y `max-w-2xl`; se preserva).

### 3.6 `Field` — `src/components/ui/Field.tsx`

| Prop | Valores | Notas |
|---|---|---|
| `name` | `string` | Genera `id`, `for`, `aria-describedby` |
| `label` | `string` | Visible siempre (A11Y-FRM-01) |
| `required` | `boolean` | `(obligatorio)` + `required` + `aria-required` |
| `type` | `'text' \| 'email' \| 'textarea' \| 'select' \| 'checkbox'` | `select` recibe `children` con `<option>` |
| `hint` | `string` | `mt-1 text-xs text-ink-muted`, referenciado en `aria-describedby` |
| `error` | `string` | `mt-1 text-sm font-medium text-accent-text` con `⚠ aria-hidden`; activa `aria-invalid` |
| `size` | `'md' \| 'compact'` | `md` = `px-4 py-3` (44 px) · `compact` = `px-4 py-2.5` (filtro de proyectos) |
| `layout` | `'stacked' \| 'inline'` | `stacked` con `mt-2`; `inline` para la barra de filtros |
| `readOnly` | `boolean` | Durante el envío (estado actual) |
| `ref` | callback | Para el foco al primer error (A11Y-FRM-04) |

**Cadenas canónicas (corrigiendo el `w-full` duplicado, 0 píxeles):**

```ts
const control =
  'w-full control min-h-11 rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink'
const controlCompact =
  'control min-h-11 rounded-control border border-line-strong bg-surface px-4 py-2.5 text-base text-ink'
const label = 'block text-sm font-semibold text-ink'
const hint = 'mt-1 text-xs text-ink-muted'
const error = 'mt-1 text-sm font-medium text-accent-text'
const checkbox = 'mt-1 h-6 w-6 shrink-0 rounded-sm accent-[var(--accent-primary)]'
```

**Estados obligatorios:** reposo, hover (`--shadow-control` vía `.control`), focus (anillo global), error (borde 2 px `--accent-text` por la regla sin capa), `readOnly` (envío), `disabled` (solo si el navegador lo exige; el proyecto usa `aria-disabled`). **No** se añade `loading` al campo.

### 3.7 Matriz de grids (utilidad directa, sin primitiva)

| Rejilla | Clases | Dónde |
|---|---|---|
| Hero 7/5 | `grid gap-8 lg:grid-cols-12 lg:items-center` + `lg:col-span-7` / `lg:col-span-5` | Home |
| Bento 5/4/3 | `grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-12` + `lg:col-span-5\|4\|3` y `md:col-span-2` en la 3.ª | Home |
| Tarjetas 2 col | `grid gap-5 md:grid-cols-2` (`mt-8`, salvo Servicios `mt-10`) | Home, Proyectos, Servicios |
| Contenido 8/4 | `grid gap-10 lg:grid-cols-12` + `lg:col-span-8` / `lg:col-span-4` | Contacto |
| Perfil 5/7/12 | `grid gap-5 lg:grid-cols-12` + `lg:col-span-5\|7\|12` | Sobre mí |
| Perfil + retrato | `grid gap-10 md:grid-cols-[1fr_240px]` | Sobre mí |
| Servicios internos | `grid gap-6 lg:grid-cols-2` | Servicios |

Ningún componente nuevo introduce un gap distinto de `5`, `6`, `8` o `10`.

### 3.8 Qué **sigue** siendo clase utilitaria directa

| Grupo | Permitido | Motivo |
|---|---|---|
| Layout | `mx-auto w-full max-w-5xl px-5 sm:px-8`, `grid`, `flex`, `gap-*`, `col-span-*`, `mt-*`, `order-*` | Composición, no semántica |
| Clases propias | `.skip-link`, `.prose`, `.lift`, `.control`, `.pulse-dot`, `.hero-grid`, `.project-visual`, `.service-card`, `.mobile-menu`, `.nav-bar`, `.nav-item-active`, `.scroll-locked`, `.sr-only` | Pseudoelementos, media queries, `@supports`, keyframes: **imposible con utilidades** |
| Iconos y decoración | `h-2 w-2`, `h-0.5 w-12`, `absolute left-6 top-0`, SVG inline con `currentColor` | Geometría decorativa, `aria-hidden` |
| Nombres accesibles | `<span className="sr-only">: {título}</span>` | A11Y-IMG-04 |
| Estados de formulario ARIA | `aria-disabled:cursor-not-allowed` | No hay primitiva de estilo para ARIA |

**Lista cerrada resultante de clases propias: 13.** Cualquier nueva debe entrar por este documento.

---

## 4. Plan de limpieza de CSS

### 4.1 Reparto final de archivos

| Archivo | Capa | Contenido permitido |
|---|---|---|
| `src/styles/tokens.css` | — | `@import 'tailwindcss'`, `@source not "../../docs"`, los 14 hex canónicos + 4 derivados, tokens de rediseño, `@theme inline` |
| `src/styles/base.css` | `base` | `@font-face`, reset mínimo, `html`/`body`, `::selection`, `:focus-visible`, `text-wrap`, enlaces, `input/textarea/select` en reposo |
| `src/styles/base.css` | `components` | `.skip-link`, `.prose`, `.nav-bar`, `.nav-item-active`, `.lift`, `.control`, `.pulse-dot`, `.hero-grid`, `.project-visual`, `.service-card`, `.mobile-menu`, `.scroll-locked` |
| `src/styles/base.css` | **sin capa** | **Un único** bloque: `input[aria-invalid='true']…{ border-width: 2px; border-color: var(--accent-text) }` con su comentario |
| `src/styles/print.css` | sin capa | Todo el `@media print`, deduplicado (archivo ya previsto en `06` §2) |

**Orden de importación en `src/main.tsx`:** `tokens.css` → `base.css` → `print.css`. No se reordena.

### 4.2 Acciones sobre `base.css`

| Acción | Elemento | Justificación | ¿Píxeles? |
|---|---|---|---|
| **Mover** | Bloque `@media print` completo → `print.css` | Separación de responsabilidades; ya es el archivo previsto | No (mismo orden de cascada) |
| **Eliminar** | `.glass-surface` (`:162-169`) + `@supports not (backdrop-filter)` (`:171-180`) + `@supports not (color-mix)` (`:182-189`) + `prefers-reduced-transparency`/`prefers-contrast` (`:191-198`) + `forced-colors` (`:200-208`) | **Sin uso en el TSX** (C-01) | No |
| **Crear** | `.nav-bar` con las declaraciones **reales** del header + los 4 fallbacks de accesibilidad | Da un dueño al vidrio y arregla un hueco de a11y (O-3) | No en condiciones por defecto |
| **Reemplazar** | `.item-menu` → `.nav-item-active` | Nombre honesto; `padding: auto` era inválido (C-03) | No |
| **Eliminar** | `padding: auto` en el nuevo `.nav-item-active` | Declaración inválida, ignorada por el navegador | No |
| **Eliminar** | Regla de error dentro de `@layer base` (`:92-97`) | Duplicada; gana la versión sin capa (C-04) | No |
| **Eliminar** | `header nav` de la lista de `display:none` en print | Redundante con `header` (C-10) | No |
| **Eliminar** | Declaraciones sobrescritas de `.mobile-menu`: `border`, `border-radius`, `background-color`, `color`, `margin`, `width` | C-06: nunca se aplican | No |
| **Mantener** | `.skip-link`, `.prose`, `.lift`, `.control`, `.pulse-dot`, `.hero-grid`, `.project-visual`, `.service-card`, `.mobile-menu` (solo `max-height`, `overflow-y`, `box-shadow`), `.scroll-locked` | Pseudoelementos, keyframes, media queries | No |
| **Consumir** | `200ms` de `.lift` y `.control` → `var(--duration-slow)`; **retirar** `--duration-fast` y `--duration-base` (sin consumidor; `01` §10 las conserva como especificación y se reintroducen cuando haya uso) | Cierra C-07 sin cambiar ninguna duración | No |
| **Eliminar** | `--glass-bg` de `tokens.css` | Sin consumo (C-02); `--glass-border` **se conserva** porque alimenta `border-glassline` | No |

`.nav-bar` propuesto (mismas declaraciones que el header actual, más la red de seguridad):

```css
.nav-bar {
  background-color: var(--nav-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur));
  backdrop-filter: blur(var(--glass-blur));
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .nav-bar { background-color: var(--glass-fallback-bg); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
@supports not (background: color-mix(in srgb, currentColor 50%, transparent)) {
  .nav-bar { background-color: var(--glass-fallback-bg); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .nav-bar { background-color: var(--glass-fallback-bg); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
@media (forced-colors: active) {
  .nav-bar { background-color: Canvas; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none; }
}
```

> Los cuatro bloques de fallback **no cambian nada** en condiciones por defecto (la media/preferencia no está activa). Hoy ese hueco existe: el header real no tiene fallback y activa `backdrop-filter` sin red. Se aprueba como O-3.

### 4.3 `@source not` — verificación

Se conserva `@source not "../../docs";` en la primera línea útil de `tokens.css` (Tailwind `4.3.5` ≥ 4.1, así que la directiva existe).

**Protocolo de 3 sondas** (una vez, al cerrar el paso 2 de §5):

1. **Sonda negativa:** compilar y comprobar que el CSS emitido **no** contiene utilidades que solo aparecen en `docs/`: `.border-accent{` (la usa `06` §4.1, no el código), `.max-w-page`, `.text-2xs`, `.z-sticky`, `.container-page`, `.ui-transition`, `.link-hover`. Basta `Select-String -Path dist/assets/*.css -Pattern "\.text-2xs|\.max-w-page|\.ui-transition"` → **sin coincidencias**.
2. **Sonda positiva:** comprobar que sí están las que usa el código, incluidas las de cadena condicional: `.item-menu`/`.nav-item-active`, `.backdrop-blur-md` (mientras exista), `.rounded-card`, `.shadow-elevated`, `.border-glassline`, `.bg-\[var\(--nav-bg\)\]` (antes del refactor) o `.nav-bar` (después).
3. **Sonda de tamaño:** compilar dos veces, con y sin la línea `@source not`, y comparar bytes del CSS generado. Si el tamaño **no cambia**, la exclusión no está surtiendo efecto y hay que revisar la ruta relativa (se resuelve desde el archivo CSS: `src/styles/../../docs` = `docs/` de la raíz). No se documenta ningún número: se compara y se anota el delta observado.

**Regla:** si una clase solo existe en `docs/`, se documenta en `docs/` como texto y **nunca** se usa en `className` para "probarla".

### 4.4 Presupuesto y medición

| Concepto | Límite | Cómo se mide |
|---|---|---|
| CSS total (un archivo) | **≤ 6,6 KB gzip** (techo) · objetivo ≤ 6,4 | GZip del `.css` de `dist/assets/` |
| JS inicial | **≤ 106,92 KB gzip** (objetivo) · techo 110 KB (ADR-015) | GZip de `dist/assets/*.js` de la ruta de inicio |
| Fuentes | ≤ 60 KB, un `woff2` | Igual que hoy |
| Lighthouse | 1.00 en las 9 rutas | Sin cambios de configuración |

```powershell
# Gzip real de los artefactos, sin dependencias nuevas (.NET incluido en PowerShell)
Add-Type -AssemblyName System.IO.Compression
function Get-GzipKB([string]$Path) {
  $fs = [IO.File]::OpenRead($Path); $ms = [IO.MemoryStream]::new()
  $gz = [IO.Compression.GZipStream]::new($ms, [IO.Compression.CompressionMode]::Compress)
  $fs.CopyTo($gz); $gz.Close(); $fs.Close()
  return [math]::Round($ms.Length / 1KB, 2)
}
Get-ChildItem dist/assets/*.css | ForEach-Object { "{0}: {1} KB" -f $_.Name, (Get-GzipKB $_.FullName) }
```

**Nota honesta sobre el ahorro:** Tailwind ya deduplica utilidades, así que **repetir cadenas en 6 archivos no infla el CSS**; consolida el *markup* (bytes de JS/HTML) y la mantenibilidad. El ahorro de CSS proviene únicamente de C-01/C-02/C-03/C-04/C-06/C-07 (~1,5 KB sin comprimir, del orden de 0,3–0,5 KB gzip) y de no añadir reglas nuevas. La consolidación de primitivas **no debe aumentar** el CSS: si sube, es que se añadieron reglas propias en vez de reutilizar utilidades existentes. Se verifica comparando `dist/assets/*.css` antes/después; no se aprueba ningún Delta positivo sin justificación.

---

## 5. Presentational / Container

### 5.1 Reparto de responsabilidades

| Responsabilidad | Container (`src/pages/**`) | Presentacional (`src/components/ui/**`) |
|---|---|---|
| Datos de `@/content/*` | Sí (importa y deriva) | **No** |
| Estado y efectos (`useState`, `useEffect`, `useRef`, `useSyncExternalStore`) | Sí | **No** |
| Router de datos (`useParams`, `useSearchParams`, `useLocation`) | Sí | **No** |
| SEO (`Seo`, `JsonLd`) | Sí | No |
| Estado de formulario, validación, fetch, idempotencia | Sí | **No** |
| Clases y variantes visuales | No | Sí |
| Marcado accesible del patrón (label, `aria-describedby`, `aria-invalid`) | Aporta los datos | Los **aplica** |
| Formateo puro (`formatYear`, `formatDate`, `formatDateTime`) | Puede pasarlo como prop ya formateado | Solo lo recibe |

**Importaciones permitidas en presentacional:** `react` (solo tipos y `ReactNode`), `react-router-dom` (`Link`, `NavLink`) para primitivas de navegación, `@/content/types` (tipos), `@/lib/format` (funciones puras y deterministas). **Prohibidas:** `@/content/*` como valor, `@/lib/theme`, `@/lib/contact-client`, `@/lib/seo`, `@/components/seo/*`.

### 5.2 Cortes concretos

| Página contenedora | Presentacional a extraer | Props |
|---|---|---|
| `HomePage` | `Hero` (bloque completo del héroe; compone `CodeWindow`) | `name`, `role`, `location`, `valueProposition`, `availability`, `cv: {href, download}`, `primary: {href, label}`, `secondary: {href, label}` |
| `HomePage` | `ApproachGrid` (Bento 5/4/3) | `items: string[]` |
| `HomePage` | `CodeWindow` | `fileName`, `lines: ReactNode[]`, `stack: string[]` |
| `ProjectsPage` | `ProjectFilters` | `value`, `onChange`, `options`, `resultLabel` |
| `ProjectsPage` / `HomePage` | `EmptyState` | `title`, `body`, `action` |
| `ProjectDetailPage` | `CaseStudySection` | `id`, `title`, `body` |
| `ServicesPage` | `ServiceCard` | `service` (tipo `Service`) |
| `ContactPage` | `ContactForm` | `draft`, `errors`, `status`, `serverCode`, `retrySeconds`, `onSubmit`, `onChange`, `onRetry` + refs |
| `ContactPage` | `ContactAside` | `items: {title, body}[]` |
| `AboutPage` | Solo presentacionales ya existentes (`SectionHeader`, `Card`, `Pill`) | — |

**Regla de oro:** el corte se hace **después** de tener las primitivas. Nunca al mismo tiempo: mezclar "extraer componente" y "cambiar clases" impide atribuir una diferencia visual.

> **ContactPage (614 líneas) es la única página que justifica un corte real**: `ContactForm` recibe estado por props y no conoce `useSearchParams`, ni `submitContact`, ni `privacyPolicy`. La lógica de foco al primer error, idempotencia y anuncios **se queda en el contenedor**; el presentacional solo pinta y emite eventos. Esto no cambia el DOM generado, que es lo que garantiza los 0 píxeles.

---

## 6. Guía de migración para `frontend`

### 6.1 Orden de extracción (7 pasos, 0–6, cada uno con su propio commit)

| Paso | Qué | Archivos | Por qué en este orden |
|---|---|---|---|
| **0** | Captura de baseline (§2.2) + `git rev-parse HEAD` + medición gzip | — | Sin baseline no hay gate |
| **1** | Limpieza CSS sin tocar TSX: mover print, borrar `.glass-surface` y sus fallbacks, borrar regla de error duplicada, `--glass-bg`, `padding: auto`, declaraciones sobrescritas de `.mobile-menu` | `base.css`, `tokens.css`, `print.css` (nuevo), `main.tsx` | Es el único paso 100 % verificable con capturas sin leer React |
| **2** | `.nav-bar` + `.nav-item-active`; sustituir `bg-[var(--nav-bg)]` y `item-menu`; consumir `--duration-*` | `base.css`, `Header.tsx` | Cierra C-03/C-05/C-07 y la sonda de `@source` |
| **3** | `ButtonLink`/`Button` completo + `Card` + `Pill` + `Section` + `SectionHeader` | `components/ui/*`, `pages/home/HomePage.tsx` primero | Home concentra el botón primario, 3 tarjetas, 2 píldoras de disponibilidad, 2 cabeceras de sección y 4 grids: el mejor banco de pruebas |
| **4** | Migrar el resto de páginas a las primitivas (Proyectos → Servicios → Sobre mí → Detalle → Gracias/Privacidad/404) | `pages/**` | Una ruta por commit y una captura por ruta |
| **5** | `Field` + corte `ContactForm`; después cortes presentacionales del resto (§5.2) | `components/ui/Field.tsx`, `pages/contact/**` | El formulario es lo más frágil en a11y: va al final, con las primitivas ya estables |
| **6** | Barrido final: gates de §6.4, presupuesto, axe, print, budgets | — | Cierre |

### 6.2 Antes / después (3 ejemplos reales)

**A. Botón primario del CV (`AboutPage.tsx:93-99`)**

```tsx
// ANTES · 6 utilidades repetidas a mano, sin justify-center ni estado active
<a
  href={site.cvPath}
  download={site.cvFileName}
  className="lift inline-flex min-h-11 items-center gap-2 rounded-control bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover"
>
  Descargar CV en PDF
</a>

// DESPUÉS · misma apariencia en reposo; `download` conserva el nombre del archivo
<ButtonLink href={site.cvPath} download={site.cvFileName} variant="primary">
  Descargar CV en PDF
</ButtonLink>
```

**B. Tarjeta de proyecto (`ProjectCard.tsx:14-49`)**

```tsx
// DESPUÉS · el contenedor visual desaparece; el contenido se compone
<Card as="article" stack lift clip height="fit">
  <div aria-hidden="true" className="project-visual" />
  <div className="flex flex-1 flex-col p-6">
    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
      <span>{typeLabel[project.type]}</span>
      <span aria-hidden="true">·</span>
      <span>{formatYear(project.year)}</span>
      {project.featured ? <Pill tone="accent" size="badge">Destacado</Pill> : null}
    </div>
    {/* …título, resumen… */}
    <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tecnologías" role="list">
      {project.technologies.map((tech) => (
        <Pill key={tech} as="li" size="tech">{tech}</Pill>
      ))}
    </ul>
    <ButtonLink
      href={`/proyectos/${project.slug}/`}
      variant="quiet"
      arrow
      className="mt-5"
    >
      Ver caso de estudio
      <span className="sr-only">: {project.title}</span>
    </ButtonLink>
  </div>
</Card>
```

> El `sr-only` se mantiene **dentro** del `ButtonLink` para conservar el nombre accesible (A11Y-IMG-04). La flecha la añade `arrow` como `<span aria-hidden="true">→</span>`, igual que hoy.

**C. Campo de formulario (`ContactPage.tsx:346-374`)**

```tsx
// DESPUÉS · 5 campos y 6 errores colapsan en la misma llamada
<Field
  name="name"
  label="Nombre"
  required
  hint={`Entre ${limits.nameMin} y ${limits.nameMax} caracteres.`}
  error={errorFor('name') ? fieldMessage('name', errorFor('name')!.code) : undefined}
  value={draft.name}
  onChange={(value) => update('name', value)}
  autoComplete="name"
  maxLength={limits.nameMax}
  readOnly={isSubmitting}
  ref={nameRef}
/>
```

Debe conservar **exactamente**: `id`, `for`, `name-error`, `name-help`, `aria-describedby` compuesto, `aria-invalid` solo con error, `required` + `aria-required`, `readOnly` durante el envío y el `⚠ aria-hidden` del mensaje.

### 6.3 Nombres de archivo (nada más)

```text
src/components/ui/ButtonLink.tsx   ← ButtonLink + Button (una tabla de clases)
src/components/ui/Card.tsx
src/components/ui/Pill.tsx
src/components/ui/Section.tsx
src/components/ui/SectionHeader.tsx
src/components/ui/Field.tsx
src/components/ui/Container.tsx    ← existente, sin cambios
src/components/ui/ProjectCard.tsx  ← existente, pasa a componer Card + Pill + ButtonLink
src/components/ui/ServiceIcon.tsx  ← existente, sin cambios
src/components/ui/EmptyState.tsx   ← solo si se extrae (§5.2); opcional
src/styles/print.css               ← nuevo, ya previsto por 06 §2
```

Prohibido crear: `field-classes.ts`, `button-styles.ts`, `variants.ts`, `cn.ts`, `ui/index.ts` de barrel y cualquier capa de estilos por componente.

### 6.4 Criterios de "listo" (por paso, obligatorios)

| # | Criterio | Comando / verificación |
|---|---|---|
| 1 | Tipos y lint en verde | `npm run typecheck && npm run lint` |
| 2 | Tests (incluye axe en componentes) | `npm run test` |
| 3 | Build + verificación de HTML | `npm run build && npm run verify:build` |
| 4 | **0 píxeles** en las capturas del paso | Comparación de §2.2 |
| 5 | Sin hex nuevos ni colores literales | `grep -RInE "#[0-9a-fA-F]{6}" src --include=*.tsx` → vacío |
| 6 | Sin valores arbitrarios nuevos | `grep -RInE "(text|bg|border|w|h|p|m|gap|z)-\[" src` → solo la lista justificada de §6.5 |
| 7 | Sin `dark:` ni `outline-none` | `grep -RIn "dark:\|outline-none" src` → vacío |
| 8 | Vidrio solo en navbar | `grep -RIn "backdrop" src` → `base.css` (`.nav-bar`) y `Header.tsx` |
| 9 | Clases dinámicas: ninguna concatenación | Revisión: todos los mapas son `Record<T, string>` literales |
| 10 | Presupuesto | CSS ≤ 6,6 KB gzip · JS ≤ 106,92 KB gzip (§4.4) |
| 11 | Accesibilidad | axe 0 serious/critical · Lighthouse 1.00 · recorrido de teclado de `05` §13.1 en la ruta tocada |
| 12 | Print | PDF de `/sobre-mi/` sin cambio (salvo O-2 aprobado) |
| 13 | Regresión de foco en el formulario | Enviar vacío: el foco va al primer campo inválido y el resumen se anuncia una vez |

### 6.5 Lista justificada de valores arbitrarios que **permanecen**

| Valor | Archivo | Motivo |
|---|---|---|
| `text-[11px]` | `ProjectDetailPage.tsx:72` | No existe utilidad equivalente; normalizar a 12 px cambia píxeles (F-04) |
| `leading-[1.05]` | `HomePage.tsx:58` | `leading-none` = 1 y `leading-tight` = 1.25; ninguno coincide |
| `w-[calc(100%-2rem)]` | `Header.tsx:117` | Cálculo con gap de 1 rem por lado |
| `accent-[var(--accent-primary)]` | `ContactPage.tsx:529` | El color del checkbox nativo exige una variable de acento |
| `aspect-[4/5]` → **`aspect-4/5`** | `AboutPage.tsx:104` | **Se sustituye**: equivalente exacto en Tailwind 4 |
| `max-w-[240px]` → **`max-w-60`** | `AboutPage.tsx:104` | **Se sustituye**: 15 rem = 240 px |

---

## 7. Correcciones opcionales (sujetas a aprobación del `lead`)

Ninguna entra en el gate de 0 píxeles; todas están justificadas y acotadas.

| ID | Corrección | Efecto | Riesgo | Recomendación |
|---|---|---|---|---|
| **O-1** | `scroll-padding-top: calc(var(--header-height) + 0.625rem)` y `--header-height: 3.5rem / 4rem` | `<lg` sigue en 66 px; `≥lg` pasa a 74 px | Solo afecta al scroll de anclas y al foco con teclado | Aprobar en paso 2; si se quiere 0 absoluto, mantener 66 px y dejar la deuda escrita |
| **O-2** | Forzar en print `--accent-text: #880000`, `--accent-primary: #880000`, `--border-strong: #8E8E93` | En oscuro, el texto acentuado impreso pasa de ≈3,3:1 a 10,26:1 | Ninguno en pantalla | Aprobar: hoy imprimir en oscuro incumple AA |
| **O-3** | Fallbacks `@supports`/`prefers-reduced-transparency`/`forced-colors` en `.nav-bar` | Solo con esas preferencias activas (hoy sin estilo) | Cambia píxeles **solo** bajo preferencia de accesibilidad | Aprobar: `05` A11Y-CON-07 y A11Y-ADP-06 lo exigen |
| **O-4** | `.mobile-menu`: alinear radio a 20 px y borde a 1 px según `07` §4.1 | Panel 12→20 px y borde 2→1 px | Cambio visible en el menú móvil | **No** en este refactor; ticket aparte |
| **O-5** | Píldoras de tecnología de `/proyectos/<slug>/`: `11px → text-2xs (12px)` y fondo `bg-canvas` | +1 px de texto y fondo | Cambio visible | **No** en este refactor; ticket aparte |

---

## 8. Riesgos y mitigaciones

| # | Riesgo | Señal de que está ocurriendo | Mitigación |
|---|---|---|---|
| R-01 | **Deriva visual por consolidación** (elegir una cadena "parecida" en vez de la exacta) | Una captura con 1–2 px de diferencia en padding o interlineado | Regla 6 de §3.0: la cadena se copia **verbatim** de la aparición más frecuente; si hay dos, se crean dos variantes. Gate de capturas por paso |
| R-02 | **Pérdida de variantes** (`bg-canvas` vs `bg-surface` en la píldora de disponibilidad; `px-2.5` vs `px-3`; `border-2` de cabecera vs `border` de contenido) | Alguien "unifica" dos apariencias para simplificar el API | Las variantes divergentes son **obligatorias** en el API (§3.2–3.6). Unificarlas exige O-4/O-5 o un ticket con aprobación |
| R-03 | **Clases dinámicas que Tailwind no detecta** | El botón sale sin fondo en producción pero bien en dev | Prohibida la concatenación y el `map` de plantillas; todo `Record<Variant, string>` con literales. Verificación: buscar en el CSS emitido la clase de **cada** variante (§4.3 sonda positiva) |
| R-04 | **Especificidad y orden de capas** al mover reglas | Un borde de error de 1 px, un radio distinto, un hover que no aplica | El bloque de error sigue **sin capa** (gana a utilidades); `components` nunca se declara después de `utilities`; `.lift`/`.control` mantienen su `@media (hover:hover)` |
| R-05 | **Regresión en print** al moverlo a `print.css` | Páginas en blanco, URLs duplicadas, radios visibles | Importar `print.css` **después** de `base.css`; conservar los `!important` existentes; PDF comparado en cada paso |
| R-06 | **Regresión de accesibilidad en `Field`** (ids, `aria-describedby`, foco) | axe marca `label` o `aria-describedby` inválido; el foco no va al primer error | §6.4 #13; test `ContactPage.a11y.test.tsx` debe seguir pasando sin cambios |
| R-07 | **CSS crece en lugar de bajar** | El `.css` de `dist` sube por encima de 6,6 KB | Si una primitiva necesita una regla nueva, no se acepta: se reutiliza utilidad existente. El paso 1 es el único que añade bytes (`.nav-bar`, compensado por lo eliminado) |
| R-08 | **JS crece** por componentes nuevos | El chunk `app` de inicio supera 106,92 KB gzip | Primitivas sin hooks, sin `memo`, sin dependencias; medir el chunk de inicio, no el total |
| R-09 | **`@source not` mal apuntado** | El CSS no baja al aplicarlo, o desaparece una clase usada | Sondas de §4.3 antes de dar el paso 1 por cerrado |
| R-10 | **Hidratación**: usar `window`/`matchMedia` en una primitiva | Aviso de hidratación en consola y parpadeo | Prohibido en presentacional; `ThemeToggle` sigue siendo contenedor de su propia lógica |
| R-11 | **Pulso del punto de disponibilidad** contamina las capturas | Cada captura difiere en el punto | Capturar siempre con `prefers-reduced-motion: reduce` (§2.2) |
| R-12 | **Deriva documental**: `06` §4.2 y `03` §5.1 listan `.glass-pill`, `.elevated`, `.ui-transition`, `.link-hover` | `revisor` exige clases que no existen | La lista real es §3.8. `lead` debe sincronizar `06`/`03`/`07` en su próxima revisión (este documento no los edita) |

---

## 9. Decisiones y supuestos

| ID | Decisión / supuesto | Motivo |
|---|---|---|
| **S-01** | El gate de 0 píxeles se mide contra la **implementación actual**, no contra los wireframes de `07` | La implementación difiere de `07` en la cabecera (barra ancha fija con `border-b-2`, no cápsula flotante) y en el panel móvil (12 px/2 px, no 20 px/1 px). Optimizar no es corregir: eso va en O-4/O-5 |
| **S-02** | `.glass-surface` se elimina porque **no se usa**; el contrato de vidrio pasa a `.nav-bar` | `grep` sin resultados en TSX. `07` §3.1 sigue siendo la referencia de fórmula para la cápsula futura |
| **S-03** | `--glass-bg` se elimina; `--glass-border`, `--glass-blur` y `--glass-fallback-*` se conservan | `--glass-border` alimenta `border-glassline` (usada); `--glass-blur` pasa a consumirse en `.nav-bar`; los fallback los usa `.nav-bar` |
| **S-04** | Umbral de extracción ≥ 3 apariciones | Evita el "componente por átomo" que el encargo prohíbe y que ya evitó el MVP |
| **S-05** | Sin `clsx`/`cva`/`tailwind-merge` | Prohibido añadir dependencias; los mapas literales bastan y son seguros para Tailwind |
| **S-06** | `className` sobre primitivas: **solo layout** | Mantiene la regla de `06` §5.1 y evita que una página redefina color o tipografía |
| **S-07** | `Pill` ≡ `Badge` y `SectionHeader` ≡ `SectionHeading` de `03` §5.2 / `06` §5.1 | Un solo concepto con el nombre del encargo; no se crean duplicados |
| **S-08** | `Button` (ejecuta) y `ButtonLink` (navega) comparten tabla de clases y archivo | `03` §5.2 ya los documenta como una fila; separarlos duplicaría la cadena |
| **S-09** | Los grids **no** se extraen | No hay dos rejillas idénticas; §3.7 documenta la matriz |
| **S-10** | `print.css` se crea como archivo | Ya está previsto en `06` §2; no es un archivo nuevo improvisado |
| **S-11** | Los números de línea citados corresponden a `feat/bento-glass-redesign` en la fecha del documento | Si `frontend` ya movió líneas, se localiza por la cadena literal, que es estable |
| **S-12** | No se toca el contenido, el microcopy ni el orden del DOM | Cualquier cambio de DOM invalida la comparación de capturas y el SSG |

---

## 10. Preguntas para el `lead`

1. ¿Se aprueba **O-1** (scroll-padding con `--header-height`; `≥lg` pasa de 66 a 74 px, sin efecto en reposo) o se mantiene 66 px en duro y se registra como deuda?
2. ¿Se aprueban **O-2** (acento en print) y **O-3** (fallbacks de accesibilidad de `.nav-bar`)? O-3 es la única que puede cambiar píxeles, y solo con `prefers-reduced-transparency`, `prefers-contrast` o `forced-colors` activos.
3. ¿Se abre ticket para **O-4** (panel móvil a 20 px/1 px) y **O-5** (píldoras de tecnología a 12 px con fondo)?
4. ¿Se sincronizan `06` §4.2 y `03` §5.1 con la lista real de clases propias (§3.8) y con `Pill`/`SectionHeader`, o se pospone a la revisión 1.3 de esos documentos? Este documento no los edita.
5. ¿Se acepta que el ahorro de CSS sea modesto (0,3–0,5 KB gzip) y que el beneficio principal sea de mantenibilidad y de markup? El presupuesto de 6,6 KB se cumple; el de 4 KB de `07` §0 no aplica al CSS acumulado, solo al CSS añadido por el rediseño.

---

## 11. Verificación final de este documento

| Qué | Cómo | Responsable |
|---|---|---|
| Cada cifra de §1 corresponde al código | Recontar por cadena literal en la rama indicada | `diseno` + `revisor` |
| Las 6 primitivas cubren todas las apariciones listadas | Recorrido de §1.1 contra §3 | `frontend` |
| 0 píxeles en 90 capturas + 4 PDF | §2.2 | `qa` |
| CSS ≤ 6,6 KB y JS ≤ 106,92 KB gzip | §4.4 | `devops` / `revisor` |
| axe 0 serious/critical y Lighthouse 1.00 | `npm run test` + Lighthouse CI | `qa` |
| Sondas de `@source not` | §4.3 | `frontend` + `revisor` |
| Sin clases dinámicas ni valores arbitrarios nuevos | §6.4 #6 y #9 | `revisor` |
