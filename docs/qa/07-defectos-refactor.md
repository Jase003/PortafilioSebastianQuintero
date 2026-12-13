# 07 · Defectos de la refactorización Presentational/Container

**Commits auditados:** `c43b1a8` (etapa de corte de páginas) y **`073023f`** (HEAD al cerrar: primitivas, frontera completa, `@source` acotado) · **Base:** `647dd39` · **Fecha:** 2026-12-13 · **Autor:** `qa`
**Informe asociado:** `docs/qa/06-informe-refactor.md`
**Veredicto:** **APROBADO CON OBSERVACIONES** — 0 blocker, 0 high, **1 medium**, **4 low** (más un defecto medio ya corregido en `0da5af6`).

---

## 0. Resumen

| ID | Severidad | Título | Imputable a la rama | Estado |
|---|---|---|---|---|
| **QA-RF-06** | **medium** | `/proyectos/` y `/servicios/` pierden el elemento `<header>` del encabezado | Sí (`f926f7e`) | **A corregir antes de cerrar** |
| QA-RF-01 | low | El ciclo de tabulación del `<dialog>` pasa por `body` al envolver | No | Abierto (heredado) |
| QA-RF-02 | low | El borde de campo inválido computa `--border-strong`, no el acento | No | Abierto (preexistente) |
| QA-RF-03 | low | 0,02 px en «Ver los N proyectos →» por unificación de nodos de texto | Sí | Aceptado (sin efecto visible) |
| QA-RF-04 | low | Interpolación de literales de clase en `ExperienceSection` y en las primitivas | Mixto | Abierto (bajo) |
| ~~QA-RF-05~~ | ~~medium~~ | ~~La frontera ESLint no bloqueaba hooks ni `import.meta`~~ | Sí | **Resuelto en `0da5af6`** |

No se encontraron defectos **blocker** ni **high**: ni el flujo principal, ni la accesibilidad crítica, ni los datos se ven afectados.

---

## 1. Defectos

### QA-RF-06 · medium · `/proyectos/` y `/servicios/` pierden el elemento `<header>` del encabezado

**Descripción.** Al introducir `ui/SectionHeader.tsx` (`f926f7e`), el encabezado de página deja de ser `<header class="max-w-2xl">` y pasa a ser:

```html
<div class="flex flex-wrap items-end justify-between gap-4 max-w-2xl">
  <div class="max-w-2xl"> … eyebrow, h1, entradilla … </div>
</div>
```

El `<header>` desaparece y se añade un `<div>` contenedor. El resto del árbol queda un nivel más profundo en la lista plana.

**Pasos reproducibles.**
1. Servir el artefacto base (`647dd39`) y el de HEAD (`073023f`).
2. Abrir `/proyectos/` (o `/servicios/`) en ambos y comparar `document.querySelector('main > div > header')`.
3. Normalizar ambos HTML sin `class` y comparar la secuencia de elementos.

**Esperado (AC-ARQ-05).** «La secuencia de elementos semánticos (`header`, `main`, `footer`, `section`, `article`, `h1`-`h3`, `ul/ol/li`, `nav`, `form`, `label`, `input`) es idéntica».
**Actual.** En esas dos rutas el `<header>` se sustituye por `<div>`; el número de elementos de la página aumenta en 1 (112 → 113 en `/proyectos/` a 320 px; 240 → 241 en `/servicios/`).

**Impacto medido.**
- **Accesibilidad: nulo observable.** `<header>` dentro de `<main>` no genera *landmark* (`banner` solo cuando está en el ámbito de `<body>`); axe sigue con **0 violaciones en 20 auditorías**; el `h1` sigue siendo único y el orden de encabezados no cambia.
- **Visual: nulo.** Sonda puntual a 320 y 1440 px: altura del documento, `main`, `h1`, primer bloque, `select`, primer `article` y `footer` **idénticos** a la base.
- **Contrato: incumple AC-ARQ-05**, que es explícito y verificable, y `07` §3.5 no autoriza cambiar el elemento contenedor del encabezado.

**Corrección propuesta (una línea).** En `src/components/ui/SectionHeader.tsx`, envolver en `<header>` en lugar de `<div>` para el nivel `h1` (o añadir `as?: 'header' | 'div'` y usarlo en las dos páginas). Con eso el DOM vuelve a ser idéntico sin tocar estilos: las clases del `<header>` no cambian.

