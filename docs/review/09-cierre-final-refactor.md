# 09 · Cierre final de la revisión del refactor Presentational/Container

**Revisor:** `revisor` · **Fecha:** 2026-12-13 · **Rama:** `feat/presentational-container`
**HEAD revisado:** `88da2b1` (`docs(review): add refactor review and closure`). Ciclo: `073023f` → `f381a83` → `f81e945` → `dfdb8ce` → `88da2b1`.
**Informes previos:** [`07-revision-refactor.md`](./07-revision-refactor.md) (14 hallazgos) · [`08-cierre-refactor.md`](./08-cierre-refactor.md) (7 hallazgos nuevos).
**Evidencia leída:** `src/components/ui/SectionHeader.tsx`, `src/components/ui/Pill.tsx`, `src/components/sections/{projects/ProjectsView,services/ServicesView,home/HeroSection}.tsx`, `src/architecture.test.ts`, `eslint.config.js`, `docs/architecture/{04-adrs,01-stack,05-plan-implementacion}.md`, `docs/requirements/{05-preguntas,07-arquitectura-componentes}.md`, `docs/qa/tools/dom-classes.mjs`, `ci.log`, y el artefacto `dist/` (`index.html`, `proyectos/index.html`, `servicios/index.html`, `assets/style-Bbbsv3Mg.css`).
**Límites:** no ejecuto tests, builds, linter ni navegador (rol de solo lectura). Verifico por lectura, por artefacto y por los logs; lo que no está archivado lo digo.

---

## Veredicto: **APROBADO CON OBSERVACIONES**

Los tres defectos que bloqueaban el cierre están cerrados **y verificados en el artefacto**, no solo en el fuente: la cabecera vuelve a ser `<header>` en `/proyectos/` y `/servicios/`, `SectionHeader` aporta la tipografía canónica y las páginas ya no la repiten, y `Pill` ya no tiene una base que pise las clases de la variante. `ci.log` está en verde con **240 pruebas**, `lint` y `verify:build` incluidos, y el presupuesto de CSS **no cambió** respecto al build donde se midió 6,98 KB (mismo `style-Bbbsv3Mg.css`, 31,34 kB).

Lo que queda son **seis observaciones menores**, ninguna de producto: (i) un `<div>` de más que hace que el normalizador de QA comprometido vaya a reportar `DIFF` en 2 rutas si se ejecuta tal cual; (ii) el gate de CSS sigue escrito como 6,6 en el propio ADR y en el plan mientras el mismo documento declara 7,0; (iii) dos props de tipografía vivas pero sin uso en `SectionHeader`; (iv) tres bordes del test de arquitectura; (v) una variante de `Pill` sin consumidor; y (vi) un byte no UTF-8 en el gate del plan. Y falta archivar la re-ejecución de paridad sobre HEAD: hoy la evidencia de QA sigue anclada a `c43b1a8`.

---

## 1. Verificación de los cinco puntos anunciados

