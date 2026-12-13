# 06 · Cierre de la revisión del rediseño visual

**Revisor:** `revisor` · **Fecha:** 2026-12-13 · **Rama:** `feat/bento-glass-redesign`
**Estado revisado:** HEAD `694ba3f` (+ árbol de trabajo), sobre `feat/portfolio-mvp`. Ciclo de corrección `da9e35e … 5ea4c23`.
**Artefacto usado como evidencia:** `dist/assets/style-dCfaQf_S.css` (el que referencia el `ci.log` actual) y `dist/index.html` (SSG).
**Informe previo:** [`05-revision-rediseno.md`](./05-revision-rediseno.md) · **Informes de QA:** `docs/qa/04-informe-rediseno.md`, `docs/qa/05-defectos-rediseno.md`.

## Veredicto: **APROBADO CON OBSERVACIONES**

Los **6 hallazgos mayores están resueltos o aceptados con justificación medida**, y no he encontrado ninguna regresión funcional, visual ni de accesibilidad introducida por las correcciones. La evidencia más importante, porque es la que más fácilmente se puede "arreglar" mal:

- `dist/index.html` renderiza **exactamente 1 tarjeta** de proyecto (el destacado: contiene `Ver caso de estudio` una vez y **no** contiene `proyecto-academico-2`), así que el filtro `featured` está realmente restituido en el artefacto, no solo en el fuente.
- El reset de `prefers-reduced-motion` **sí gana** en el CSS compilado: `.lift:hover{transform:none}` aparece dentro del bloque `@media(prefers-reduced-motion:reduce)` **al final de `@layer components`**, después de `.lift:hover{transform:translateY(-2px)}` que vive en el mismo layer. Misma capa + mismo selector + posterior ⇒ gana.
- `@source not "../../docs"` funcionó: desaparecieron `.rounded-\[2px\]`, `.rounded-\[10px\]`, `.z-\[\]`, `.bg-\[\#\.\.\.\]{background-color:#...}` y `.p-\[\]{padding:..}`, y el CSS bajó de 38,61 kB a 28,75 kB. No se perdió ninguna clase necesaria: verifiqué una a una las utilidades usadas tras el diff (todas las de `Header`, `HomePage`, `ProjectCard`, `ServicesPage`, `ContactPage`, `AboutPage`, `Footer` y `RootLayout`).

Quedan **observaciones documentales y tres restos visuales menores** que no impiden el release, más un criterio de aceptación de QA (`AC-RV-13` en `/sobre-mi/`) que debe decidirse antes de cerrar. Detalle y condiciones abajo.

---

## 1. Estado de los hallazgos del informe 05

