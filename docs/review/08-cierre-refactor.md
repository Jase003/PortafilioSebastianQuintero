# 08 · Cierre de la revisión del refactor Presentational/Container

**Revisor:** `revisor` · **Fecha:** 2026-12-13 · **Rama:** `feat/presentational-container`
**HEAD revisado:** `073023f` (`docs(presupuesto): rebaseline css after measuring base and refactor`). Ciclo de corrección: `c43b1a8` → `0da5af6` → `f926f7e` → `7498c13` → `af03711` → `073023f`.
**Informe previo:** [`07-revision-refactor.md`](./07-revision-refactor.md) (14 hallazgos `REV-RF-01…14`).
**Evidencia:** `eslint.config.js`, `src/architecture.test.ts`, `src/components/ui/{Pill,SectionHeader}.tsx`, `src/styles/tokens.css`, `src/components/sections/{home/HeroSection,projects/ProjectsView,services/ServicesView}.tsx`, `ci.log` (240 tests), `dist/` (`style-Bbbsv3Mg.css`, `app-DbliugfT.js`, `index.html`, `proyectos/index.html`, `servicios/index.html`), `docs/qa/06-informe-refactor.md` y `07-defectos-refactor.md`, ADR-016 y `05-preguntas.md` D-35.
**Límites:** no ejecuté tests, builds ni el linter (rol de solo lectura). Mido sobre el `dist/` presente y sobre los logs de `ci`; cuando una cifra no es reproducible con la evidencia adjunta, lo digo.

---

## Veredicto: **CAMBIOS REQUERIDOS**

**Lo sustantivo de `07` está resuelto**: la regla ESLint ya bloquea lo que el contrato exige y conserva la restricción de `api/**`/`db/**`; las dos desviaciones de `07` (excepción de `ContactPage` y nombres de archivo) están enmendadas por escrito; el presupuesto de CSS se re-baselinó **con medición reproducible del commit base** y con el refactor **bajando** bytes; y `@source` ya no depende de archivos no versionados. Eso es trabajo serio y verificable.

Quedan **dos defectos mayores, ambos locales y baratos de cerrar**:

1. **La evidencia de paridad no cubre el HEAD.** `docs/qa/06-informe-refactor.md:3,35,309` ancla la verificación a `c43b1a8` y avisa de que las primitivas, la regla ESLint y el cambio de `tokens.css` **no forman parte** de lo verificado. En esos commits encontré una **regresión semántica real**: `ProjectsView` y `ServicesView` perdieron el elemento `<header>` y ahora emiten dos `<div>` (`dist/proyectos/index.html:17`, `dist/servicios/index.html:17`), contra AC-ARQ-05 (`07:268-269`), que exige la secuencia de elementos semánticos **idéntica**.
2. **`SectionHeader` no cumple su propia función y añade props prohibidas por el ADR.** No tiene tipografía por defecto y obliga al llamador a pasar `titleClassName` con la cadena completa del H1/H2 (`SectionHeader.tsx:12-13,33`), de modo que **la cadena sigue duplicada** (AC-ARQ-13/M-ARQ-01 no se cumplen) y, además, introduce `className` de tipografía, que `04-adrs.md:421` prohíbe sin enmienda.

Ninguno de los dos exige rehacer el refactor: son un `<header>` que se restauró como `<div>` y ~15 líneas en una primitiva, más una re-ejecución del método de QA ya descrito sobre HEAD.

---

## 1. Estado de los hallazgos de `07`

