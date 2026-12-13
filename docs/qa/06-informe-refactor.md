# 06 · Informe de QA — Refactor Presentational/Container y optimización de estilos

**Rama:** `feat/presentational-container`
**Commits verificados:** `c43b1a8` (corte de páginas + regla ESLint + limpieza de CSS) y **`073023f`** (HEAD al cerrar este informe: primitivas `Pill`/`SectionHeader`, frontera completa en ESLint, test de arquitectura, `@source` acotado y rebaseline de CSS)
**Base de comparación:** `647dd39` (`feat/content`; `30b5c7b` solo añade documentación, mismo código)
**Cierre:** re-verificado en **`88da2b1`** — ver **§12** (nota de cierre, QA-RF-06 resuelto y veredicto final).
**Fecha:** 2026-12-13 · **Autor:** `qa`
**Referencias:** `docs/requirements/07-arquitectura-componentes.md` (AC-ARQ-01…17), `docs/architecture/04-adrs.md` (ADR-016), `docs/design/08-optimizacion-estilos.md` (§3–§5)

---

## 0. Veredicto

> ### APROBADO CON OBSERVACIONES
>
> El producto es **equivalente al anterior** en todo lo medible: 8 de los 10 documentos pre-renderizados tienen el **DOM normalizado idéntico** a `647dd39`; los otros 2 (`/proyectos/` y `/servicios/`) difieren **solo** en que el `<header>` del encabezado pasó a ser `<div>` (+1 elemento contenedor) —con **geometría idéntica** y **0 impacto de accesibilidad medido**—; en las 46 combinaciones de geometría la única variación de posición es de 0,02 px en un enlace del inicio; `npm run ci` y `npm run smoke` están en verde con **240/240** pruebas; axe da **0 violaciones en 20 auditorías**; y los presupuestos mejoran (CSS **6,98 KB** frente a 7,04; JS **+0,25 KB**, dentro del techo blando).
>
> No hay defectos **blocker** ni **high**. Quedan **un defecto medium** (pérdida del elemento semántico `<header>` en dos rutas, trivial de corregir) y **cuatro low**, más desviaciones documentales que impiden firmar el cierre completo de AC-ARQ: duplicación de cadenas aún no eliminada (AC-ARQ-04/13), `ContactPage` sin separar, contrato de las primitivas distinto de `08` §3.3/§3.5, limpieza de CSS parcial y AC-ARQ-17 pendiente.

**Qué NO cubre este veredicto:** Lighthouse y Core Web Vitals de campo, navegadores distintos de Chromium, capturas PNG comparadas y la impresión en PDF (ver §8). Tampoco certifica cambios posteriores a `073023f`.

> **Actualización de cierre (`88da2b1`).** La verificación se repitió sobre el HEAD final: **QA-RF-06 queda RESUELTO** (`/proyectos/` y `/servicios/` vuelven a emitir `<header>` con su `H1`; axe 0/20; textos y metadatos idénticos). Aparece un residuo low (QA-RF-07: `<div>` interno y caja del `<header>` a ancho completo, sin impacto medido). El **veredicto final y las cifras definitivas están en §12**; las secciones 1–11 se conservan como histórico de la verificación sobre `073023f`.

---

## 1. Alcance, método y trazabilidad

### 1.1 Qué se verificó

| Etapa | Commits | Contenido |
|---|---|---|
| A | `30b5c7b` (docs) | Requisito `07`, ADR-016, `08` |
| B | `c858447`, `68b5eb1`, `c43b1a8` | 6 páginas separadas en contenedor + secciones presentacionales, regla ESLint de imports, limpieza de CSS |
| C | `0da5af6`, `f926f7e`, `7498c13`, `af03711`, `073023f` | Frontera completa (hooks + `import.meta`), primitivas `Pill`/`SectionHeader`, test de arquitectura, `@source` acotado a `src`, rebaseline documental del CSS |

La etapa B se verificó por completo de forma aislada (mismos resultados de equivalencia que la etapa C). Este informe reporta el estado de **`073023f`**; las cifras de la etapa B se conservan solo como contraste.

### 1.2 Artefactos

| Artefacto | Origen | Hashes |
|---|---|---|
| HEAD | `npm run ci` de `073023f` | `app-DbliugfT.js`, `vendor-react-BAaUiNXp.js`, `style-Bbbsv3Mg.css`, `SectionHeader-BFXhBr5i.js`, `theme-init.js` |
| Base | `git archive 647dd39` + `npm run build` en directorio temporal | `app-DjzIPQyh.js`, `vendor-react-BAaUiNXp.js`, `style-QIC-l8IF.css`, `theme-init.js` |

Servidores: `serve-dist` en `:4173` (HEAD) y servidor estático propio en `:4176` (base).
Navegador: Chrome *headless* manejado por CDP (WebSocket nativo de Node 24). `axe-core` 4.14.1 ya presente en `devDependencies`. **Ninguna dependencia nueva.**

### 1.3 Contexto de concurrencia

El árbol avanzó **cinco commits** y se reconstruyó `dist/` varias veces por otros roles mientras se ejecutaba la etapa B. Por eso la etapa B se cerró con el artefacto `app-CXCvpN_9.js` y la etapa C se re-ejecutó completa sobre `073023f` con su artefacto propio. También desaparecieron de `dist/` `sitemap.xml` y `robots.txt` en un rebuild ajeno: se regeneraron con `npm run sitemap` y se compararon (idénticos byte a byte).