| ID | Sev. | Título | Estado | Evidencia verificada |
|---|---|---|---|---|
| REV-RV-01 | Major | Se eliminó el filtro `featured` | **RESUELTO** | `src/pages/home/HomePage.tsx:33-34` restituye `filter((p) => p.featured)` con fallback. Artefacto: `dist/index.html` con 1 `Ver caso de estudio` y 0 `proyecto-academico-2` |
| REV-RV-02 | Major | `prefers-reduced-motion` no eliminaba el desplazamiento | **RESUELTO** | `base.css:363-375` está dentro de `@layer components` (cierra en 376), después de `base.css:216-225`. En `style-dCfaQf_S.css`: `@media(prefers-reduced-motion:reduce){.lift:hover{transform:none}.pulse-dot{animation:none}.service-card:before{transition:none}}` al final del layer |
| REV-RV-03 | Major | `--accent-primary` como borde en oscuro (O13) | **RESUELTO** | `src/pages/about/AboutPage.tsx:83` → `border-l-2 border-accent-text`. `grep "border-accent[^-]" src/**/*.tsx` = 0 |
| REV-RV-04 | Major | `01` y `03` sin versionar | **RESUELTO** | `01` v2.0 (`:3`), aviso de precedencia (`:7-15`), escala 12/16/20 con legado marcado (`:334-344`), sombras y glass (`:367-369`), tabla de sustituciones §16 (`:541-549`). `03` v2.0 (`:4`, `:11-17`, `:673-677`). `05` v1.2 (`:4`), `06` v1.2 (`:434`), `tokens.json` 1.2.0 (`:4`). `07` **intacto** (`git diff 585cfcc..HEAD -- docs/design/07-bento-glass.md` = vacío) |
| REV-RV-05 | Major | Menú abierto + cruce a `lg` = página sin scroll | **RESUELTO** | `Header.tsx:27-34`: `matchMedia('(min-width: 64rem)')` con `addEventListener('change')` y `setOpen(false)`; el efecto de `Header.tsx:20-21` cierra el diálogo y retira `scroll-locked`. Documentado además en `03:676` ("cierre al cruzar `lg`") |
| REV-RV-06 | Major | JS sobre el umbral blando de `AC-RV-29` | **ACEPTADO CON JUSTIFICACIÓN** (con reserva) | Re-baseline en `06:434` (D-34) y `05-preguntas.md:109`: umbral blando 107 KB, duro 110 KB. Ver reserva en REV-RV-21 |
| REV-RV-07 | Minor | Solo 1 de 4 fallbacks del glass | **RESUELTO** | `base.css:166-202` y artefacto: `@supports not (backdrop-filter…)`, `@supports not (background: color-mix…)`, `@media(prefers-reduced-transparency:reduce),(prefers-contrast:more)` y `@media(forced-colors:active)` con `Canvas/CanvasText` y `box-shadow:none` |
| REV-RV-08 | Minor | Impresión no neutralizaba vidrio, sombra ni cabecera | **RESUELTO** | `base.css:379-443`: `header{display:none!important}` (`:403-405`), `article,section{break-inside:avoid}` (`:407-410`), `*{border-radius:0!important}` (`:412-414`), `.glass-surface` opaco sin blur ni sombra con **tokens** (`:416-422`), `.lift` sin transform ni sombra (`:424-427`). Coincide con `tokens.json:663` y `:675` |
| REV-RV-09 | Minor | Copy nuevo en el estado vacío del inicio | **PERSISTE** | `HomePage.tsx:167-173` conserva "Portafolio en construcción…" y el enlace "Ver servicios", fuera de `src/content/**` y distinto de `ProjectsPage.tsx:88-91` |
| REV-RV-10 | Minor | `aria-disabled:opacity-60` en "Reintentar" | **RESUELTO** | `grep "opacity" src/**/*.tsx` = 0; el botón queda en `ContactPage.tsx:304` sin atenuación |
| REV-RV-11 | Minor | Falta `--color-scrim` y valor arbitrario en el velo | **RESUELTO** | `tokens.css:101` (`--color-scrim`) y `Header.tsx:113` (`backdrop:bg-scrim`); artefacto: `.backdrop\:bg-scrim::backdrop{background-color:var(--overlay-scrim)}` |
| REV-RV-12 | Minor | Clases de `docs/` en el CSS de producción | **RESUELTO** | `tokens.css:2` (`@source not "../../docs"`). CSS 38,61 → 28,75 kB (6,83 kB gzip) y 0 clases fantasma |
| REV-RV-13 | Minor | `Footer` sin el rediseño de `07` §4.9 | **PERSISTE** | `Footer.tsx:24,30,43,53` sin `min-h-11` ni segmento de acento; el archivo no aparece en `git diff 585cfcc..HEAD` |
| REV-RV-14 | Minor | Listas `list-none` sin `role="list"` | **PARCIAL** | Resuelto en `HomePage.tsx:119`, `:187` y `ProjectCard.tsx:40`. Persisten `ServicesPage.tsx:54`, `:69`, `:84` (Incluye / No incluye / Proceso) |
| REV-RV-15 | Minor | El icono de reserva inventa iconografía | **PERSISTE** | `ServiceIcon.tsx:34-39` y `:55` (`paths[id] ?? fallback`); `AC-RV-18` pide el índice |
| REV-RV-16 | Nit | Doble manejador del velo | **RESUELTO** | `Header.tsx:108-114` ya no tiene `onClick`; solo el listener nativo de `:36-44` |
| REV-RV-17 | Nit | Ruido de clases y tokens | **PARCIAL** | Sigue el `w-full` duplicado ×5 (`ContactPage.tsx:363,395,419,449,485`) y las duraciones literales (`base.css:204-214` usa `200ms` en vez de `var(--duration-slow)`) |
| REV-RV-18 | Nit | Cápsula: icono 18 px y `gap-1` | **PARCIAL** | Icono 20 px ✓ (`ThemeToggle.tsx:18-19`). `gap-1` persiste (`Header.tsx:66`); QA lo reporta como `QA-RV-07` |
| REV-RV-19 | Nit | Archivos sin seguimiento | **RESUELTO** | `docs/qa/.audit*` y `docs/qa/.tmp/` eliminados; `resumen.md` y `src/content/profile.ts` siguen sin comitear (ver §4) |