| ID | Sev. | Título | Estado | Evidencia verificada |
|---|---|---|---|---|
| REV-RF-01 | Major | `ContactPage` fuera del refactor sin enmienda | **ACEPTADO CON JUSTIFICACIÓN** | `04-adrs.md:481`: declara la excepción con motivo, la registra como **deuda y no como patrón aplicado** y exige enmienda previa para cualquier extracción futura. `architecture.test.ts:51-54` impide que el texto desaparezca sin que falle el CI. Queda acotada y verificable. Reserva: `04-adrs.md:418` sigue diciendo que las únicas excepciones son `gracias`/`404` (ver REV-RF-17) |
| REV-RF-02 | Major | La regla ESLint no bloqueaba lo que el contrato dice | **RESUELTO** | `eslint.config.js:67-70` repite `api/*`,`api/**`,`db/*`,`db/**`; `:72-76` cubre `@/content/**`, `@/components/seo/**`, `@/pages/**`, `@/layouts/**` con `allowTypeImports`; `:78-87` la lista de `@/lib/*`; `:91-102` añade `no-restricted-syntax` para hooks y `import.meta`. Sobrevive del hallazgo original: dos falsos negativos y un hueco de rutas (REV-RF-20) |
| REV-RF-03 | Major | Ninguna primitiva creada | **PERSISTE (parcial)** | `Pill` existe y se usa en `HeroSection.tsx:86` con la cadena exacta del original (`px-2.5 py-1`, ver `dist/index.html:17`). `SectionHeader` existe pero no deduplica la tipografía (REV-RF-16). `Card` se descartó con un motivo que la evidencia contradice (REV-RF-18). 2 de 6 primitivas, ninguna cerrando AC-ARQ-13 |
| REV-RF-04 | Major | Nombres y granularidad fuera del contrato | **ACEPTADO CON JUSTIFICACIÓN** | `04-adrs.md:482`: `pages/<ruta>/<Page>.tsx` **es** el contenedor; el límite verificable es la importación, no el sufijo. Es una decisión legítima de coste/beneficio. Reserva: el motivo escrito ("SSG y pruebas ya lo referencian") es un argumento de coste, no de corrección, y no se propagó a `01-stack.md:167-173,257` ni a `05-plan-implementacion.md:148` (REV-RF-17). La granularidad de `*View` no se corrigió ni se enmendó: sigue como deuda silenciosa |
| REV-RF-05 | Major | Presupuestos en rojo en el artefacto | **RESUELTO (CSS) / ACEPTADO CON JUSTIFICACIÓN (JS)** | CSS: base `a438be9` **7,07** → refactor **6,98** (`05-preguntas.md` D-35, `08:11`); el refactor **reduce**. Medición reproducible y `@source` desacoplado de archivos no versionados (`tokens.css:1-2`). JS: **me corrijo** — mi cifra de `07` (108,40) usaba el gzip de Vite, mientras el método vinculante es D-34 (zlib nivel 9, `docs/qa/06:106,111`), que da **106,04** en `c43b1a8` y **105,81** en el refactor: por debajo del objetivo 106,92 y del blando 107. Reserva: el techo nuevo (7,0 KB) no está en los documentos que fijan el gate (REV-RF-17) |
| REV-RF-06 | Major | Sin evidencia de paridad | **PERSISTE** | QA aporta un método sólido y reproducible (`docs/qa/06:139-152`: 10 documentos `IDENTICAL`, 46 combinaciones geométricas, axe 20/20)… **pero sobre `c43b1a8`**. El propio informe lo declara (`:3,35,309`). El código nuevo del ciclo no tiene DOM, geometría, axe ni smoke, y ya contiene la desviación de `<header>` (REV-RF-15) |
| REV-RF-07 | Minor | Limpieza de CSS incompleta vs `08` §4.2 | **PERSISTE** | Sin cambios: `tokens.css:34,76` (`--glass-bg`), `tokens.css:41-42` (`--duration-fast/base`), `base.css:148-150` (`.item-menu`), `base.css:326` (`@media print` fuera de `print.css`), sin `.nav-bar`. QA lo confirma en `06:256-262` |
| REV-RF-08 | Minor | Copy de secciones en el contenedor | **PERSISTE** | `HomePage.tsx:36-55` sin cambios; M-ARQ-05 sigue sin demostrar. QA lo registra como D-06 (`06:293`) |
| REV-RF-09 | Minor | Rejilla y estado vacío duplicados | **PERSISTE** | `ProjectsSection.tsx:37-50` / `ProjectsView.tsx:59-78` intactos |
| REV-RF-10 | Minor | Props de dominio vs props explícitas | **PERSISTE** | `HeroSection.tsx:21-29` sigue recibiendo `profile: Profile` |
| REV-RF-11 | Minor | `ProjectCard` con API ancha | **PERSISTE** | `ProjectCard.tsx:12` sigue con `project: Project` |
| REV-RF-12 | Minor | Trazabilidad AC-ARQ-17 | **PERSISTE** | `grep AC-ARQ\|H10` en `docs/requirements/04-trazabilidad.md`: 0 coincidencias; `05-preguntas.md` solo ganó D-35 |
| REV-RF-13 | Nit | Higiene de commits | **RESUELTO** | Los cinco commits del ciclo son atómicos y con Conventional correcto: `fix(lint)`, `feat(ui)`, `test(arch)`, `perf(css)`, `docs(presupuesto)`. El WIP del autor sigue en su propio commit (`647dd39`) |
| REV-RF-14 | Nit | Dos detalles de forma | **PERSISTE** | `ProjectsView.tsx:11-12,18-19` sigue recibiendo `projects` **y** `visible` |

---

## 2. Hallazgos nuevos de este ciclo