| # | Afirmación | Estado | Evidencia verificada |
|---|---|---|---|
| 1 | REV-RF-15: `SectionHeader` acepta `as="header"` y las dos vistas lo usan; la cabecera vuelve a ser `<header>` | ✅ **CIERTO en código y artefacto** | `SectionHeader.tsx:23,34,40,43` (`as?: 'div' \| 'header'`, `const Tag = as`); `ProjectsView.tsx:26` y `ServicesView.tsx:11` pasan `as="header"`. Artefacto: `dist/proyectos/index.html:17` y `dist/servicios/index.html:17` emiten `<header class="flex flex-wrap items-end justify-between gap-4"><div class="max-w-2xl"><p>…</p><h1>…</h1><p>…</p></div></header>` |
| 2 | REV-RF-16: tipografía por defecto para `h1`/`h2` y descripción; las vistas ya no pasan `titleClassName`/`descriptionClassName`; la cadena del H1 aparece **una sola vez** | ⚠️ **CIERTO en la primitiva y en las dos vistas; NO en el total** | Defaults en `SectionHeader.tsx:5-14` y uso en `:48,52`. Las dos vistas ya no pasan overrides (verificado: `grep titleClassName` solo devuelve `SectionHeader.tsx`). Pero la cadena `mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl` aparece **6 veces**, no 1: `SectionHeader.tsx:7` + `PrivacyView.tsx:11` + `AboutView.tsx:18` + `ContactPage.tsx:231` + `ThanksPage.tsx:17` + `NotFoundPage.tsx:17`. Bajó de 7 a 6 (REV-RF-24 detalla el motivo de cada una de las 5 restantes) |
| 3 | REV-RF-18: `Pill` define clases completas por variante | ✅ **CIERTO** | `Pill.tsx:5-8`: cada variante lleva su cadena completa (borde, fondo, padding, tipografía, color) y solo comparten estructura (`inline-flex max-w-full items-center rounded-full`, `:21`). Ya no hay `base` que escriba `border-line`/`text-ink-muted` compitiendo con `border-accent-text`/`text-accent-text`. Artefacto: `dist/index.html:17` renderiza las píldoras del héroe con la cadena tech completa |
| 4 | REV-RF-19 (parcial): el test cubre `useReducer`/`useParams`, comillas dobles, side-effect, `import()` y `require`; los 6 contenedores no tienen `className=` | ✅ **CIERTO** (con bordes en REV-RF-25) | `architecture.test.ts:21-36` (4 patrones de especificador + eliminación de `import type`), `:44-52` (lista de prohibidos anclada con `^`), `:65` (`/\buse[A-Z]\w*\s*\(/` cubre `useReducer`, `useParams`, `useSyncExternalStore`), `:87` (`not.toContain('className=')` sobre 6 páginas). `grep className` en `src/pages` devuelve **solo** `ContactPage`, `ThanksPage` y `NotFoundPage`, las tres excepciones declaradas (`04-adrs.md:418,481`) |
| 5 | REV-RF-17: ADR, `01-stack` y `05-plan` actualizados a `<Page>.tsx`, CSS 7,0 y 240 pruebas | ⚠️ **PARCIAL** | Actualizado: `04-adrs.md:9`, `:395`, `:411` (`<Page>.tsx` con los 7 nombres reales), `:488` (≥240), `:489` (7 contenedores `<Page>.tsx`); `05-plan-implementacion.md:9`; `01-stack` ya sin `PageContainer`. **Sin actualizar:** `04-adrs.md:487` y `05-plan-implementacion.md:148` siguen diciendo **CSS ≤ 6,6 KB** (REV-RF-23) |

**REV-RF-21** → **RESUELTO**: `dfdb8ce` versiona `docs/qa/06`, `docs/qa/07`, `docs/qa/tools/{browser-audit,budget,cdp,dom-classes,route-probe,static-server}.mjs` y `docs/review/{07,08}`. La evidencia de QA es ahora reproducible desde el repositorio.

---

## 2. Observaciones residuales

### REV-RF-22 · Minor · El `<header>` vuelve, pero queda un `<div>` de más: el gate de DOM normalizado fallará en 2 rutas

**Archivo:línea:** `src/components/ui/SectionHeader.tsx:43-44` (`<Tag …><div className="max-w-2xl">…</div></Tag>`) frente a la base, donde era `<header className="max-w-2xl">` con los tres hijos directos. Artefacto: `dist/proyectos/index.html:17`, `dist/servicios/index.html:17`. Instrumento: `docs/qa/tools/dom-classes.mjs:33-57` (emite una línea por elemento, incluido `div`) y `:119-131` (comparación línea a línea).

**Qué está mal y por qué importa:** la semántica se restauró (REV-RF-15 resuelto), pero el árbol normalizado **no** es idéntico al de la base: hay un `<div>` intermedio que la base no tenía. El propio instrumento de QA compara nodo a nodo, así que si el `lead` ejecuta `node docs/qa/tools/dom-classes.mjs <base> dist` sobre HEAD obtendrá `DIFF proyectos/index.html` y `DIFF servicios/index.html` y `RESULT: revisar` (`:152`), aunque el producto esté bien.

Dos matices que evitan exagerar el hallazgo:
- **AC-ARQ-05 tal como está escrito se cumple** (`07:268-269`): la exigencia es sobre la secuencia de elementos **semánticos** (`header`, `main`, `footer`, `section`, `article`, `h1-h3`, `ul/ol/li`, `nav`, `form`, `label`, `input`); un `div` no está en esa lista y el `<header>` y el `<h1>` sí están en su sitio.
- Pero `04-adrs.md:491` y `05-plan-implementacion.md:148` hablan de "**DOM normalizado** sin `class` idéntico", y ahí el `div` sobra.