---

## 2. Búsqueda de regresiones (verificación explícita)

| Comprobación | Resultado | Evidencia |
|---|---|---|
| **`featured` vuelve a 1 tarjeta** | ✅ Sí | `dist/index.html`: 1 `Ver caso de estudio`, 0 `proyecto-academico-2`. Con `proyecto-academico-1` (`featured:true`) y `-2` (`featured:false`), el filtro deja 1 |
| **`role="list"` no rompe el lint** | ✅ Sí | `ci.log:10-11` (`eslint .`) sin errores; los `role="list"` conviven con `aria-label` y no son redundantes en el DOM renderizado |
| **Menú a `lg`: efecto y dependencias** | ✅ Correcto | `Header.tsx:27-34` con `[]` (solo registra), `media` capturado en el closure, cleanup que retira el listener. `setOpen` es estable. No hay listeners por render ni fugas |
| **Reduced motion: orden real del CSS** | ✅ Verificado en artefacto | Reset dentro de `@layer components`, después de la regla que neutraliza (ver REV-RV-02) |
| **Print** | ✅ Completo | Ver REV-RV-08; añade además `scrollbar-gutter: stable` (`base.css:25`), que evita el salto de ancho al abrir el menú |
| **`--color-scrim`** | ✅ En artefacto | `tokens.css:101` + `.backdrop\:bg-scrim::backdrop` |
| **`@source`: ¿se pierden clases necesarias?** | ✅ No | Comprobadas las utilidades de las 8 vistas afectadas, incluidas `lg:grid-cols-12`, `lg:col-span-3/4/5/7/8`, `md:col-span-2`, `sm:min-h-11`, `min-h-12/14`, `h-14`, `lg:h-16`, `min-w-44`, `aspect-[4/5]`, `max-w-[240px]`, `text-[11px]`, `min-h-[60vh]`, `-left-[9999px]`, `md:grid-cols-[1fr_240px]`, `divide-y divide-line`, `space-y-*`, `aria-disabled:cursor-not-allowed`, `active:translate-y-px`, `backdrop:bg-scrim` y las clases propias (`.glass-surface`, `.hero-grid`, `.project-visual`, `.service-card`, `.mobile-menu`, `.pulse-dot`, `.lift`, `.control`, `.scroll-locked`, `.skip-link`, `.prose`). Única excepción, sin efecto: `.elevated` figura como clase permitida en `07` §7.1 y `06-handoff:172`, pero no existe en `base.css` ni en el artefacto; es un fallback opcional que el build no necesita porque `shadow-elevated` se genera bien |
| **`src/content/profile.ts` no comiteado** | ✅ Sí, sigue fuera | `git status` → ` M src/content/profile.ts`; `git diff feat/portfolio-mvp..HEAD` no lo incluye |
| **`resumen.md` no comiteado** | ✅ Sí | `git status` → `?? resumen.md`; ausente del diff de la rama |
| **`package.json` / lockfile intactos** | ✅ | No aparecen en `git diff --name-status feat/portfolio-mvp..HEAD` |
| **235 tests, 0 skip** | ✅ | `ci.log:50-51`: `19 passed (19)` / `235 passed (235)` |
| **`npm run ci` completo** | ✅ | `ci.log:3` cadena completa; `:133` sitemap 8 URLs; `:138` `verify:build OK — 9 páginas` |
| **`npm run smoke`** | ✅ (evidencia de QA, no ejecutada por mí) | `docs/qa/04-informe-rediseno.md:36` → `smoke OK — 13 comprobaciones`; `:89` lo marca como `AC-RV-30` ✅ |
| **Commits atómicos y Conventional** | ✅ | `da9e35e`, `5d561a2`, `a83b98c`, `eec514d`, `f2bb396`, `034de42`, `5296153`, `5ea4c23`, `ff0f0f3`, `694ba3f`; ningún commit mezcla áreas no relacionadas |
| **`07` no modificado** | ✅ | Sin diff desde `585cfcc` |