**Entorno.** Chrome headless y `jsdom`, artefactos `style-QIC-l8IF.css` (base) y `style-Bbbsv3Mg.css` (HEAD).
**Evidencia.** `dom-classes.mjs`: `DIFF proyectos/index.html` y `DIFF servicios/index.html`, primera línea `base: <header>` / `head: <div>`; el resto de diferencias son el desplazamiento de un nivel. `route-probe.mjs`: `IDÉNTICO` en las 4 combinaciones medidas.
**Archivos sospechosos.** `src/components/ui/SectionHeader.tsx:26-40`, `src/components/sections/projects/ProjectsView.tsx:25`, `src/components/sections/services/ServicesView.tsx:10`.

---

### QA-RF-01 · low · El ciclo de tabulación del `<dialog>` pasa por `body` al envolver

**Descripción.** Con el menú móvil abierto a 360 px, al tabular desde el último control del panel el foco pasa un instante por `document.body` antes de volver al primer control del panel.

**Pasos reproducibles (Chrome headless 360×900, `/`).**
1. Tabulación 4: botón «Menú». Enter: se abre el `<dialog>` y el foco va a «Inicio».
2. Tabulaciones 1-5: recorre el panel hasta «Descargar CV en PDF».
3. Tabulación 6: `document.activeElement` es `body`.
4. Tabulación 7: «Cerrar» (primero del panel).

**Esperado.** Envolver directamente al primer control del panel.
**Actual.** Un paso intermedio sobre `body`; **ningún control de la página detrás del modal recibe el foco** (la marca, el conmutador de tema y «Menú» no son alcanzables), por lo que el contenido sigue inerte.

**Impacto.** Cosmético/teórico: es el comportamiento nativo de los `<dialog>` modales de Chromium, no una trampa de foco rota; Escape y «Cerrar» devuelven el foco al disparador.
**Imputable a la rama.** No: `src/components/layout/Header.tsx` no cambia (`git diff 647dd39..HEAD` vacío).
**Evidencia.** Secuencia de 12 tabulaciones (§4.8 del informe).

---

### QA-RF-02 · low · El borde de campo inválido computa `--border-strong`, no el acento

**Descripción.** Al marcar un campo con `aria-invalid="true"` el borde pasa de 1 a 2 px, pero el color computado es `--border-strong`, no `--accent-text` como documenta `08` §4.2.

**Pasos reproducibles.**
1. Abrir `/contacto/`.
2. `document.getElementById('name').setAttribute('aria-invalid','true')`.
3. `getComputedStyle(...).borderTopWidth` → `2px`; `.borderTopColor` → `rgb(107,107,112)` (tema oscuro).
4. Repetir sobre el artefacto base: **mismos valores**.