### REV-RF-15 · Major · La paridad verificada no cubre el HEAD y el código nuevo pierde `<header>` en dos rutas

**Archivo:línea:** `src/components/sections/projects/ProjectsView.tsx:25-33` y `src/components/sections/services/ServicesView.tsx:10-18` (antes `<header className="max-w-2xl">`, ahora `<SectionHeader …>` → `<div>`). Artefacto: `dist/proyectos/index.html:17` y `dist/servicios/index.html:17` emiten `<div class="flex flex-wrap items-end justify-between gap-4 max-w-2xl"><div class="max-w-2xl">…`. Contrato: `07-arquitectura-componentes.md:268-269` (AC-ARQ-05: "la secuencia de elementos semánticos (`header`, `main`, `footer`, `section`, `article`, `h1-h3`, `ul/ol/li`, `nav`, `form`, `label`, `input`) es idéntica"). Evidencia de cobertura: `docs/qa/06-informe-refactor.md:3,35,309`.

**Qué está mal y por qué importa:** hay dos problemas encadenados.
1. **Regresión de semántica:** el `<header>` de cabecera de página desaparece en `/proyectos/` y `/servicios/` y se sustituye por dos `<div>` anidados. Es exactamente la clase de cambio que el normalizador de QA detecta (compara el árbol de `body` con sus elementos), y no se detectó porque ese código se escribió **después** del commit que QA auditó. Impacto funcional hoy: bajo (`<header>` dentro de `<main>` no genera landmark, así que axe no lo marca), pero rompe un criterio de aceptación explícito y la promesa central del hito ("sin cambio de DOM").
2. **La evidencia está desfasada respecto al código que se va a entregar.** `docs/qa/06:14,78` afirma "DOM normalizado **idéntico** en 10 documentos" y "235/235 pruebas" — ambas ciertas para `c43b1a8`, que ya no es HEAD. El `ci.log` del ciclo (`:37,51-52`) muestra 20 archivos y 240 pruebas, así que el HEAD es otro árbol. Sin re-ejecutar el método sobre HEAD, la frase "0 regresiones" no cubre lo que se va a fusionar.

**Dirección de solución:** que `SectionHeader` emita `<header>` como raíz (o acepte `as="header" | "div"` con `header` por defecto para cabeceras de página), de modo que el DOM normalizado vuelva a coincidir; y re-ejecutar las tres comprobaciones de QA (`dom-compare`, `layout-compare`, `a11y-audit` de `06:363-370`) sobre HEAD, archivando el resultado.

**Cómo verificarlo:** `grep -o "<header" dist/proyectos/index.html | wc -l` → hoy **1** (solo la cabecera del sitio); debe ser **2**. Y comparar el DOM normalizado de HEAD contra `647dd39` con el método de `06:120-137`.

---

### REV-RF-16 · Major · `SectionHeader` no tiene tipografía por defecto y expone `className` de tipografía (contrato ADR-016)

**Archivo:línea:** `src/components/ui/SectionHeader.tsx:12-13` (`titleClassName`, `descriptionClassName`), `:26-27` (`const Heading = level`), `:33` (`className={titleClassName}`); usos en `ProjectsView.tsx:29-31` y `ServicesView.tsx:14-16` con `titleClassName="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl"`. Contratos: `04-adrs.md:421` ("Añadir una variante o un estado exige enmienda de este ADR y de `08`, **no una prop nueva ni un `className` de color o tipografía**"), `04-adrs.md:436` (props del contrato: `eyebrow`, `title`, `as: h1|h2|h3`, `id`, `lead`, `level: page|section|compact`, `action`), `08:246` ("`className` solo para layout… nunca color, tipografía, radio ni sombra"), `07:344-351` (AC-ARQ-13: cada literal una sola vez).

**Qué está mal y por qué importa:**
- **No deduplica nada de lo que debía deduplicar.** La primitiva no aporta tipografía por defecto (`level` solo elige la etiqueta), así que cada llamador debe repetir la cadena completa del `<h1>`: sigue apareciendo en `ProjectsView.tsx:29`, `ServicesView.tsx:14` y otras 5 ubicaciones. AC-ARQ-13/M-ARQ-01 no avanzan; solo se movió dónde vive la cadena.
- **Modo de fallo silencioso:** cualquier uso futuro de `<SectionHeader title="…" />` sin `titleClassName` renderiza un `<h1>`/`<h2>` **sin ninguna clase** (tipografía por defecto del navegador: 32 px bold, sin `text-ink`, sin `tracking`). Es una trampa, no una decisión.
- **Contradice el ADR de forma literal:** la frase de `:421` describe este caso exacto —prop nueva con `className` de tipografía— y la respuesta contractual es una enmienda, no el código. Además el API no coincide con `:436`: falta `as`, `lead` se llamó `description` y `level` cambió de semántica (`page|section|compact` → `h1|h2`). Con `Pill` se hizo bien (base + `Record<Variant,string>`); aquí no.
- **Efecto colateral positivo a conservar:** la estructura (eyebrow + título + descripción + `action`) sí queda centralizada y el `level` evita el `h1` duplicado a mano; la idea es correcta, la ejecución es la que incumple.