**Nota de método:** el repositorio se movió mientras revisaba (aparecieron `5ea4c23`, `ff0f0f3`, `694ba3f` y se regeneraron `dist/` y `ci.log`). Todo lo anterior está verificado contra el artefacto final (`style-dCfaQf_S.css`) y el HEAD actual. No he ejecutado build, tests, Lighthouse ni axe: los datos de pipeline y de axe provienen de `ci.log` y de `docs/qa/`.

---

## 3. Hallazgos nuevos de este ciclo

### REV-RV-20 · El stack de la ventana de código cambió y contradice `07`

- **Severidad:** Minor · **Archivo:línea:** `src/pages/home/HomePage.tsx:27` frente a `docs/design/07-bento-glass.md:548`
- **Qué está mal:** el commit `da9e35e` (titulado `fix(ui): restore featured selection and list semantics on home`) incluye, sin relación con su título, el cambio `stack: ['React', 'TS', 'Vite']` → `['React', 'JS', 'Vite']`. `07` §4.2 fija literalmente `stack: ['React', 'TS', 'Vite'],` y lo presenta como "el stack real" (el proyecto es TypeScript).
- **Por qué importa:** es una edición de contenido dentro de un commit de corrección visual, justo la clase de deriva que `N2`/`M-RV-11` prohíben. El texto es decorativo (`aria-hidden`), por eso Minor y no Major.
- **Agravante en el árbol de trabajo (sin comitear):** `git diff -- src/pages/home/HomePage.tsx` muestra hoy `['React', 'Node.js', 'JS', 'Vite']`, es decir **39 caracteres**. A 320 px el `<pre>` dispone de ~248 px (280 − 2×16 de `p-4`) y la mono de 12 px avanza ~7,2 px/carácter ⇒ ~281 px: la línea se **recortaría** (`overflow-hidden`), contra `07` §4.2 ("líneas cortas para 320 px") y `AC-RV-11` ("sin scroll horizontal" — aquí no habría scroll, sino texto cortado). Es una estimación aritmética, no una medición en navegador.
- **Dirección de solución:** volver al literal de `07` (`'React', 'TS', 'Vite'`) o presupuestar la línea como máximo de 34 caracteres, y **no** incluir la edición pendiente en el commit de cierre.
- **Cómo verificarlo:** `grep -n "stack:" src/pages/home/HomePage.tsx docs/design/07-bento-glass.md` debe devolver el mismo literal; a 320 px, comprobar que ninguna línea del `<pre>` queda cortada.

### REV-RV-21 · Tres cifras distintas para el mismo presupuesto de JS