**Dirección de solución (la más limpia):** cuando no hay `action`, aplicar `max-w-2xl` al propio `Tag` y no emitir el `div` interno; el árbol normalizado queda idéntico a la base y el gate pasa sin discusión. Alternativa: aceptarlo y dejarlo escrito en el informe de QA ("2 rutas con un `div` inerte, 0 px"), que es legítimo pero traslada el trabajo al siguiente que ejecute la herramienta.

**Cómo verificarlo:** `node docs/qa/tools/dom-classes.mjs <base> dist` → 10 `IDENTICAL` (con la corrección) o 8 `IDENTICAL` + 2 `DIFF` documentados (sin ella).

---

### REV-RF-23 · Minor · El gate de CSS sigue en 6,6 KB en el ADR y en el plan, mientras el mismo ADR declara 7,0

**Archivo:línea:** `04-adrs.md:487` ("**CSS ≤ 6,6 KB gzip** (objetivo `08` §4.5: ≤ 6,4 KB)") frente a `04-adrs.md:9` y `:395` ("CSS 7,0 KB gzip"); `05-plan-implementacion.md:148` ("**CSS ≤ 6,6 KB gzip** (objetivo ≤ 6,4)") frente a `05-plan-implementacion.md:9` ("CSS 7,0 KB gzip"); `07-arquitectura-componentes.md:327` (AC-ARQ-11: "es ≤ 6,6 KB") y `:402` (M-ARQ-06).

**Qué está mal y por qué importa:** la decisión (D-35, `05-preguntas.md:110`) es correcta y está medida; el problema es que el documento que **fija el criterio de "listo"** sigue diciendo otra cosa. Con la medición de HEAD (**6,98 KB** zlib-9): pasa con 7,0 y **falla** con 6,6. Es decir, la misma ADR se contradice entre su cabecera (`:9`), su contexto (`:395`) y su criterio nº2 (`:487`), y el criterio se lee en rojo.
No es un resto histórico inocuo: `04-adrs.md:487` y `05-plan:148` son las líneas que un release o un futuro hito citan como gate. Sí son históricos, en cambio, `07:115-121` (árbol propuesto de §3.3, declarado indicativo en `07:437` S-ARQ-04) y `07:23,46,62` (línea base del documento redactada antes del rediseño).

**Dirección:** tres ediciones de una línea: `04-adrs.md:487` → 7,0 con remisión a D-35; `05-plan-implementacion.md:148` → 7,0 y `≥ 240 pruebas`; y que `producto` actualice AC-ARQ-11/M-ARQ-06 en `07` (o el `lead` registre la deriva como aceptada). Nada de código.

**Cómo verificarlo:** `grep -n "6,6 KB" docs/architecture/04-adrs.md docs/architecture/05-plan-implementacion.md` → 0.

---

### REV-RF-24 · Minor · `SectionHeader` conserva dos props de tipografía sin uso, y la duplicación restante del H1 está justificada en 4 de 5 casos

**Archivo:línea:** `SectionHeader.tsx:25-26,36-37,48` (`titleClassName ?? style.title`), `:52`. Contrato incumplido: `04-adrs.md:421` ("no una prop nueva ni un `className` de color o tipografía") y `08:246`.

**Qué está mal y por qué importa:** el defecto central de `08` está corregido —hay default y los llamadores ya no pasan cadenas—, pero las dos props siguen en el API y **nadie las usa** (`grep titleClassName src` solo devuelve el propio archivo). Es una puerta de escape viva para exactamente lo que el ADR prohíbe: un `className` de tipografía. Sin coste de eliminarlas.

**Por qué la cadena sigue en 6 sitios y no en 1** (esto es lo importante para no convertirlo en un falso defecto):
- `ContactPage.tsx:231`, `ThanksPage.tsx:17`, `NotFoundPage.tsx:17` → excepciones declaradas (`04-adrs.md:418,481`): no tienen contenedor ni corte presentacional exigido.
- `AboutView.tsx:18` → su bloque de cabecera termina en **tres párrafos de biografía** (`:22-38`), que no caben en `description?: string`; migrarlo exigiría `description?: ReactNode` (enmienda).
- `PrivacyView.tsx:11` → su subtítulo es `mt-3 text-sm text-ink-muted` (`:14`), **distinto** del default `mt-4 text-base leading-relaxed`; migrarlo cambiaría clases, es decir, rompería el gate de 0 píxeles. Es correcto **no** migrarlo.