**Dirección de solución:** dar a la primitiva las dos cadenas canónicas por variante (`level: 'page' | 'section' | 'compact'` → `Record<Level, string>` con `mt-3 text-3xl …` para `page` y `text-2xl …` para `section`) y **eliminar** `titleClassName`/`descriptionClassName`; el `className` se queda solo para layout (`max-w-2xl`, que ya se usa bien). Si de verdad hace falta una tipografía fuera de escala, el camino es una enmienda de `04-adrs.md:436` y `08` §3.5, no una prop de escape.

**Cómo verificarlo:** `grep -rn "titleClassName" src` → 0. Y `grep -rc "mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl" src` → hoy **7** (5 como `className` en `ThanksPage.tsx:17`, `NotFoundPage.tsx:17`, `AboutView.tsx:18`, `PrivacyView.tsx:11`, `ContactPage.tsx:231`; 2 como `titleClassName` en `ProjectsView.tsx:29` y `ServicesView.tsx:14`) y **0** dentro de `SectionHeader.tsx`. Antes de la primitiva también eran 7: el saldo de deduplicación es **0**. Objetivo: 1 dentro de la primitiva.

---

### REV-RF-17 · Minor · Las dos enmiendas no se propagaron a los documentos que fijan el gate

**Archivo:línea:** `04-adrs.md:482` (enmienda de nombres) frente a `01-stack.md:167-173` (árbol con `HomePageContainer.tsx`…) y `01-stack.md:257` ("Solo `src/pages/*PageContainer.tsx` importa `@/content/**` como valor"), y `05-plan-implementacion.md:148` ("**7 contenedores** `*PageContainer.tsx` con **0 `className`**"). Y `05-preguntas.md` D-35 (`7,0 KB` de techo) frente a `04-adrs.md:487` ("**CSS ≤ 6,6 KB gzip**") y `07:327` (AC-ARQ-11: "≤ 6,6 KB").

**Qué está mal y por qué importa:** la decisión está tomada y es defendible, pero vive en un solo sitio. Concretamente:
- El **ADR se contradice a sí mismo dentro de 5 líneas**: `:482` dice que el sufijo es indicativo y `:487` mantiene el criterio de "listo" con el gate antiguo de CSS.
- `05-plan-implementacion.md:148` (el gate del hito H10) sigue exigiendo nombres que el código no usa y un CSS ≤ 6,6 que el propio equipo declaró obsoleto. Cualquier verificación de "listo" que use el plan **falla** aunque el trabajo esté bien.
- `01-stack.md:257` sigue diciendo que solo los `*PageContainer.tsx` pueden importar contenido, lo que hace que los 6 contenedores reales incumplan el documento por su nombre.

Riesgo concreto: el siguiente ciclo (o `qa`, o un release) lee el plan, ve el gate en rojo y reabre el hito; o alguien "arregla" el nombre de los archivos contra la enmienda.

**Dirección de solución (3 líneas de documentación):** en `04-adrs.md:487` cambiar el gate a CSS ≤ 7,0 (o remitir a D-35) y añadir la nota de nombres junto al criterio; en `01-stack.md:166-173,257` y `05-plan-implementacion.md:148` sustituir `*PageContainer.tsx` por `pages/<ruta>/<Page>.tsx` y citar la enmienda. Nada de código.

**Cómo verificarlo:** `grep -rn "PageContainer" docs/architecture docs/requirements` → 0 fuera de las notas históricas de ADR-016 (ni en el árbol de `01-stack.md:166-173`, ni en la tabla de `:257`, ni en el gate de `05-plan-implementacion.md:148`).

---

### REV-RF-18 · Minor · `Pill variant="accent"` está sin usar y, tal como está, renderiza mal; y el descarte de `Card` se justifica con un dato incorrecto

**Archivo:línea:** `src/components/ui/Pill.tsx:6` (`base` con `border-line … text-ink-muted`), `:9` (`accent` con `border-accent-text … text-accent-text`). CSS emitido: en `dist/assets/style-Bbbsv3Mg.css` la regla `.border-accent-text` precede a `.border-line`, y `.text-accent-text` precede a `.text-ink-muted`.