- **Severidad:** Minor · **Archivo:línea:** `docs/requirements/06-rediseno-visual.md:434` y `docs/requirements/05-preguntas.md:109` (**106,92** KB) frente a `docs/qa/04-informe-rediseno.md:37` y `:156` (**106,76** KB) frente a `ci.log:84-85` (**109,49** KB).
- **Qué está mal:** el mismo artefacto se reporta con tres números: D-34 dice `vendor-react 95,53 + app 11,39 = 106,92`; QA (gzip nivel 9) mide `95,39 + 11,37 = 106,76`; el build de Vite imprime `97,83 + 11,66 = 109,49`. Los dos primeros son comparables entre sí (106,92 − 105,58 = 1,34 y 106,76 − 105,58 = 1,18, cada uno coherente consigo mismo) pero difieren en 0,16 KB; el tercero usa otro método de gzip y **supera el umbral blando de 107 KB**.
- **Por qué importa:** la aceptación de `AC-RV-29` descansa en un umbral de 107 KB que **solo se cumple con el método de nivel 9**, y ese método está documentado únicamente en el informe de QA (`docs/qa/04…:152`), no en el documento de requisitos que fija el umbral. Quien lea `ci.log` concluirá que se incumple. Conclusión tranquilizadora: el **gate duro de 110 KB se cumple con los tres métodos**, así que no hay riesgo de presupuesto, solo de trazabilidad.
- **Dirección de solución:** fijar en `06:434` el comando exacto y el nivel (`gzip -9` sobre los `.js` referenciados por `dist/index.html`) y usar **un solo** número en `06`, `05-preguntas` y `docs/qa/04`; añadir una línea en el `ci.log`/script de release que imprima esa cifra para que el log y el documento no se contradigan.
- **Cómo verificarlo:** ejecutar el comando tal como quede escrito y comparar con el número del PR; debe coincidir dígito a dígito.

### REV-RV-22 · Colisión de numeración `D-34` y párrafo obsoleto en el registro de decisiones

- **Severidad:** Minor · **Archivo:línea:** `docs/requirements/05-preguntas.md:109` frente a `:113`
- **Qué está mal:** `:109` registra el re-baseline de JS como **D-34**, y `:113` sigue diciendo que el `lead` debe consolidar `D-RV-01…D-RV-12` como **D-34…D-45**. El mismo identificador queda asignado dos veces. Además, `:113` describe en presente que `01` prohíbe el glass y limita los radios a 8 px, lo que ya es falso desde `01` v2.0 (`:7-15`, `:541-549`).
- **Por qué importa:** el registro vivo de decisiones es la traza que `producto` y `lead` usan para defender el alcance; una numeración duplicada o un párrafo caducado invalidan la trazabilidad (`AC-RV-01` del propio `06` §9).
- **Dirección de solución:** renumerar el re-baseline (p. ej. `D-52`) o reservar explícitamente `D-35…` para las `D-RV`; reescribir `:113` en pasado ("sustituían reglas ya integradas en `01` v2.0").
- **Cómo verificarlo:** `grep -o "D-[0-9]\+" docs/requirements/05-preguntas.md | sort | uniq -d` → sin duplicados.

### REV-RV-23 · El skip link: dos documentos le ponen sombra y el código no la tiene

- **Severidad:** Minor · **Archivo:línea:** `docs/design/01-sistema-visual.md:367` ("el skip link y el diálogo usan `--shadow-elevated`") y `docs/design/03-paginas-y-componentes.md:673` (skip link con "borde 2 px `--focus-ring` y `--shadow-elevated`") frente a `docs/design/05-accesibilidad.md:50` (A11Y-KBD-02: "sin sombra") y `src/styles/base.css:100-110` (sin `box-shadow`).
- **Qué está mal:** el ciclo corrigió la contradicción de los radios pero dejó esta: `05` v1.2 (documento que **manda** en accesibilidad según `01:15`) dice "sin sombra", `01` y `03` dicen `--shadow-elevated`, y el código no aplica ninguna.
- **Por qué importa:** es exactamente el tipo de deriva que motivó REV-RV-04, en pequeño. Un `qa` que audite contra `03` marcará un defecto inexistente; uno que lo audite contra `05` dará por bueno un elemento que no coincide con `03`.
- **Dirección de solución:** alinear `01:367` y `03:673` con `05` ("borde de foco de 2 px, sin sombra") y dejar `--shadow-elevated` solo para el diálogo.
- **Cómo verificarlo:** `grep -n "skip link" docs/design/01-sistema-visual.md docs/design/03-paginas-y-componentes.md docs/design/05-accesibilidad.md` → ninguna mención a sombra en el skip link.