Al cerrar el informe había **trabajo sin comitear** en `src/components/ui/Pill.tsx` y `src/components/ui/SectionHeader.tsx` (añaden `as?: 'div' | 'header'` y tipografía por defecto en un `Record`), orientado a cerrar QA-RF-06 y D-09. **No está verificado aquí**: si se comitea, hay que repetir §4.2 y §4.3 y comprobar que los llamadores pasan `as="header"`.

### 1.4 Limitación de entorno

El *sandbox* limita cada proceso a ~450 MB. `tsc` y `vite build` fallan con *out of memory* por defecto; se ejecutaron con `NODE_OPTIONS=--max-old-space-size=1024` (CI) y `256` (build de la base). Es una restricción del entorno, no del producto.

---

## 2. Pipeline y humo (AC-ARQ-08)

| Paso | Resultado |
|---|---|
| `typecheck` (`tsc` ×2) | ✅ |
| `lint` (`eslint .`) | ✅ |
| `content:check` | ✅ `2 proyectos, 4 servicios, 6 rutas` (idéntico a la base) |
| `test` | ✅ **240/240** en **20** archivos (235 + 5 de `src/architecture.test.ts`) |
| `build` (cliente + SSR + `postbuild`) | ✅ 3 hashes CSP, `404.html`, `version.json` |
| `sitemap` | ✅ 8 URLs |
| `verify:build` | ✅ **9 páginas** |
| `smoke` (contra `:4173`) | ✅ **13/13** |

`api/health` se omite: en `localhost:3000` responde otro servicio (`Farmanimal API`), como en ejecuciones anteriores.

---

## 3. Matriz de criterios de aceptación (AC-ARQ)

Leyenda: ✅ cumplido · ⚠️ parcial · ❌ no cumplido · ⏳ no verificable · ➖ fuera del alcance declarado.

### 3.1 Separación de responsabilidades

| ID | Estado | Evidencia |
|---|---|---|
| **AC-ARQ-01** Contenedor por página | ✅ (con reserva de nombre) | 7 rutas con `export default` único (`HomePage`, `ProjectsPage`, `ProjectDetailPage`, `ServicesPage`, `AboutPage`, `ContactPage`, `PrivacyPage`), todas consumidas por `src/routes.tsx` sin cambios. **Reserva:** se conserva `*Page.tsx` en vez de `*PageContainer.tsx` (ADR-016 §1). |
| **AC-ARQ-02** Presentacionales puros | ✅ | `no-restricted-imports` (contenido, SEO, páginas, layouts, API, `db`, tema) **y** `no-restricted-syntax` (`CallExpression[callee.name=/^use[A-Z]/]`, `MetaProperty`) —cerrado en `0da5af6`—; `src/architecture.test.ts` lo verifica además sobre el código real. `grep`: 0 hooks, 0 `import.meta` en `sections`/`ui`. |
| **AC-ARQ-03** Contenedores sin presentación | ✅ | 0 `className` en los 6 contenedores refactorizados. Su JSX solo compone fragmento, `Seo`/`JsonLd` y secciones. Excepción declarada: `ContactPage`. |
| **AC-ARQ-04** Primitivas con literales estáticos | ⚠️ | `Pill` (variantes en `Record<'tech'\|'accent', string>`) y `SectionHeader` existen y no concatenan nombres. Faltan `Card`, `Section`, `Field`; `SectionHeader` y `Pill` aceptan `className`/`titleClassName` que **reexpresan tipografía y color** en el llamador (desviación D-09/D-10). |

### 3.2 Equivalencia de producto

| ID | Estado | Evidencia |
|---|---|---|
| **AC-ARQ-05** HTML semántico y texto idénticos | ⚠️ | **8 de 10** documentos IDENTICAL (§4.2). `/proyectos/` y `/servicios/`: el texto es idéntico carácter por carácter y el `h1` sigue siendo uno, pero el `<header>` del encabezado pasó a `<div>` y se añadió un `<div>` contenedor (**QA-RF-06**). |
| **AC-ARQ-06** Metadatos, JSON-LD y rutas intactos | ✅ | `title`, `description`, `og:*`, `twitter:*`, canonical, `lang="es-CO"`, `noindex` y JSON-LD `Person` idénticos en los 10 documentos; `sitemap.xml` y `robots.txt` **byte a byte** iguales; `.htaccess` idéntico salvo los 3 hashes CSP (3 en ambos); 404 real; `verify:build` 9/9. |
| **AC-ARQ-07** Red de seguridad completa | ✅ | 240 pruebas, 0 `.only`/`.skip`/`.todo`; ninguna eliminada; `ContactPage.a11y.test.tsx` y `ProjectCard.test.tsx` intactos; se **añaden** 5 pruebas de arquitectura. |
| **AC-ARQ-08** Pipeline y humo en verde | ✅ | §2. |

### 3.3 Calidad percibida y presupuestos