**Qué está mal y por qué importa:** en la variante `accent`, las dos utilities del `base` y las dos de la variante escriben **la misma propiedad**; el ganador lo decide el orden del CSS emitido, no el orden del `className`, y ese orden favorece al `base`. Es decir: `border-line` gana a `border-accent-text` y `text-ink-muted` gana a `text-accent-text` → el badge "Destacado" saldría **gris sobre borde sutil**, no en acento, y además con `bg-canvas` que el original no tiene (`ProjectCard.tsx:23`). Hoy no se ve porque **la variante no se usa** (`grep "variant=\"accent\""` = 0), así que es una trampa latente y una variante muerta (`08` RT-15: "primitivas con variantes que solo usa un sitio"). Es exactamente el riesgo R-02/R-04 de `08:729,731` materializado en el diseño de la primitiva.
Nota positiva: la variante `tech` sí es literal y se verificó en el artefacto (`dist/index.html:17`), idéntica al original.

**Sobre `Card`:** el motivo declarado ("evitar un componente con un solo uso") no se sostiene con la evidencia: la cadena `rounded-card border border-line bg-surface` aparece **9 veces en 6 archivos** (`ProjectCard.tsx:14`, `ServicesView.tsx:26`, `ExperienceSection.tsx:24`, `ProjectsView.tsx:65`, `AboutView.tsx:41,61,79,105`, `ContactPage.tsx:564`), muy por encima del umbral ≥3 de `08:242`. Descartar `Card` no es "evitar sobre-abstracción": es dejar sin primitiva el patrón más repetido del sitio (AC-ARQ-04/13). Si se decide no hacerlo, debe quedar escrito **con este dato**, no con "un solo uso".

**Dirección:** (a) mover a la variante solo-diferencial o reescribir `base` sin las propiedades que la variante sobreescribe (base = lo común; la variante = la cadena completa del badge con su borde y color), y borrar `accent` mientras no se use; (b) decidir `Card` con el recuento real delante.

**Cómo verificarlo:** renderizar `<Pill variant="accent">Destacado</Pill>` y leer `getComputedStyle(...).color` → debe ser `rgb(136,0,0)`; hoy sería `rgb(82,82,91)`.

---

### REV-RF-19 · Minor · `architecture.test.ts` protege menos de lo que aparenta (dos tests casi tautológicos)

**Archivo:línea:** `src/architecture.test.ts:22-24` (recuento), `:29-38` (imports), `:46-47` (hooks), `:51-54` (ADR), `:56-69` (páginas).

**Qué está mal y por qué importa:** el test es una idea correcta (una sonda independiente del linter, que además documenta la excepción) y aporta valor real en dos puntos: impide que desaparezca la nota del ADR (`:51-54`) y detecta hooks/`import.meta` con regex sobre el fuente. Pero tiene cuatro debilidades medibles:
1. **`:46`** comprueba `\buse(State|Effect|Memo|Ref|Callback|Context)\s*\(`: no cubre `useReducer`, `useSearchParams`, `useParams`, `useNavigate`, `useSyncExternalStore` ni el `use()` de React 19. Más estrecho que la regla de ESLint que dice reforzar (y esa misma regla también tiene un hueco, REV-RF-20).
2. **`:29`** exige `from '…'` con **comillas simples** y no contempla imports de efecto secundario (`import '@/lib/theme'`) ni `import('…')` dinámico: tres formas de violar la frontera sin que el test lo note.
3. **`:56-69`** es el más débil: "mantiene las páginas como contenedores" solo afirma `toMatch(/from '@\/content\//)`, que pasa con cualquier archivo que importe contenido — incluido un presentacional. No comprueba lo que AC-ARQ-03 mide (0 `className`), ni que no haya presentación, ni incluye `ContactPage` (la excepción). Un test que no puede fallar por el motivo que anuncia es ruido con apariencia de red.
4. **`:22-24`** (`length > 5`) es una salvaguarda razonable contra un `walk` roto, no un criterio.

**Dirección:** en `:46` usar la misma forma que el linter (`/^use[A-Z]\w*\s*\(/` más `use(`); en `:29` tokenizar con una regex que acepte ambas comillas y `import x from`/`import 'x'`/`import('x')`; y en `:56` elevar la aserción a lo que de verdad importa: para cada uno de los 6 contenedores, que el fuente **no** contenga `className=` y que no importe nada de `@/components/sections` salvo reexportar un `*View`… o, mejor, **eliminar `:56-69`** y dejar que el gate lo cubra ESLint + la revisión: mantener un test que no puede fallar por su motivo erosiona la confianza en los otros cuatro.