### Nits (una línea cada uno)

| ID | Archivo:línea | Detalle |
|---|---|---|
| REV-RV-24 | `src/styles/base.css:92-96` y `:447-452` | La regla de `aria-invalid` quedó **duplicada**: la copia de `@layer base` es inerte (la sobrescriben `border`/`border-line-strong` de `utilities`) y la que funciona es la unlayered. Borrar la primera evita que alguien "arregle" la equivocada |
| REV-RV-25 | `src/pages/contact/ContactPage.tsx:363,395,419,449,485` | `w-full` repetido en la misma cadena de clases (5 veces) |
| REV-RV-26 | `src/pages/home/HomePage.tsx:1`, `src/components/ui/ProjectCard.tsx:1` | `/* eslint-disable jsx-a11y/no-redundant-roles */` con alcance de archivo: desactiva la regla para listas futuras. Preferible `// eslint-disable-next-line` en cada `<ul role="list">` |
| REV-RV-27 | `src/styles/base.css:204-214` | `--duration-fast/base/slow` siguen declarados y `.lift`/`.control` usan `200ms` literal |
| REV-RV-28 | `src/styles/base.css:380-393` | El bloque `@media print` conserva hex (`#FFFFFF`, `#333333`, `#CCCCCC`) fuera de `tokens.css`, contra la letra de `AC-RV-02`. Es preexistente y ya está reportado por QA (`QA-RV-09`); el paso correcto es declarar tokens de impresión en `tokens.css` o documentar la excepción en `06` |

---

## 4. Estado del árbol de trabajo (importante antes del merge)

```
 M src/content/profile.ts        ← cambios del autor, ajenos al encargo (correcto: fuera)
 M src/pages/home/HomePage.tsx   ← NUEVO, sin comitear: stack 'React','Node.js','JS','Vite'
?? resumen.md                    ← documento de trabajo del autor
```

- El cambio pendiente de `HomePage.tsx` **no forma parte de lo revisado** (no está en ningún commit) y, si entra, agrava REV-RV-20 y arriesga recorte a 320 px. Debe descartarse o convertirse en un commit propio con su justificación.
- `src/content/profile.ts` sigue sin comitear y **fuera** del diff de la rama: correcto según el encargo.
- `resumen.md` sigue sin seguimiento: correcto, no debe entrar.

---

## 5. Criterios de aceptación abiertos que afectan al cierre (heredados de QA, confirmados por mí)

| ID | Sev. | Criterio | Estado en código | Qué falta |
|---|---|---|---|---|
| QA-RV-01 | Medio | `AC-RV-13` + `06` §3.5 (Bento de "Cómo trabajo" en `/sobre-mi/`) | **Abierto** · `AboutPage.tsx:77-88`: `<ul class="mt-4 space-y-3">` con `<li class="border-l-2 border-accent-text pl-4">` | El commit `5ea4c23` añadió tarjeta a las tres secciones (`AboutPage.tsx:39,59,77`) pero **no** la rejilla 5/4/3 con numeración que exige `AC-RV-13` (`06:266`) en `/sobre-mi/`. Debe decidirse: implementarlo, o reducir el alcance de `06:266` y `06:105` con firma de `producto`. `07` §4.10 lo trata como opcional, pero `06` tiene precedencia en alcance (`06:13`) |
| QA-RV-04 | Bajo | `AC-RV-04` · `07` §2.1 (checkbox de 4 px) | **Abierto** | `ContactPage.tsx:529` aplica `rounded-sm`, pero el control nativo ignora `border-radius` sin `appearance: none`. O se personaliza la casilla o se corrige `07` §2.1, que hoy promete algo que el navegador no pinta |