| ID | Estado | Evidencia |
|---|---|---|
| **AC-ARQ-09** Sin regresiones visuales | ✅ (método alternativo) | 46 combinaciones (10 documentos × 2 temas × 320/1440; inicio a 320/360/768/1024/1440): **28 idénticas**, 10 con **0,02 px** en un solo enlace (QA-RF-03) y 8 con **+1 elemento** en `/proyectos/` y `/servicios/` (wrapper de `SectionHeader`) cuya sonda puntual (altura de documento, `main`, `h1`, primer bloque, `select`, primer `article`, `footer`) es **idéntica** a 320 y 1440 px. **0 desbordamientos horizontales.** Sin capturas PNG comparadas (§8). |
| **AC-ARQ-10** Lighthouse igual o mejor | ⏳ | `lighthouse` no está instalado ni en caché; no se añaden dependencias. LCP/CLS/TBT de laboratorio medidos en `c43b1a8` (§4.5); axe 0/20. **No se firma el 1,00.** |
| **AC-ARQ-11** Presupuesto de CSS ≤ 6,6 KB | ⚠️ | HEAD **6,98 KB** gzip; base **7,04 KB**. El refactor **reduce 0,06 KB**, pero sigue por encima del techo original de 6,6 KB, que ya estaba incumplido en la base. `D-35` (commit `073023f`) rebaseliniza a **7,0 KB**; con ese criterio se cumple. |
| **AC-ARQ-12** Presupuesto de JS | ✅ | Inicio **106,15 KB** gzip (base 105,90; **+0,25**): techo blando 107, duro 110. `vendor-react` 95,39 sin cambios; `app` 10,42; `theme-init` 0,34. Chunk mayor de ruta: `ContactPage` 5,75 KB. Sin altas en `package.json`/lockfile, sin `lazy()` nuevo, inicio *eager*. Aparece un chunk compartido `SectionHeader-BFXhBr5i.js` (0,32 KB) por servir a dos rutas perezosas: consecuencia del code-splitting, no de un import dinámico nuevo. |

### 3.4 Higiene, accesibilidad y límites

| ID | Estado | Evidencia |
|---|---|---|
| **AC-ARQ-13** Duplicación eliminada del inventario | ❌ / ⚠️ | El H1 de página sigue **×7** (`5` inline + `2` pasados como `titleClassName`), el *eyebrow* **×9** (1 en la primitiva + 8 en llamadores), el campo ×5 con `w-full` duplicado, el error ×6. `SectionHeader` no absorbe la tipografía: la recibe por props, así que la cadena canónica se repite en cada llamador. |
| **AC-ARQ-14** Accesibilidad intacta | ✅ | axe **20 auditorías (10 rutas × 2 temas): 0 violaciones**, 0 errores de consola, 0 peticiones fallidas. Skip link primer foco con `outline: solid 2px`/offset 2 px; menú móvil: Enter abre, foco atrapado, Escape cierra y devuelve el foco al disparador, `scroll-locked` retirado (verificado con eventos de entrada reales). Formulario: `label/for`, `aria-describedby`, `aria-invalid`, `role="alert"/"status"` **sin cambios por diff ni por DOM**. El foco al primer error y los anuncios no tienen prueba automatizada, igual que antes. |
| **AC-ARQ-15** CSP y estilos sin inline | ✅ | `dist/**/*.html`: 0 atributos `style=` y 0 bloques `<style>`. 3 hashes SHA-256 inyectados y validados por `verify:build`; `style-src 'self'` intacto. |
| **AC-ARQ-16** Fronteras y archivos intocables | ✅ | `git diff --stat 647dd39..HEAD` sobre `src/content`, `src/lib`, `api`, `shared`, `db`, `deploy`, `.github`, `package.json`, `package-lock.json`: **vacío**. Ningún presentacional importa `api/**`/`db/**`; dirección `pages → sections → ui` sin ciclos. |
| **AC-ARQ-17** Documentación de la estructura viva | ➖ | Inventario y trazabilidad son de `producto`/`lead`. No verificado por QA. |

---

## 4. Mediciones

### 4.1 Presupuestos (gzip nivel 9)

| Artefacto | Base `647dd39` | HEAD `073023f` | Δ |
|---|---:|---:|---:|
| CSS (un archivo) | 7,04 KB | **6,98 KB** | **−0,06** |
| JS inicio (`app` + `vendor-react` + `theme-init.js`) | 105,90 KB | **106,15 KB** | **+0,25** |
| `app-*.js` | 10,16 | 10,42 | +0,26 |
| `vendor-react-*.js` | 95,39 | 95,39 | 0 |
| `theme-init.js` | 0,35 | 0,34 | −0,01 |
| `ContactPage-*.js` (mayor chunk de ruta) | 5,75 | 5,75 | 0 |
| Chunk compartido nuevo | — | 0,32 (`SectionHeader`) | +0,32 |

El CSS baja por la eliminación de `.glass-surface` y sus 4 bloques de *fallback*, la regla de error duplicada, `padding: auto` y el `@source` acotado a `src/` (`af03711`), que evita escanear `docs/`. En la etapa B (sin `@source` acotado) el CSS era 7,01 KB.

### 4.2 Equivalencia de DOM (AC-ARQ-05/06)

Método: `jsdom` sobre los HTML pre-renderizados; se eliminan `class`, `style`, `nonce`, `integrity` y `src`/`href` de assets con hash; atributos ordenados; nodos de texto contiguos fusionados; se conserva `lang`, `data-theme`, `title`, `meta[name|property|http-equiv]`, `link[rel]` no-asset y todo el árbol de `body` con `aria-*`, `id`, `for`, `href`, `role`, `name`, `type`, `value`, `required`, `tabindex` y el JSON-LD.

| Documento | Nodos/atributos | Resultado |
|---|---:|---|
| `index.html` | 279 | **IDENTICAL** |
| `proyectos/index.html` | 200 | **DIFF**: `<header>` → `<div>` `<div>` |
| `proyectos/proyecto-academico-1/index.html` | 174 | **IDENTICAL** |
| `proyectos/proyecto-academico-2/index.html` | 172 | **IDENTICAL** |
| `sobre-mi/index.html` | 217 | **IDENTICAL** |
| `servicios/index.html` | 403 | **DIFF**: `<header>` → `<div>` `<div>` |
| `contacto/index.html` | 208 | **IDENTICAL** |
| `contacto/gracias/index.html` | 131 | **IDENTICAL** |
| `privacidad/index.html` | 204 | **IDENTICAL** |
| `404.html` | 133 | **IDENTICAL** |