**Cómo verificarlo:** añadir temporalmente `const [x] = useReducer(f, 0)` a una sección → `npm run test` debe fallar (hoy pasa) y `npm run lint` debe fallar (hoy pasa por el hueco de REV-RF-20).

---

### REV-RF-20 · Minor · Dos huecos que sobreviven a la regla nueva (hooks por miembro, `use()` y layout real)

**Archivo:línea:** `eslint.config.js:94` (`CallExpression[callee.name=/^use[A-Z]/]`), `:72` (`@/layouts/**`).

**Qué está mal y por qué importa:**
- **Hooks por miembro y `use()`:** el selector solo casa llamadas con identificador directo. `React.useState(...)` o `hooks.useEffect(...)` son `MemberExpression` y **no** se detectan; `use(promise)` (React 19) tampoco, porque tras `use` no hay mayúscula. La regla cubre el 95 % de los casos reales (el código importa hooks con nombre), pero un presentacional que escriba `React.useEffect` pasa el CI. Es el mismo hueco que `01-stack.md:275` fija literalmente, así que **no es culpa de la implementación**: es una limitación del contrato que conviene cerrar en `01-stack` y `04-adrs:485`.
- **Layout real no cubierto:** `@/layouts/**` protege `src/layouts/RootLayout.tsx`, pero los componentes de layout viven en `src/components/layout/**` (`Header.tsx`, `Footer.tsx`, `ThemeToggle.tsx`, `SkipLink.tsx`). Un presentacional puede `import { Header } from '@/components/layout/Header'` y el lint no dice nada. Tampoco está restringido `ui → sections` (`01-stack.md:256,279-280`).
- **`MetaProperty` (sin `[meta.name='import']`)** es más amplio que el contrato: también prohíbe `new.target`. Inofensivo hoy, pero conviene que el mensaje diga lo que realmente bloquea.

**Dirección:** cambiar el selector a `MemberExpression[property.name=/^use[A-Z]|^use$/]` junto al actual, o a `CallExpression[callee.name=/^use/]`; añadir `@/components/layout/**` al grupo de `eslint.config.js:72`; y añadir el bloque `ui` → `sections` que `01-stack.md:279-280` deja comentado.

**Cómo verificarlo:** sonda de 4 líneas en `HeroSection.tsx` (`React.useState(0)`, `use(x)`, `import { Header } from '@/components/layout/Header'`, `import { Pill } from '@/components/ui/Pill'` dentro de `ui/`) → hoy 0 errores en los cuatro casos.

---

### REV-RF-21 · Minor · La evidencia de este ciclo no está en el repositorio y circulan tres líneas base de JS

**Archivo:línea:** `docs/qa/06-informe-refactor.md`, `docs/qa/07-defectos-refactor.md` y `docs/review/07-revision-refactor.md` **no están versionados** (sin commit: `git log -- path` vacío). Líneas base de JS simultáneas: `05-preguntas.md` D-34 **106,92** (vendor 95,53 + app 11,39), `docs/qa/06:111` **105,90** en `647dd39` (vendor 95,39 + app 10,16), `05-preguntas.md` D-35 **105,54** en `a438be9` y **105,81** en el refactor — sin método ni conjunto de archivos declarados.

**Qué está mal y por qué importa:** (i) una revisión o un informe de QA que no está en el historial desaparece en el primer `rebase` o `clean`, y el `lead` perdería la trazabilidad que AC-ARQ-17 exige; (ii) cuatro cifras para "el JS de la base" y dos para "el CSS de la base" hacen que el próximo que mida obtenga un número distinto y no sepa si el gate está en verde o en rojo. D-35 corrige el problema del CSS y **crea** el del JS.

**Dirección:** el `lead` comitea los tres informes; D-35 declara el comando y el conjunto exacto de archivos (p. ej. `zlib.gzipSync(level:9)` sobre `app` + `vendor-react` + `theme-init.js`, o el script de `08:518-528`) y reconcilia las tres cifras en una sola fila; si `647dd39` y `a438be9` difieren porque el artefacto cambió, se dice explícitamente.

**Cómo verificarlo:** `git log --oneline -1 -- docs/qa/06-informe-refactor.md` con salida; y que exista **una** fila de línea base de JS con su comando.

---

## 3. ¿La regla ESLint bloquea de verdad? (verificación de la tarea 2)

`ci.log:10-12` (`lint` sin salida = verde) confirma que **no rompe** el pipeline: la regla nueva compila y los 15 archivos de `sections`/`ui` pasan. Estado por caso:

| Caso | ¿Bloquea? | Mecanismo |
|---|---|---|
| `import { profile } from '@/content/profile'` | ✅ | `eslint.config.js:72-76` |
| `import { PENDING } from '@/content/types'` (valor real, `types.ts:1`) | ✅ **cerrado** | `@/content/**`; `allowTypeImports` solo exime `import type` |
| `import { projects } from '@/content/projects/index'` | ✅ **cerrado** | `@/content/**` (antes fallaba) |
| `import { Seo } from '@/components/seo/Seo'` | ✅ **cerrado** | `:72` |
| `import HomePage from '@/pages/home/HomePage'` | ✅ **cerrado** | `@/pages/**` (antes `@/pages/*` no casaba) |
| `import x from 'api/contact'` / `'db/x'` | ✅ **restaurado** | `:67-70` repite los patrones |
| `useState(...)` directo | ✅ | `no-restricted-syntax` `:94` |
| `import.meta.env` | ✅ | `MetaProperty` `:99` |
| `React.useState(...)` / `use(x)` | ❌ | REV-RF-20 |
| `import { Header } from '@/components/layout/Header'` | ❌ | REV-RF-20 |
| `import type { Project }` desde `@/content/types` | ✅ permitido a propósito | `verbatimModuleSyntax` borra el import: no transporta datos |

**Conclusión:** la regla es ahora la del contrato (`01-stack.md:264-277`) y cubre 7 de los 9 casos que pedí en `07` §5; los dos restantes son huecos heredados del propio contrato, no regresiones del refactor. No hay falsos positivos que rompan CI.

---

## 4. ¿El patrón sigue siendo verificable? (tarea 3)

**Sí, con una reserva de forma y otra de fondo.**

- **Frontera de importación:** verificable y **mecánica** (ESLint + `architecture.test.ts`). Un contenedor importa contenido y compone; un presentacional no puede importarlo ni guardar estado. Es el criterio robusto y ya funciona.
- **"0 `className` en contenedores":** sigue verificable en 6 de 7 (`ContactPage` excluida por la enmienda de `04-adrs.md:481`). La enmienda **acota** la deuda con dos condiciones buenas: se registra como deuda (no como patrón) y exige enmienda previa para extraer. Lo que **no** hace es dar un criterio objetivo para decidir cuándo un contenedor puede tener JSX: mientras no exista ("un contenedor puede contener presentación solo si el formulario no está extraído"), el siguiente puede repetir el caso. Sugerencia de una línea para el ADR.
- **Nombres:** ya no son verificables por sufijo; pasan a serlo por importación (`routes.tsx` ← página ← `sections`). Es un criterio válido, pero exige que `01-stack.md:257` deje de hablar del sufijo (REV-RF-17).
- **Presupuesto:** verificable con el método de D-34 y con `@source` acotado a `src/` (reproducible ✓). Falta que el techo (7,0) viva en el ADR (REV-RF-17).
- **Duplicación de estilos (AC-ARQ-13):** **no** verificable como está: sin tipografía por defecto en `SectionHeader` y sin `Card`, la métrica seguirá dando 7+ apariciones por cadena (REV-RF-16/18).

---

## 5. Búsqueda de regresiones por los cambios de primitivas y `@source` (tarea 5)

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `@source` acotado a `src/` no pierde clases usadas | ✅ Sin riesgo estructural | `tokens.css:1-2` (`source(none)` + `@source '../'`); el único archivo fuera de `src/` que compone clases sería `index.html`, y no tiene ninguna (`index.html:1-20`). QA midió **243 clases usadas / 0 huérfanas** (`06:197-198`), aunque sobre el build anterior |
| Ruido de markdown en el CSS | ✅ **eliminado** | 31,47 kB → 31,34 kB y el build no escanea `resumen.md`; el crecimiento ya no depende de archivos no versionados |
| `Pill` en el héroe | ⚠️ clase distinta, efecto probablemente nulo | `dist/index.html:17`: añade `inline-flex items-center` y reordena; **no verificado** por QA (posterior a `c43b1a8`). `span` inline → `inline-flex` con una sola línea no debería mover píxeles, pero es exactamente lo que la huella geométrica de QA mide |
| `SectionHeader` en `/proyectos/` y `/servicios/` | ❌ **regresión semántica** | `<header>` → `<div>`×2 (REV-RF-15); texto y clases del `h1`/`p` intactos en `dist/*/index.html:17` |
| Layout del bloque de cabecera | ✅ sin cambio esperable | `max-w-2xl` se aplica dos veces (contenedor + interior) pero el resultado es la misma caja; el wrapper `flex` tiene un solo hijo, así que `items-end`/`justify-between` son inertes |
| `architecture.test.ts` no entra en el bundle | ✅ | No lo importa nada de `src/routes.tsx`; `dist/assets` no contiene su código |
| Nuevas dependencias | ✅ ninguna | `package.json` y `package-lock.json` fuera del diff |
| Tests | ✅ 240/240 en 20 archivos | `ci.log:37,51-52`; `src/architecture.test.ts` aporta 5 |
| Pipeline | ✅ verde | `ci.log:6-12,17,140-143` (`verify:build` 9 páginas) |