Conclusión: el objetivo de "1 sola aparición" que pedí en `08` era alcanzable solo forzando un cambio visual o ampliando la primitiva. Lo que procede es (a) borrar las dos props muertas y (b) registrar en `07` §3.5 / AC-ARQ-13 que las cabeceras de página son heterogéneas y el inventario se cierra con 1 primitiva + 4 variantes legítimas, en lugar de dejar un número que parece un fracaso.

**Cómo verificarlo:** `grep -rn "titleClassName\|descriptionClassName" src` → 0 tras el borrado; y que `PrivacyView`/`AboutView` no cambien de clases (`git diff` de esos dos archivos vacío).

---

### REV-RF-25 · Minor · Tres bordes del test de arquitectura (el hallazgo de `08` está sustancialmente resuelto)

**Archivo:línea:** `src/architecture.test.ts:76-83` (lista fija de 6 rutas), `:65` (regex de hooks), `:22` (eliminación de `import type`).

**Qué queda:**
1. **`:76-83`** hardcodea las 6 rutas: si se añade un séptimo contenedor, el test no lo audita y el "7 contenedores" de `04-adrs.md:489` no se verifica. Basta `expect(pages).toHaveLength(6)` como salvaguarda, o derivar la lista de `src/routes.tsx`.
2. **`:65`** `/\buse[A-Z]\w*\s*\(/` no cubre el `use()` de React 19 ni `React.useState()` (miembro) — el mismo hueco que la regla ESLint (`eslint.config.js:94`). Es coherencia con el contrato (`01-stack.md:275` fija ese selector), no una regresión.
3. **`:22`** elimina solo `import type` **de una línea**: un `import type { A } from '@/content/route-meta'` multilínea se trataría como import de valor y **fallaría en falso**. Hoy no ocurre (todos los `import type` de `sections` apuntan a `@/content/types`, exento por `:45`).

**Lo verificado como resuelto** (lo que pedí en `08`): comillas simples y dobles (`:25`), `import(...)` (`:26`), side-effect (`:27`), `require(...)` (`:28`), y la aserción de `className=` sobre los 6 contenedores (`:87`), que ya no es tautológica. `ci.log:37` confirma que los 5 tests corren.

**Cómo verificarlo:** añadir un `SectionHeader` a una séptima ruta ficticia → el test no falla (hueco 1). `import type {\n  RouteMeta\n} from '@/content/route-meta'` en una sección → falla en falso (hueco 3).

---

### REV-RF-26 · Nit · `Pill variant="accent"` está correcta pero sin consumidor; y la variante `tech` no cubre `ProjectCard`

**Archivo:línea:** `Pill.tsx:7` (variante `accent`), usos: solo `HeroSection.tsx:86` (variante por defecto `tech`). `ProjectCard.tsx:23` sigue con su badge en línea (`px-2 py-0.5`) y `:44` con píldoras `px-3 py-1`.

**Qué está mal y por qué importa:** `08` RT-15 (`:473`) pide no mantener variantes que nadie usa. Además, cuando se migre `ProjectCard`, la variante `tech` **no** sirve para sus píldoras: `ProjectCard.tsx:44` usa `px-3` y `Pill` usa `px-2.5` (y `08` F-02 documenta que esa densidad se preserva). Es decir, quedan dos densidades legítimas y una sola registrada como variante.
**Dirección:** borrar `accent` hasta que `ProjectCard` consuma el badge (que sí es idéntico: `px-2 py-0.5`, `border-accent-text`, `text-accent-text`) o añadir `tech-compact`/`tech-wide` con el par `px-3` documentado. Es una decisión de `diseno` + enmienda de `04-adrs.md:436`.

---

### REV-RF-27 · Nit · Byte no UTF-8 en el gate del plan (`excepci�n`)

**Archivo:línea:** `docs/architecture/05-plan-implementacion.md:148` → "(excepci**�**n documentada: ContactPage)". El resto del archivo está en UTF-8 correcto (p. ej. `:9`, "Revisión"), así que es un único byte Latin-1 (`0xF3`) introducido por la última edición.