Detalle de la diferencia: en ambas rutas el `<header class="max-w-2xl">` se sustituye por `<div class="flex flex-wrap items-end justify-between gap-4 max-w-2xl"><div class="max-w-2xl">…</div></div>`; el texto, los encabezados (`h1`, `h2`, `h3`), las listas, los enlaces, los `aria-*` y los `id` son idénticos, y el número de `h1` sigue siendo 1.

### 4.3 Geometría renderizada (proxy de "0 píxeles")

Método: misma sesión de Chrome, mismo ancho, `prefers-reduced-motion: reduce`, tema por `data-theme` + `localStorage`, `document.fonts.ready` resuelto; se captura `getBoundingClientRect` (x, y absoluta, ancho, alto a 0,01 px) de todos los elementos de `body` y se comparan base y HEAD índice a índice.

| Métrica | Resultado |
|---|---|
| Combinaciones comparadas | **46** |
| Idénticas | **28** |
| Home (10 combinaciones) | 1 elemento con **0,02 px** de ancho («Ver los N proyectos →») |
| `/proyectos/`, `/servicios/` (8 combinaciones) | **+1 elemento** (wrapper del `SectionHeader`); no comparable índice a índice |
| Sonda puntual en esas dos rutas (320 y 1440 px) | **IDÉNTICA** en altura de documento, `main`, `h1`, primer bloque, `select`, primer `article` y `footer` |
| Desbordamientos horizontales | **0** |

No se generaron capturas PNG: sin herramienta de *visual regression* (prohibida como dependencia nueva), la comparación fiable es numérica; la huella cubre posición y tamaño de todos los elementos, no color ni tipografía rasterizada (§8).

### 4.4 Accesibilidad con axe + red

| Métrica | Resultado |
|---|---|
| Auditorías (10 documentos × claro/oscuro) | **20** |
| Violaciones | **0** (solo se cuentan `violations`; lo no evaluable en headless queda en `incomplete`, p. ej. contraste sobre fondos translúcidos) |
| Errores de consola | **0** |
| Peticiones fallidas | **0** |
| Desbordamiento a 360 px | **0** en las 10 rutas |

### 4.5 Core Web Vitals de laboratorio (medidos en `c43b1a8`, **no repetidos** tras las primitivas)

| Ruta (claro) | LCP | CLS | TBT |
|---|---:|---:|---:|
| `/` | 500 ms\* | 0,0000 | 21 ms |
| `/` (oscuro, 2.ª carga) | 68 ms | 0,0000 | 0 ms |
| `/proyectos/` | 120 ms | 0,0000 | 0 ms |
| `/proyectos/proyecto-academico-1/` | 80 ms | 0,0000 | 0 ms |
| `/proyectos/proyecto-academico-2/` | 72 ms | 0,0000 | 0 ms |
| `/sobre-mi/` | 72 ms | 0,0000 | 0 ms |
| `/servicios/` | 84 ms | 0,0000 | 0 ms |
| `/contacto/` | 188 ms | 0,0000 | 0 ms |
| `/contacto/gracias/` | 60 ms | 0,0000 | 0 ms |
| `/privacidad/` | 84 ms | 0,0000 | 0 ms |
| `404.html` | 64 ms | 0,0000 | 0 ms |

\* Primera carga con descarga de la fuente variable; con caché caliente, 68 ms. Sin throttling: **no representativo de 4G**.

### 4.6 Clases emitidas vs usadas

| Métrica | HEAD (`style-Bbbsv3Mg.css`) |
|---|---:|
| Selectores de clase definidos en el CSS emitido | **287** |
| Usos de clase en el HTML pre-renderizado | 1.277 |
| Clases usadas **sin regla** en el CSS | **0** |

Se tokeniza el CSS respetando los escapes de Tailwind (`\:`, `\[`, `\]`, `\/`, `\.`) y se descartan los metacaracteres no escapados. **No hay clases perdidas** tras acotar `@source` a `src/` ni por plantillas dinámicas: `lg:col-span-5/4/3`, `md:col-span-2`, `aspect-[4/5]`, `text-[11px]`, `accent-[var(--accent-primary)]` y `w-[calc(100%-2rem)]` siguen presentes.

### 4.7 Estilos computados en los puntos que tocó la limpieza

| Punto | Base `647dd39` | HEAD | ¿Igual? |
|---|---|---|---|
| `input[aria-invalid]` (`#name`, error activo) | 2 px, `rgb(107,107,112)`, `padding-left: 16px` | idéntico | ✅ |
| `.item-menu` (enlace activo de la cabecera) | `border-top: 2px rgb(136,0,0)`, `padding-top: 0`, `padding-left: 12px` | idéntico | ✅ |

Confirma que la regla de error duplicada eliminada nunca ganaba y que `padding: auto` era una declaración inválida. **Observación preexistente:** el color del borde de error computa `--border-strong`, no `--accent-text`, en ambos artefactos (QA-RF-02).

### 4.8 Teclado y menú móvil (360 px, `/`; verificado en `c43b1a8`, cuyo DOM de inicio es idéntico en `073023f` y cuyo `Header` no cambia)