---

## 6. Preguntas abiertas y supuestos

1. **¿`SectionHeader` con `<header>` o con `<div>`?** Supongo que el `<div>` fue una simplificación no intencionada, no una decisión de diseño (el original era `<header>` y nada en `08` pide cambiarlo). Si fuera intencionado, exigiría enmienda de AC-ARQ-05.
2. **¿Se acepta `titleClassName` como extensión deliberada?** Si sí, `04-adrs.md:421` debe enmendarse; mientras no lo esté, lo trato como defecto de contrato (REV-RF-16).
3. **¿La cifra de JS del ciclo (105,81) es zlib-9 sin `theme-init.js`?** No puedo reproducirla sin ejecutar builds; QA da 106,04 con `theme-init.js` incluido para `c43b1a8`. Ambas están bajo el objetivo, por lo que la conclusión no cambia.
4. **¿QA re-ejecutará sobre HEAD?** `docs/qa/06:318` ya lo pide como paso obligatorio; lo asumo como la corrección de REV-RF-15.
5. **`smoke`**: `ci.log` termina en `verify:build` (`:140-143`); QA lo ejecutó en su sesión (`06:55`, 13/13) sobre `c43b1a8`. No lo doy por bueno para HEAD.

---

## 7. Lo que está bien (breve)

- **La regla de fronteras es ahora la del contrato**, con la restricción previa de `api/**`/`db/**` restituida — el detalle que más fácil se pierde en un override de flat config.
- **Las enmiendas son honestas:** dicen "deuda", no "patrón aplicado", y la de `ContactPage` fija la condición de extracción futura.
- **La re-baseline se midió contra un worktree del commit base** en vez de ajustar el número al resultado: 7,07 → 6,98 y el refactor **baja**. Es la forma correcta de tocar un presupuesto.
- **`Pill` está bien diseñada** (`Record<Variant, string>` con literales, `className` solo de layout) y su uso en el héroe reproduce la cadena original byte a byte.
- **El informe de QA es reproducible**: método descrito, comandos listados, artefactos base reconstruidos con `git archive`, y declara explícitamente lo que **no** verificó.
- **`Card` se descartó antes de escribir código** en lugar de añadir un componente a medias; la decisión de no crearlo es legítima — lo que falla es el motivo escrito (REV-RF-18).

---

## 8. Recomendación al `lead`

**Ciclo corto (una iteración, todo local):**
1. `frontend`: `SectionHeader` emite `<header>` (o `as="header"` por defecto en cabeceras) → cierra REV-RF-15.
2. `frontend`: `SectionHeader` con cadenas canónicas por variante y **sin** `titleClassName`/`descriptionClassName` → cierra REV-RF-16. Si el lead prefiere conservar las props, la alternativa es enmendar `04-adrs.md:421` y `08:246` en el mismo cambio.
3. `lead`/`arquitecto`: propagar las dos enmiendas a `01-stack.md:167-173,257`, `05-plan-implementacion.md:148` y `04-adrs.md:487` (gate CSS 7,0) → cierra REV-RF-17.
4. `qa`: re-ejecutar `dom-compare`, `layout-compare` y `a11y-audit` sobre el HEAD resultante y archivar el registro → cierra la parte de REV-RF-06 que depende de este ciclo.

**Puede esperar (deuda registrada, sin impacto de release):** REV-RF-07 (limpieza CSS restante), REV-RF-08/09/10/11/12/14 (estilo y trazabilidad), REV-RF-18/19/20/21 (endurecer primitivas y sondas).

**Antes del `push`/`merge`:** comitear los tres informes (`docs/qa/06`, `docs/qa/07`, `docs/review/07`), fijar una única línea base de JS con su comando, y no firmar AC-ARQ-05 para HEAD con la evidencia de `c43b1a8`. El WIP del autor (`647dd39`: `featured: true` en `proyecto-academico-2`, `location` con corchetes) sigue fuera del alcance del refactor y requiere confirmación del autor antes de publicar.