**Qué está mal y por qué importa:** es un documento vinculante y el texto se lee mal en cualquier visor estricto o en un diff. Más relevante que la errata: indica que la edición que añadió la alineación de nombres (`f381a83`) mezcló codificaciones, así que conviene revisar el diff completo de ese commit por si hay más caracteres sustituidos en `01-stack` o `04-adrs`.
**Dirección:** re-guardar el archivo en UTF-8 sin BOM y comprobar `git diff` del commit `f381a83`.
**Cómo verificarlo:** `git show f381a83 -- docs/architecture/05-plan-implementacion.md | grep -n "excepci"` → el byte debe ser `ó` (dos bytes `0xC3 0xB3`), no `0xF3`.

---

## 3. No regresión por `as="header"` y por `Pill` (análisis y qué falta medir)

| Cambio | Análisis | Riesgo esperado | Evidencia disponible |
|---|---|---|---|
| `<div>` → `<header>` en `/proyectos/` y `/servicios/` | El `<header>` recupera su papel; `max-w-2xl` pasa del `header` al `div` interno, así que el bloque de texto conserva su límite; el `header` queda como `flex` con **un solo hijo** (`items-end`, `justify-between` y `gap-4` son inertes) | **0 px** | `dist/{proyectos,servicios}/index.html:17`; DOM: 1 `div` de más (REV-RF-22) |
| Tipografía a la primitiva (`defaults`) | Las cadenas son **literales idénticos** a los que pasaban las vistas (`SectionHeader.tsx:7-8` vs el `titleClassName` anterior); el `h1`/`p` del artefacto conservan exactamente las mismas clases | **0 px** | `dist/servicios/index.html:17`: `<h1 class="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">` y `<p class="mt-4 text-base leading-relaxed text-ink-muted">` |
| `Pill` tech en el héroe | Se añaden `inline-flex max-w-full items-center` a un chip de una línea; `max-w-full` ya se usaba en la píldora de disponibilidad y no hay texto largo que envuelva | **0 px** | `dist/index.html:17`; **sin medición** posterior a la primitiva |
| `Pill` accent | Cadena completa, sin `base` que compita; el orden del CSS ya no decide el color | **0 px** (sin uso actual) | `Pill.tsx:7`; `grep variant="accent"` = 0 |
| Chunks | `SectionHeader` pasa de 0,55 a 0,87 kB y las páginas bajan (`ProjectsPage` 2,85 → 2,69; `ServicesPage` 4,37 → 4,21): la cadena se movió al chunk compartido, que es el efecto correcto | **Mejor** | `ci.log:76,81,85,87,88` |

**Presupuestos:** el CSS del artefacto es **byte a byte el mismo** que en el build donde se midió 6,98 KB zlib-9 — `style-Bbbsv3Mg.css`, 31,34 kB, `ci.log:75` — y no hay candidatos nuevos (los literales migraron de archivo, no se añadieron). El JS del inicio movió −0,01 KB (`app` 10,67 + `vendor-react` 97,83, `ci.log:87-88`). Por tanto **CSS 6,98 ≤ 7,0 y JS ≈105,8 ≤ 106,92 se sostienen**, con la salvedad de REV-RF-23 (el 7,0 no está en el gate escrito).

**Lo que falta:** no hay en `docs/qa/` ningún informe de paridad posterior a `c43b1a8` (`06-informe-refactor.md:3,35` lo acota explícitamente), `ci.log` no contiene la salida de `smoke` (`npm run ci` no lo incluye) y las cifras zlib-9 no están en ningún log del repositorio. Los tres instrumentos ya están versionados (`docs/qa/tools/`), así que la re-ejecución es mecánica: `dom-classes.mjs`, `budget.mjs`, `browser-audit.mjs` y `route-probe.mjs` sobre `dist/` de HEAD.

---

## 4. Restos históricos vs. contradicciones vigentes