| Comprobación | Resultado |
|---|---|
| Primer foco | `a.skip-link` «Saltar al contenido», `outline: solid 2px`, offset 2 px ✅ |
| Orden | skip link → marca → tema → Menú → «Ver proyectos» → «Hablemos» ✅ |
| Foco visible | `solid 2px / 2px` en los 6 primeros ✅ |
| Enter en «Menú» | abre `<dialog>`, foco en «Inicio», `aria-expanded=true` ✅ |
| Trampa de foco (12 Tabs) | ningún control fuera del diálogo; al envolver pasa por `body` y vuelve al panel (QA-RF-01) |
| Escape | cierra, foco al disparador, `aria-expanded=false`, sin `scroll-locked` ✅ |
| Botón «Cerrar» | cierra y devuelve el foco ✅ |

---

## 5. Patrón Presentational/Container

### 5.1 Inventario en `073023f`

| Contenedor (`src/pages/**`) | Líneas (antes) | Presentacionales | Líneas |
|---|---:|---|---:|
| `home/HomePage.tsx` | 59 (222) | `HeroSection` · `ExperienceSection` · `ProjectsSection` · `ContactSection` | 93 · 41 · 54 · 50 |
| `projects/ProjectsPage.tsx` | 37 (96) | `ProjectsView` | 88 |
| `project-detail/ProjectDetailPage.tsx` | 32 (131) | `ProjectDetailView` | 113 |
| `services/ServicesPage.tsx` | 15 (109) | `ServicesView` | 102 |
| `about/AboutPage.tsx` | 16 (112) | `AboutView` | 112 |
| `privacy/PrivacyPage.tsx` | 15 (63) | `PrivacyView` | 55 |
| `contact/ContactPage.tsx` | **614 (614)** | — | — |

Primitivas nuevas: `ui/Pill.tsx` (22 L) y `ui/SectionHeader.tsx` (41 L). `ui/` no importa `sections`; ninguna sección importa `pages`/`layouts`.

### 5.2 Excepción `ContactPage` (verificada)

- `git diff 647dd39..HEAD -- src/pages/contact` **vacío**; sigue con **614 líneas**.
- Concentra `useState`, **4 `useEffect`**, **11 `useRef`**, `useSearchParams`, `import.meta.env`, validación, envío, idempotencia, anuncios y todo el JSX del formulario.
- La afirmación «6 páginas separadas» es correcta; **la página más grande y frágil no tiene capa presentacional**. `07` §3.4 la marcaba **Must** y `08` §5.2 la consideraba «la única página que justifica un corte real». Desviación D-02.

### 5.3 Enforcement de la frontera (cerrado en `0da5af6` + `7498c13`)

- ESLint: `no-restricted-imports` (contenido, SEO, páginas, layouts, API, `db`, tema, contacto) **y** `no-restricted-syntax` para `CallExpression[callee.name=/^use[A-Z]/]` y `MetaProperty`. Con `allowTypeImports: true`.
- `src/architecture.test.ts` (5 pruebas): audita los `.tsx` de `sections`/`ui`, prohíbe imports de valor de contenido/SEO/páginas/layouts y de `@/lib/{contact-client,contact-validation,theme,seo}`, prohíbe hooks y `import.meta`, documenta la excepción de `ContactPage` en ADR-016 y exige que los 6 contenedores importen contenido.
- Cobertura del test: detecta `useState|useEffect|useMemo|useRef|useCallback|useContext`; **no** `useReducer`/`useSyncExternalStore` (la regla de ESLint sí los cubre por el patrón `^use[A-Z]`).

---

## 6. Optimización de estilos

| Acción de `08` §4.2 | Estado |
|---|---|
| Eliminar `.glass-surface` + 4 bloques de *fallback* + override de impresión | ✅ (−0,06 KB gzip medidos con el resto) |
| Eliminar la regla `input[aria-invalid]` duplicada de `@layer base` | ✅ (queda una, sin capa; sonda idéntica) |
| Eliminar `padding: auto` de `.item-menu` y normalizar formato | ✅ (sonda: `padding-top: 0`) |
| Acotar el escaneo de Tailwind (`@source`) | ✅ `af03711`: `@import 'tailwindcss' source(none); @source '../';` — 287 selectores, 0 clases huérfanas |
| Mover `@media print` a `print.css` | ❌ |
| Crear `.nav-bar` y quitar `bg-[var(--nav-bg)]` | ❌ |
| Renombrar `.item-menu` → `.nav-item-active` | ❌ |
| Consumir `--duration-slow` y retirar `--duration-fast/base` | ❌ |
| Retirar `--glass-bg` | ❌ |
| Eliminar declaraciones sobrescritas de `.mobile-menu` | ❌ |
| Sondas de `@source not` (3) | ➖ sustituidas por la auditoría de clases (0 huérfanas) |

**Print:** el bloque `@media print` solo perdió `.glass-surface` (0 usos en HTML, verificado). `.lift` conserva `transform:none`/`box-shadow:none`, los `!important` siguen y `header`, `header nav`, `footer nav`, `.skip-link` y `button` se ocultan. No se compararon PDF (§8).

---

## 7. Defectos y desviaciones

Detalle en **`07-defectos-refactor.md`**.

| ID | Severidad | Título | Imputable a la rama |
|---|---|---|---|
| QA-RF-01 | low | El ciclo de tabulación del `<dialog>` pasa por `body` al envolver | No |
| QA-RF-02 | low | El borde de campo inválido computa `--border-strong`, no el acento | No |
| QA-RF-03 | low | 0,02 px en «Ver los N proyectos →» por unificación de nodos de texto | Sí |
| QA-RF-04 | low | Interpolación de literales de clase en `ExperienceSection` y en las primitivas | Sí/No (heredado + patrón nuevo) |
| QA-RF-06 | **medium** | `/proyectos/` y `/servicios/` pierden el elemento `<header>` del encabezado | Sí |
| QA-RF-05 | *(resuelto)* | La frontera ESLint no bloqueaba hooks ni `import.meta` | Corregido en `0da5af6` |