Nota de honestidad de mi propio informe: en `05` validé `AC-RV-13` **solo en `/`** y no comprobé `/sobre-mi/`, pese a que el criterio nombra ambas rutas. Confirmo el hallazgo de QA.

---

## 6. Riesgos no verificados

1. **Lighthouse, axe y Core Web Vitals**: no ejecutados por mí. La evidencia proviene de `docs/qa/04-informe-rediseno.md` (18 auditorías axe sin violaciones, 54 combinaciones de ancho sin desbordes) y del `ci.log`. Siguen siendo datos de terceros, no reproducidos en esta revisión.
2. **`npm run smoke`**: 13/13 según QA (`docs/qa/04…:36`) contra un snapshot en `:4321`; no lo he ejecutado.
3. **Contraste del vidrio en píxel real**: las cifras (G1–G16, `07` §3.3) siguen siendo composites calculados. Observación menor: QA mide el peor caso oscuro como `#282828` y `07` §3.3 como `#272727` (1 LSB de diferencia); recalculo G13 (`--accent-text` sobre vidrio oscuro) = **4,51:1** en lugar de 4,57:1. No cambia nada porque el acento sobre vidrio está **prohibido** y no se usa, y los pares realmente usados (G10, G11, G14, G16) quedan ≥ 4,33:1 con margen. Conviene unificar el composite en un solo documento.
4. **Matriz de navegadores** (`backdrop-filter`, `prefers-reduced-transparency`, `forced-colors`): implementada, no probada en dispositivo.
5. **El `ci.log` no cubre `npm run smoke`** (su cadena termina en `verify:build`), así que la única evidencia de smoke es el informe de QA.
6. **No puedo demostrar** que el `ci.log` se generara exactamente sobre `694ba3f` (sí que es posterior a `5ea4c23`: el hash de CSS que cita coincide con el artefacto que contiene el bloque de impresión nuevo). El árbol de trabajo, además, ya tiene un cambio sin comitear.

---

## 7. Recomendación al `lead`

**Puede cerrar el ciclo de revisión.** Antes de preparar el PR:

1. **Descartar o justificar** el cambio pendiente de `HomePage.tsx` (`'Node.js'`) y **restituir** el literal de `07:548` (`REV-RV-20`).
2. **Unificar la cifra y el método** de JS (`REV-RV-21`) en `06:434`, `05-preguntas:109` y `docs/qa/04`, con el comando exacto; el gate duro de 110 KB ya se cumple con los tres métodos.
3. **Renumerar D-34** y actualizar el párrafo caducado de `05-preguntas:113` (`REV-RV-22`).
4. **Alinear la sombra del skip link** en `01:367` y `03:673` con `05:50` (`REV-RV-23`).
5. **Decidir QA-RV-01** (bento en `/sobre-mi/`): implementarlo o reducir el alcance de `AC-RV-13`/`06` §3.5 con firma de `producto`. Es el único criterio de aceptación abierto de severidad media.
6. Restos menores que pueden vivir como deuda documentada: `REV-RV-09` (copy del estado vacío), `REV-RV-13` (`Footer` §4.9), `REV-RV-14` (listas de `ServicesPage`), `REV-RV-15` (reserva de `ServiceIcon`), `REV-RV-17/18` (`w-full`, `gap-1`, duraciones) y `REV-RV-24…28`.

Con los puntos 1-4 aplicados (todos son texto, no lógica) y una decisión escrita sobre el 5, el veredicto sube a **APROBADO** sin más ciclos de código. No veo ningún motivo para bloquear el rediseño: la restricción de color, la CSP, el contraste, el foco, el diálogo y el presupuesto se sostienen, y las dos correcciones más delicadas de este ciclo (orden de capas en `prefers-reduced-motion` y neutralización de la impresión) están bien resueltas y verificadas en el artefacto, no solo en el fuente.