| Ubicación | Texto | Clasificación | Acción |
|---|---|---|---|
| `04-adrs.md:487` | CSS ≤ 6,6 KB | **Contradicción vigente** (es el criterio de "listo" del ADR, y el mismo ADR dice 7,0 en `:9`/`:395`) | REV-RF-23: corregir |
| `05-plan-implementacion.md:148` | CSS ≤ 6,6 KB | **Contradicción vigente** (gate de H10; `:9` dice 7,0) | REV-RF-23: corregir |
| `07:327` / `07:402` | AC-ARQ-11 / M-ARQ-06 = 6,6 KB | **Contradicción vigente** (el AC que cita el plan) | `producto`: actualizar o registrar deriva |
| `07:115-121` | árbol con `*PageContainer.tsx` | **Resto histórico** (indicativo por `07:437` S-ARQ-04, y ADR-016 `:411` ya fija los nombres reales) | Ninguna; si se toca `07`, alinear |
| `07:23,46,62,287,404,434,493` | 235 tests / 106,92 KB / 6,6 KB como línea base | **Resto histórico** (línea base del documento, anterior al rediseño y al refactor) | Ninguna obligatoria |
| `04-adrs.md:475` (RT-17) | "Total ≥ **235**" y `ContactPageContainer.a11y.test.tsx` | **Resto histórico** (fila de riesgos de la versión 1.0) | Ninguna |
| `05-plan-implementacion.md:147` | "renombrado a `<Page>.tsx` … y de `ContactPage.a11y.test.tsx` → `ContactPageContainer.a11y.test.tsx`" | **Resto histórico con frase obsoleta** (mezcla el nombre nuevo con el antiguo) | Cosmético, al tocar el plan |
| `04-adrs.md:418` | lista de excepciones = solo `gracias`/`404` | **Contradicción menor vigente** (la enmienda `:481` añade `ContactPage`) | Añadir "y `ContactPage` (enmienda 2026-12-13)" |

**Resumen:** solo **4 líneas** (`04-adrs:487`, `05-plan:148`, `07:327`, `07:402`) son contradicciones que afectan a un gate; el resto son restos históricos legítimos de documentos de línea base.

---

## 5. Lo que está bien (breve)

- **Los tres fixes se hicieron donde correspondía y en un solo commit atómico** (`f81e945`, 5 archivos): semántica en `SectionHeader`, cadenas canónicas como `Record<Level, string>` —el patrón correcto, el mismo de `Pill`—, `Pill` con cadenas completas por variante y test endurecido.
- **Verificación en artefacto, no solo en fuente:** el `<header>` está en el HTML pre-renderizado y las clases del `h1`/`p` son las mismas de antes, así que el cambio de composición no altera la presentación.
- **El plan de QA quedó reproducible y versionado** (`docs/qa/tools/*`), que era la condición para que este cierre fuera auditable.
- **`architecture.test.ts` dejó de ser un test de humo:** ahora comprueba la frontera por especificador (con `^`), cubre 4 formas de importar y afirma el `0 className` de los 6 contenedores.
- **La decisión de no migrar `PrivacyView`/`AboutView` fue correcta** (habría cambiado clases o exigido ampliar la primitiva): el refactor respetó el gate de 0 píxeles por encima de la métrica de deduplicación.
- **Nomenclatura, CSS y presupuesto quedaron alineados con una medición reproducible del commit base**, no con una excusa.

---

## 6. Condiciones de cierre sugeridas al `lead`

**Antes de firmar AC-ARQ-05/11 (15 minutos, sin código de producto):**
1. `04-adrs.md:487` y `05-plan-implementacion.md:148` → CSS 7,0 (remisión a D-35) y `≥ 240 pruebas`; `04-adrs.md:418` → añadir `ContactPage` a las excepciones. (REV-RF-23)
2. `qa` ejecuta los tres instrumentos ya versionados sobre `dist/` de HEAD y archiva el registro; si se ejecuta `dom-classes.mjs`, **decidir de antemano** qué se hace con las 2 rutas con `div` inerte (REV-RF-22). La opción recomendada es quitar el `div` cuando no hay `action`: entonces el gate sale limpio y no hay nada que justificar.
3. `frontend` borra `titleClassName`/`descriptionClassName` de `SectionHeader` (REV-RF-24) — son 4 líneas y alinean el API con `04-adrs.md:421`.

**Puede quedar como deuda registrada:** REV-RF-25 (bordes del test), REV-RF-26 (variante `accent`), REV-RF-27 (byte UTF-8) y todo lo que sigue abierto desde `07`/`08` sin impacto de release (limpieza CSS restante `08` §4.2, copy en el contenedor, `Card`, `ProjectCard` con API ancha, granularidad de `*View`, trazabilidad AC-ARQ-17).

**Fuera del alcance de esta revisión, sin cambios desde `08`:** el WIP del autor (`647dd39`) mantiene `featured: true` en `proyecto-academico-2` y `location` con corchetes; se despliega con la rama y requiere confirmación del autor antes de publicar.