| Desviación | Referencia | Comentario |
|---|---|---|
| **D-01** CSS 6,98 KB > 6,6 KB original | AC-ARQ-11 | El refactor **reduce** 0,06 KB; `D-35` rebaseliniza a 7,0 KB. No imputable a la rama, pero el techo original no se cumple. |
| **D-02** `ContactPage` sin separar | `07` §3.4, `08` §5.2 | Excepción declarada; la página más grande sigue mezclando lógica y presentación. |
| **D-03** Nomenclatura `*Page.tsx` / `*View` | ADR-016 §1, §4 | Criterios de `07` cumplidos; ADR no, literalmente. |
| **D-04** Primitivas incompletas | AC-ARQ-04, AC-ARQ-13 | Existen `Pill` y `SectionHeader`; faltan `Card`, `Section`, `Field`. |
| **D-05** Limpieza de CSS parcial | `08` §4.2 | Print, `.nav-bar`, `.nav-item-active`, `--duration-*`, `--glass-bg`, `.mobile-menu`. |
| **D-06** Copy del inicio en el contenedor | M-ARQ-05 | Cambiar el copy del CTA final exige abrir `HomePage.tsx`. |
| **D-07** AC-ARQ-17 pendiente | AC-ARQ-17 | Inventario y trazabilidad. |
| **D-08** `sitemap.xml`/`robots.txt` desaparecieron de `dist/` durante la sesión | AC-ARQ-06 | Rebuild ajeno; regenerados e idénticos. Evitar builds concurrentes. |
| **D-09** `SectionHeader` no posee su tipografía (`titleClassName`, `descriptionClassName`) y envuelve siempre en `<div>` | `08` §3.5, ADR-016 §3 | La cadena canónica se repite en los llamadores y el `<header>` desaparece. |
| **D-10** `Pill` implementa `variant: tech\|accent` en vez del contrato `size/tone/surface/dot/as` de `08` §3.3 | `08` §3.3 | Contrato parcial; la variante `accent` aún no tiene consumidor. |

---

## 8. Riesgos no cubiertos

| No verificado | Motivo | Cómo cerrarlo |
|---|---|---|
| Lighthouse 1,00 e INP | `lighthouse` no instalado; instalar requiere aprobación | Ejecutar desde el `lead`/CI y archivar informe con fecha, URL y comando |
| Capturas 9×2×5 y 4 PDF de impresión | Sin *visual regression* (dependencia prohibida) y sin capturas comiteables | Comparación manual con la superposición `difference` de `08` §2.2, o aprobar Playwright |
| Color y tipografía rasterizados | La huella es geométrica | axe (contraste) + sondas computadas cubren los pares; una captura del héroe y del menú cerraría el resto |
| Firefox, WebKit/Safari, iOS y Android | Sin Playwright ni dispositivos | Matriz de 3 motores + dispositivo real (NFR-06) |
| Formulario 422/429/500/200 con backend real | Backend no levantado; el código no cambió y sus pruebas de contrato pasan | Smoke con API real en staging |
| CWV tras las primitivas (`f926f7e`) | No re-medidos (geometría y DOM sí verificados) | Repetir la medición de laboratorio si se quiere la cifra exacta |
| Print en tema oscuro (O-2) | Corrección opcional no aprobada | Decisión de `lead` |

---

## 9. Recomendación

**Regresión antes de cerrar la rama**
1. `npm run ci` + `npm run smoke` (ya en verde en `073023f`).
2. Repetir la comparación de DOM normalizado contra `647dd39` (método en §4.2) tras corregir QA-RF-06.
3. Re-medir CSS/JS si se añaden `Card`/`Section`/`Field` o cambia `@source`.
4. axe en 10 rutas × 2 temas y teclado del menú y del formulario.

**Despliegue**
- Sin riesgo de infraestructura: no hay cambios en `deploy/`, `.github/`, `package.json`, contratos, modelo de datos ni CSP. `.htaccess` con 3 hashes validados por `verify:build`.
- Rollback trivial (artefacto estático, sin migraciones).
- Antes de publicar: corregir QA-RF-06 (una línea en `SectionHeader`) y decidir D-02 (`ContactPage`), D-04 (primitivas restantes) y D-09/D-10 (contrato de las primitivas).

---

## 10. Decisiones y supuestos

| ID | Decisión / supuesto | Motivo |
|---|---|---|
| S-QA-01 | Se ancla la verificación a commits (`c43b1a8`, `073023f`), no al árbol de trabajo | Durante la sesión entraron commits y rebuilds de otros roles |
| S-QA-02 | La base se reconstruye con `git archive` en un directorio temporal | Los subagentes solo tienen Git de lectura; no se altera el historial |
| S-QA-03 | La equivalencia visual se mide por **geometría**, no por capturas | Sin herramienta de *visual regression* y sin poder añadir dependencias |
| S-QA-04 | Se fusionan nodos de texto contiguos al normalizar el DOM | `Ver los {n} proyectos` y `Ver los n proyectos` producen el mismo texto |
| S-QA-05 | El tema se aplica con `data-theme` + `localStorage` | Mismo mecanismo que `theme-init.js`; reduce cargas y no altera el CSS evaluado |
| S-QA-06 | `NODE_OPTIONS` para ajustar el heap | El *sandbox* limita cada proceso a ~450 MB; los OOM son del entorno |
| S-QA-07 | `sitemap.xml`/`robots.txt` regenerados antes de comparar | Habían desaparecido de `dist/` por un rebuild ajeno |
| S-QA-08 | No se firma AC-ARQ-10 | No se extrapolan puntuaciones sin ejecutar Lighthouse |