**Esperado.** `border-color: var(--accent-text)` (#880000 claro / #FF4D4D oscuro).
**Actual.** 2 px en `--border-strong`; el grosor cambia, el color no.

**Impacto.** El error se distingue por grosor, microcopy con `⚠` y `aria-invalid` (accesible), pero no por color. Preexistente.
**Imputable a la rama.** No: idéntico en `647dd39` y en HEAD; la deduplicación eliminó la copia que nunca ganaba y conservó la que se aplica.
**Evidencia.** Sonda computada base↔HEAD (§4.7 del informe). Causa raíz no determinada: requiere revisión de cascada por `frontend`; fuera del alcance de esta refactorización.

---

### QA-RF-03 · low · 0,02 px en «Ver los N proyectos →» por unificación de nodos de texto

**Descripción.** El enlace de la cabecera de la sección «Proyectos» del inicio mide 145,70 px en HEAD y 145,72 px en `647dd39` (mismo delta a 320/360/768/1024/1440 px y en ambos temas).

**Esperado.** 0 diferencia de geometría.
**Actual.** 0,02 px (0,014 %) de ancho. La base emitía tres nodos de texto (`Ver los` + `2` + `proyectos →`); HEAD una sola cadena (`totalLabel`), lo que cambia el *shaping*. `y` y alto (44 px) son idénticos y todas las posiciones redondeadas coinciden.

**Impacto.** Ninguno perceptible; se documenta porque rompe el literal «0 px» y es la única diferencia geométrica de las 36 combinaciones comparables.
**Imputable a la rama.** Sí, como consecuencia de pasar la etiqueta completa como prop.
**Evidencia.** Huella geométrica (§4.3 del informe).

---

### QA-RF-04 · low · Interpolación de literales de clase en componentes

**Descripción.** Tres puntos construyen `className` con plantillas:

```tsx
// ExperienceSection.tsx (heredado de HomePage)
className={`lift rounded-card … ${index === 0 ? 'lg:col-span-5' : index === 1 ? 'lg:col-span-4' : 'md:col-span-2 lg:col-span-3'}`}

// Pill.tsx
<span className={`${base} ${variants[variant]} ${className}`.trim()}>

// SectionHeader.tsx
<div className={`flex flex-wrap items-end justify-between gap-4 ${className}`.trim()}>
```

**Esperado (ADR-016 §3, `08` §3.0.4).** Cada cadena de clase es un literal estático o un valor de `Record<Variante, string>`; prohibido construir nombres de utilidad por concatenación.
**Actual.** `Pill` y `SectionHeader` **componen bloques de literales completos** (patrón que `08` §3.0.4 admite al exigir `Record`), y `ExperienceSection` interpola un ternario de literales completos elegido por índice.

**Impacto.** Ninguno sobre el CSS: Tailwind detecta todos los literales y el CSS emitido contiene `.lg\:col-span-5/4`, `.md\:col-span-2`, `.lg\:col-span-3` y las clases de `Pill`; **0 clases huérfanas de 287 selectores**. Solo incumple la letra de la regla en `ExperienceSection`.
**Imputable a la rama.** Parcialmente: `ExperienceSection` es copia literal de `HomePage` (`647dd39`); las primitivas son nuevas pero siguen el patrón de `Record` que `08` prescribe.
**Archivos.** `src/components/sections/home/ExperienceSection.tsx:24-26`, `src/components/ui/Pill.tsx:19`, `src/components/ui/SectionHeader.tsx:26`.

---

### QA-RF-05 · *(resuelto)* · La frontera ESLint no bloqueaba hooks ni `import.meta`

**Estado.** **Corregido** en `0da5af6` (`fix(lint): enforce full presentational import and hook boundary`).

**Qué faltaba en `c43b1a8`.** El bloque de `src/components/{sections,ui}/**` solo declaraba `@typescript-eslint/no-restricted-imports`; ADR-016 (criterio de «listo» nº 5) exige además `no-restricted-syntax` sobre `CallExpression[callee.name=/^use[A-Z]/]` y `MetaProperty`.

**Cómo quedó.** `0da5af6` añade:

```js
'no-restricted-syntax': ['error',
  { selector: "CallExpression[callee.name=/^use[A-Z]/]", message: '…' },
  { selector: 'MetaProperty', message: '…' },
],
```

y amplía los imports prohibidos a `@/content/**`, `@/components/seo/**`, `@/pages/**`, `@/layouts/**`, `api/**`, `db/**`. Se refuerza con `src/architecture.test.ts` (5 pruebas, incluidas en las 240).
**Verificación.** `npm run lint` en verde; el test de arquitectura pasa y audita los `.tsx` reales de `sections`/`ui`.
**Limitación menor del test.** Su regex cubre `useState|Effect|Memo|Ref|Callback|Context`, pero no `useReducer` ni `useSyncExternalStore`; la regla de ESLint sí los cubre con `^use[A-Z]`, así que la frontera sigue siendo mecánica.

---

## 2. Desviaciones documentales (no son defectos)

No alteran el comportamiento ni el producto; su resolución es una decisión de `lead`, `arquitecto` o `diseno`.

| ID | Desviación | Referencia | Impacto | Decisión |
|---|---|---|---|---|
| **D-01** | CSS **6,98 KB** gzip > techo original **6,6 KB** (la base `647dd39` ya medía **7,04 KB**) | AC-ARQ-11 | El refactor **reduce** 0,06 KB; el incumplimiento es anterior. `D-35` (`073023f`) rebaseliniza a **7,0 KB gzip**, pero `07`/`08` siguen declarando 6,6 en su cabecera | `diseno`/`arquitecto`: alinear la cabecera de `07`/`08` con D-35 |
| **D-02** | `ContactPage` **no separada** (614 L, 0 cambios) | `07` §3.4 (Must), `08` §5.2 | Sigue siendo contenedor + presentación + máquina de estados; es la página más grande | `lead`: aceptar la excepción por escrito o planificar el corte |
| **D-03** | Contenedores conservan `*Page.tsx` y las secciones se llaman `*View` (`ExperienceSection`, `ProjectsSection`, `ContactSection`…) en vez de `*PageContainer.tsx` y los nombres de `07` §3.3 / `08` §5.2 | ADR-016 §1 y §4 | Los criterios de `07` §5 se cumplen; el ADR no, literalmente | `arquitecto` |
| **D-04** | **Primitivas incompletas**: existen `Pill` y `SectionHeader`; faltan `Card`, `Section` y `Field` | AC-ARQ-04, AC-ARQ-13 | La duplicación persiste: H1 ×7, eyebrow ×9, campo ×5 con `w-full` duplicado, error ×6, tarjeta ×7 | `frontend` |
| **D-05** | **Limpieza de CSS parcial**: no se movió `@media print` a `print.css`, no hay `.nav-bar`, `.item-menu` conserva su nombre, `--duration-slow` no se consume, `--glass-bg` sigue sin uso, `.mobile-menu` mantiene 6 declaraciones sobrescritas | `08` §4.2 (C-02, C-03, C-05, C-06, C-07) | Tokens y reglas muertas permanecen | `frontend` |
| **D-06** | El copy de las 4 secciones del inicio se pasa como literales desde `HomePage` | M-ARQ-05 | Cambiar el copy del CTA final sigue exigiendo abrir el contenedor | `arquitecto`/`frontend` |
| **D-07** | **AC-ARQ-17** (inventario, `04-trazabilidad.md`, `05-preguntas.md`) | AC-ARQ-17 | Cierre documental | `producto`/`lead` |
| **D-08** | `sitemap.xml` y `robots.txt` desaparecieron de `dist/` a mitad de sesión por un rebuild concurrente | AC-ARQ-06 | Se regeneraron y compararon: **idénticos byte a byte**; `verify:build` y `smoke` repetidos en verde | `lead`: evitar builds concurrentes durante QA |
| **D-09** | `SectionHeader` **no posee su tipografía**: la recibe por `titleClassName`/`descriptionClassName`, que además son clases de color y tamaño (no solo layout) | `08` §3.5 (`level: page\|section\|compact`), ADR-016 §3 («`className` solo layout») | La cadena canónica del H1 se repite en cada llamador (`ProjectsView`, `ServicesView`) → AC-ARQ-13 no avanza | `arquitecto`/`frontend` |
| **D-10** | `Pill` implementa `variant: 'tech' \| 'accent'` en lugar del contrato `size / tone / surface / dot / as` de `08` §3.3 | `08` §3.3 | Contrato parcial; la variante `accent` no tiene consumidor y `ProjectCard` sigue con sus cadenas | `frontend` |

### Riesgos operativos

- **Builds concurrentes:** durante la sesión, `dist/` se reconstruyó con código a medio comitear y desaparecieron `sitemap.xml`/`robots.txt`. Cualquier medición tomada en ese intervalo es inválida; el `lead` debería serializar los builds mientras QA mide.
- **Trabajo en curso al cerrar:** `src/components/ui/SectionHeader.tsx` ya recibe en el árbol de trabajo una prop `as?: 'div' | 'header'` y tipografía por defecto, lo que permitiría cerrar QA-RF-06 y D-09 —pero **solo si los llamadores pasan `as="header"`**. No verificado; requiere re-ejecutar la comparación de DOM.
- El archivo residual `x[1])` (y un segundo `m[1])`) apareció en la raíz como residuo de redirecciones de *shell* de otras sesiones; conviene comprobar que no entren en ningún commit.

---

## 3. Lo que se verificó y no falló (para evitar re-auditorías)

| Comprobación | Resultado |
|---|---|
| DOM normalizado de 9 rutas + 404 | 8/10 idénticos; 2/10 con la única diferencia de QA-RF-06 |
| Un solo `<h1>` por documento | 10/10 |
| Metadatos, canonical, OG/Twitter, `lang`, `noindex`, JSON-LD | Idénticos |
| `sitemap.xml` y `robots.txt` | Idénticos byte a byte a la base |
| `.htaccess` (CSP) | Idéntico salvo hashes; 3 SHA-256 en ambos |
| `<style>` inline o `style=` en `dist` | 0 |
| axe (10 documentos × 2 temas) | 0 violaciones |
| Consola y red en 20 cargas | 0 errores, 0 fallos |
| Desbordamiento horizontal | 0 |
| Foco visible (2 px / offset 2 px), skip link, menú móvil (Enter, trampa, Escape, retorno) | Correcto |
| Clases usadas con regla en el CSS | 287 selectores, 0 huérfanas |
| Estilos computados del borde de error y `.item-menu` | Idénticos a la base |
| Presupuesto de JS inicial | 106,15 KB (techo 107/110) |
| Suite | 240/240, 0 `skip`/`only` |
| Cambios en `src/content`, `src/lib`, `api`, `shared`, `db`, `deploy`, `.github`, `package*.json` | Ninguno |