---

## 11. Comandos (evidencia)

```powershell
$env:NODE_OPTIONS="--max-old-space-size=1024"; npm run ci     # 240 tests, build, sitemap, verify:build 9/9
npm run smoke                                                  # 13/13 en :4173

git archive 647dd39 -o docs\qa\.qa-base.zip                    # base sin checkout
tar -xf docs\qa\.qa-base.zip -C docs\qa\.qa-base
# (en docs\qa\.qa-base) $env:NODE_OPTIONS="--max-old-space-size=256"; npm run build; npm run sitemap

node docs\qa\tools\dom-classes.mjs docs\qa\.qa-base\dist dist  # DOM normalizado + clases huérfanas
node docs\qa\tools\budget.mjs      docs\qa\.qa-base\dist dist  # CSS/JS gzip nivel 9
node docs\qa\tools\static-server.mjs docs\qa\.qa-base\dist 4176
node docs\qa\tools\browser-audit.mjs http://127.0.0.1:4176 http://127.0.0.1:4173  # geometría + axe
node docs\qa\tools\route-probe.mjs   http://127.0.0.1:4176 http://127.0.0.1:4173 /proyectos/ /servicios/
```

Los scripts de `docs\qa\tools\` se conservan como evidencia reproducible (no son código de producción); el artefacto temporal `.qa-base\` se elimina al cerrar el informe.

---

## 12. Nota de cierre — HEAD `88da2b1` (2026-12-13)

**Motivo.** Cerrar la reserva de este informe: la verificación anterior se ancló a `073023f` y no cubría `f81e945` (`fix(ui): restore header semantics…`), `f381a83` (docs), `dfdb8ce` (informes) ni `88da2b1` (cierre de revisión). Esta nota re-ejecuta el método sobre el HEAD final y **actualiza el veredicto**.

**Artefacto verificado.** `npm run ci` de `88da2b1`: `style-Bbbsv3Mg.css`, `app-Crp1ghdY.js`, `vendor-react-BAaUiNXp.js`, `SectionHeader-DKURAhrz.js`, `theme-init.js`. Base: build de `647dd39` (`style-QIC-l8IF.css`, `app-DjzIPQyh.js`).

### 12.1 Pipeline

| Paso | Resultado |
|---|---|
| `typecheck` · `lint` · `content:check` | ✅ · ✅ · ✅ (`2 proyectos, 4 servicios, 6 rutas`) |
| `test` | ✅ **240/240** en 20 archivos |
| `build` + `postbuild` | ✅ 3 hashes CSP, `404.html`, `version.json` |
| `sitemap` · `verify:build` | ✅ 8 URLs · ✅ **9 páginas** |
| `smoke` | ✅ **13/13** |

### 12.2 DOM de `/proyectos/` y `/servicios/` (tarea 1)

Comprobado sobre `dist/`:

- `/proyectos/` y `/servicios/`: **2 elementos `<header>`** (cabecera del sitio + cabecera de página), como en la base. Antes de `f81e945` solo había 1.
- La cabecera de página contiene el `H1`: `<header class="flex flex-wrap items-end justify-between gap-4"><div class="max-w-2xl"><p>Trabajo</p><h1>Proyectos</h1><p>…</p></div></header>`.
- Comparación normalizada contra `647dd39`: **el `<header>` vuelve a existir** y la secuencia semántica que enumera AC-ARQ-05 (`header`, `main`, `footer`, `section`, `article`, `h1`, `h2`, `h3`, `ul`, `ol`, `li`, `nav`, `form`, `label`, `input`) es idéntica.
- Queda **un `<div class="max-w-2xl">` adicional** dentro del `<header>` respecto de la base (la base no tenía ningún hijo contenedor). No es un elemento semántico ni lleva `role`/`aria-*`, así que no incumple la lista de AC-ARQ-05, pero impide que el DOM sea estructuralmente idéntico (QA-RF-07, low).
- Textos (carácter por carácter), `h1` único, `title`, `description`, `og:*`, `twitter:*`, canonical, `lang`, `noindex` y JSON-LD: **idénticos**.

Resultado de la comparación de los 10 documentos:

| Documento | Resultado |
|---|---|
| `index.html`, los 2 casos de estudio, `sobre-mi`, `contacto`, `contacto/gracias`, `privacidad`, `404` | **IDENTICAL** |
| `proyectos/index.html`, `servicios/index.html` | **DIFF** por el `<div>` interno del `SectionHeader` (QA-RF-07); semántica, texto y metadatos idénticos |

### 12.3 Regresión de muestra, geometría y accesibilidad (tarea 2)

| Comprobación | Resultado |
|---|---|
| DOM de `/` (home), `/contacto/`, `404.html` | **IDÉNTICOS** a la base (no solo la muestra: 8 de 10 documentos completos) |
| Geometría, 46 combinaciones (10 documentos × 2 temas × 320/1440; inicio a 5 anchos) | 28 idénticas; 10 con **0,02 px** en el enlace «Ver los N proyectos →» (QA-RF-03, sin cambios); 8 con **+1 elemento** en las dos rutas del `SectionHeader` |
| Sonda puntual `/proyectos/`, `/servicios/` | A 320 px **idéntica**; a 1440 px el **bloque de texto** (`h1`, párrafos) es idéntico y la **caja del `<header>`** pasa de 672 a 960 px de ancho (contenedor transparente, sin fondo ni borde) |
| `/`, `/contacto/`, `404.html` a 320 y 1440 px | **IDÉNTICOS** |
| Desbordamientos horizontales | **0** |
| axe (10 rutas × 2 temas) | **0 violaciones** en 20 auditorías |
| Consola / red | 0 errores, 0 peticiones fallidas |
| Lighthouse | ⏳ **no ejecutado**: `lighthouse` no está instalado ni en caché y no se añaden dependencias |
| Teclado (skip link, foco, menú móvil, Escape) | No re-ejecutado: `Header.tsx` no cambia desde `647dd39` y el DOM de `/` es idéntico, por lo que el resultado de §4.8 se mantiene |

### 12.4 Presupuestos

| Artefacto | Base `647dd39` | HEAD `88da2b1` | Δ |
|---|---:|---:|---:|
| CSS (un archivo, zlib-9) | 7,04 KB | **6,98 KB** | −0,06 |
| JS inicio **incluyendo** `theme-init.js` | 105,90 KB | **106,15 KB** | +0,25 |
| JS inicio **sin** `theme-init.js` | 105,55 KB | **105,81 KB** | +0,26 |
| `app-*.js` | 10,16 | 10,41 | +0,25 |
| `vendor-react-*.js` | 95,39 | 95,39 | 0 |
| Chunk `SectionHeader` | — | 0,44 | — |

La cifra de 105,81 KB del estado declarado se reproduce exactamente al excluir `theme-init.js`: **ambas mediciones son correctas, miden conjuntos distintos**. Se sugiere fijar en `D-34`/`D-35` el conjunto y el comando (incluye/no incluye `theme-init.js`) para que no circulen dos cifras.

### 12.5 QA-RF-06: **RESUELTO**

| Criterio | Resultado |
|---|---|
| Cada página emite su `<header>` de encabezado | ✅ `/proyectos/` y `/servicios/` pasan de 1 a **2** `<header>` (recuento sobre `dist/`) |
| La cabecera contiene el `H1` | ✅ `<header><div class="max-w-2xl"><p>Trabajo</p><h1>Proyectos</h1>…` |
| Textos y metadatos idénticos | ✅ |
| axe | ✅ 0 violaciones en 20 auditorías |
| Geometría del contenido visible | ✅ `h1` y párrafos con la misma caja; 0 desbordamientos |
| AC-ARQ-05 | ✅ (secuencia semántica enumerada idéntica) — con la reserva de QA-RF-07 |

**Residual (nuevo, low): QA-RF-07.** El `<div>` interno que envuelve título y entradilla no existía en la base y la caja del `<header>` ocupa todo el ancho del contenedor a ≥768 px (960 px frente a 672 px), aunque el texto sigue limitado a 42 rem y el `header` no pinta nada. Sin impacto medido; se registra porque (a) el DOM no es estructuralmente idéntico y (b) una `action` futura se alinearía al borde del contenedor y no al del bloque de texto. Cerrarlo es opcional: `max-w-2xl` en el `header` o un `Fragment` en lugar del `div` cuando no hay `action`.

### 12.6 Otros cambios posteriores a `073023f` (verificados)

| Cambio | Efecto medido |
|---|---|
| `SectionHeader` con tipografía por defecto (`defaults: Record<level, …>`, sin `titleClassName`) | La cadena del H1 baja de **7 a 6** apariciones (1 en la primitiva + 5 en las rutas no migradas); el *eyebrow* sigue ×9 |
| `Pill` con variantes completas (`Record`) | `border`/`color` de la variante ya no compiten con el `base`; `tech` reproduce la cadena original; `accent` sigue sin consumidor |
| `architecture.test.ts` ampliado | 240 pruebas en 20 archivos; el test de frontera pasa |
| Docs de arquitectura alineados | `01-stack`, `04-adrs` y `05-plan-implementacion` actualizados en `f381a83`; D-35 con el techo de CSS |

### 12.7 Veredicto final

> ### APROBADO CON OBSERVACIONES
>
> **Sin defectos blocker, high ni medium.** QA-RF-06 queda **RESUELTO** en `88da2b1` (semántica restaurada, axe 0/20, textos y metadatos idénticos). Queda **un defecto low nuevo** (QA-RF-07: `<div>` interno y ancho de la caja del `<header>`, sin impacto medido) y los **low preexistentes** QA-RF-01…04, más las desviaciones documentales D-02 (ContactPage), D-04 (primitivas restantes), D-05 (limpieza CSS parcial), D-06 (copy en el contenedor) y D-07 (AC-ARQ-17), que siguen abiertas y son decisión de `lead`/`arquitecto`.
>
> Cobertura de AC-ARQ en `88da2b1`: **AC-ARQ-01/02/03/05/06/07/08/09/12/14/15/16 cumplidos**; **AC-ARQ-04/13 parciales** (existen `Pill` y `SectionHeader`; faltan `Card`, `Section`, `Field` y la deduplicación de la cadena del H1 no se completa); **AC-ARQ-10 ⏳** (Lighthouse no ejecutable aquí); **AC-ARQ-17 ➖** (documental).

**No verificado en esta nota:** Lighthouse/CWV de campo, Firefox/WebKit/iOS, capturas PNG comparadas, PDF de impresión y teclado re-ejecutado. Nada de ello bloquea el cierre por lo ya medido, pero ninguna de esas casillas puede firmarse.
