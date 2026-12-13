# 07 · Arquitectura de componentes y optimización de estilos

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `producto` · **Estado:** propuesto (validación de `lead`; ejecución por `arquitecto`, `frontend`, `qa`, `revisor`)
**Base vinculante:** `01-vision.md` … `06-rediseno-visual.md` (REQ-01…REQ-12, NFR-01…NFR-10, D-01…D-34), `docs/architecture/01-stack.md` (ADR-001/002/008/015), `docs/design/03-paginas-y-componentes.md`, `06-handoff-frontend.md`, `07-bento-glass.md` y el estado real de la rama `feat/bento-glass-redesign`.

---

## 0. Qué es y qué no es este documento

Define el **qué** de una refactorización interna: aplicar *Presentational and Container Components* y optimizar estilos **sin cambiar el producto**. No define el cómo: los nombres definitivos, la ubicación exacta, el mecanismo de refuerzo en ESLint y los valores de clase los fijan `arquitecto`, `diseno` y `frontend`; la verificación, `qa` y `revisor`.

**Precisión sobre "idéntico".** El HTML emitido **no** puede ser idéntico byte a byte: las cadenas de clases y el orden de atributos son precisamente lo que se refactoriza. El requisito real es:

| Dimensión | Exigencia |
|---|---|
| Texto visible y microcopy | Idéntico carácter por carácter |
| Estructura semántica (landmarks, encabezados, listas, enlaces, formulario) | Idéntica |
| `title`, `description`, canonical, OG, JSON-LD, `lang`, `noindex` | Idénticos |
| Rutas, slugs, destinos y orden de navegación | Idénticos |
| Diseño percibido (9 rutas × 2 temas) | 0 regresiones |
| Presupuestos medidos (JS/CSS) | Iguales o mejores |
| Suite de pruebas | ≥ 235, sin `skip`/`only`, todas en verde |
| Atributos `class` / composición de utilidades | **Pueden** cambiar; es el objeto del trabajo |

**Nota de nomenclatura.** Este sitio **no hace *fetching***: el contenido es estático y tipado (`src/content/**`, ADR-008). Aquí "contenedor" significa *resolver datos, metadatos y estado para una página y decidir qué se renderiza*, no cargar datos remotos. Importar el patrón sin ese matiz produciría contenedores vacíos o `useEffect` innecesarios, que este documento prohíbe.

---

## 1. Problema

El rediseño Bento + glass se implementó sobre las páginas existentes, no sobre una capa de componentes de sección: cada página creció en JSX y en cadenas de utilidades. El resultado funciona (CI verde, 235 tests, Lighthouse 1.00 declarado), pero concentra cinco problemas verificables en el árbol actual.

### 1.1 Evidencia medida en `feat/bento-glass-redesign`

| # | Síntoma | Evidencia (archivo · tamaño · qué contiene) | Consecuencia |
|---|---|---|---|
| P1 | **Página = datos + estado + presentación** | `pages/home/HomePage.tsx` (222 L): importa `profile`, `projects`, `site`, `route-meta`, calcula destacados, construye el JSON-LD `Person` y compone 4 secciones con ~70 utilidades. `pages/contact/ContactPage.tsx` (614 L): máquina de estados (`idle/submitting/success/error`), 4 `useEffect`, 10 `useRef`, validación, envío, foco, anuncios y el formulario completo. `pages/projects/ProjectsPage.tsx` (96 L): `useState` + `useMemo` + filtros + tarjetas. `pages/project-detail/ProjectDetailPage.tsx` (131 L): resolución de slug, prev/next y prosa. | No se puede probar ni revisar la presentación sin montar datos, router y contrato; un cambio de copy obliga a abrir archivos con lógica. |
| P2 | **Cadenas de clases repetidas** | H1 de página idéntico en **7 archivos**; *eyebrow* monoespaciado en **10 usos / 9 archivos**; clase de campo de formulario en **5 usos** con `w-full` duplicado dentro de la misma cadena; mensaje de error en **6 usos**; superficie de tarjeta en **7 usos / 5 archivos**; espaciado de sección `my-auto py-12 sm:py-16` **4 veces** en `HomePage`; píldora de disponibilidad **2 veces** completa en `HomePage`; enlace de CV con subrayado **2 veces** en `HomePage`. | Cada ajuste visual exige editar N archivos; la omisión de uno produce **deriva visual** (ya ocurre: badges `px-2.5/py-1`, `px-3/py-1` y `text-[11px]` para el mismo concepto). |
| P3 | **CSS con reglas muertas o duplicadas** | `src/styles/base.css` (457 L): `.glass-surface` con 4 bloques de *fallback* y override de impresión, **0 usos en TSX**; regla `input[aria-invalid]` declarada **dos veces** (dentro de `@layer base` y fuera de capa al final); reset de tokens de `@media print` repetido en `:root` y `[data-theme="dark"]`; `.item-menu` con `padding: auto` (declaración inválida); `.lift { transition: all }` (anima todas las propiedades). | Peso y complejidad sin beneficio; riesgo de que una regla muerta "resucite" con un cambio futuro. |
| P4 | **Duplicación de mapeos de presentación** | `typeLabel` existe en `ProjectCard.tsx` (`Académico`) y en `ProjectDetailPage.tsx` (`Proyecto académico`); etiquetas de campo en `ContactPage.tsx` conviven con el microcopy de error por campo. | Dos verdades para el mismo concepto; al refactorizar se corre el riesgo de **unificar textos distintos** (prohibido: sería cambio de contenido). |
| P5 | **Red de seguridad acoplada a la página** | `ContactPage.a11y.test.tsx` monta la página entera (estado, router, contrato); `ProjectCard.test.tsx` prueba un componente que hoy conoce `@/content/types` y `formatYear`; no hay pruebas de secciones (hero, Bento, tarjeta de servicio). | Un refactor de presentación solo puede validarse "a ciegas" contra la página; no se puede probar una sección con props. |

### 1.2 Por qué ahora

El MVP está cerrado y la línea base está medida y documentada: **235 tests**, **9 rutas**, **106,92 KB gzip** de JS inicial (D-34), **6,6 KB gzip** de CSS, Lighthouse 1.00 declarado y `noindex` por contenido provisional. No hay usuarios en producción. Es el momento de menor riesgo para tocar estructura interna; hacerlo después de publicar multiplicaría el coste de verificación.

### 1.3 Qué **no** es el problema

No es "el sitio está mal": es correcto y medible. El problema es de **coste de cambio y de prueba**, no de comportamiento. Cualquier criterio de este documento que exija mejorar el diseño, cambiar textos o añadir funcionalidad está fuera de alcance por definición (§4).

---

## 2. Objetivo y resultado esperado

### 2.1 Objetivo

1. **Un contenedor por página** que resuelva metadatos, selección de datos, estado y composición, con **cero JSX de presentación**.
2. **Componentes presentacionales por sección** que reciban props tipadas y no conozcan `@/content/**`, la API ni el estado de la aplicación.
3. **Primitivas de estilo** que eliminen la duplicación del §1.1-P2 sin introducir valores nuevos ni cambiar el diseño.
4. **CSS más pequeño y sin reglas muertas**, con el mismo resultado visual.
5. **Comportamiento equivalente**: mismo contenido, mismas rutas, mismos contratos, mismos metadatos, mismo diseño, mismos presupuestos y **≥ 235 tests**.

### 2.2 Resultado esperado (observable)

| Hoy | Después |
|---|---|
| Cambiar el copy del bloque de contacto final exige abrir `HomePage.tsx`, que también calcula destacados y JSON-LD | Se edita **un** archivo presentacional; el contenedor no se toca |
| Probar una sección requiere montar la página con router y contenido | Se prueba con props, sin router ni `@/content` |
| Cambiar el estilo de todos los H1 exige 7 ediciones | Se cambia **1** primitiva |
| `ContactPage.tsx` = 614 líneas | Contenedor pequeño (lógica y máquina de estados) + formulario y bloques de estado presentacionales |
| Deriva de píldoras y badges entre rutas | Una primitiva con variantes y medidas únicas |
| `.glass-surface` y duplicados en `base.css` | CSS sin reglas sin uso ni declaraciones duplicadas |

---

## 3. Alcance concreto

### 3.1 Regla de separación (contrato interno)

| Rol | Puede | No puede |
|---|---|---|
| **Contenedor** (`src/pages/<ruta>/…`) | Importar `@/content/**`, `@/lib/**`, `react-router`, hooks de estado, `Seo`/`JsonLd`, componentes presentacionales | Contener `className`, elementos HTML de presentación o utilidades de estilo |
| **Presentacional de sección** (`src/components/sections/**`) | Recibir props tipadas, componer primitivas `ui/`, usar `class` estáticas | Importar módulos de datos (`@/content/profile`, `projects`, `services`, `site`, `route-meta`, `privacy`), `@/lib/contact-client`, `@/lib/contact-validation`, `@/lib/theme`, `import.meta.env`; usar `useState`/`useEffect`/`useRef` |
| **Primitiva UI** (`src/components/ui/**`) | Props de variante, `children`, `className` opcional | Conocer rutas, contenido o API |
| **Infraestructura** (`components/seo`, `components/layout`) | `Seo`/`JsonLd` (head) y cabecera/pie con su estado de UI | Ser importados por presentacionales de sección |

**Permitido explícitamente:** `import type` de `@/content/types` (solo tipos) y helpers puros de formato (`@/lib/format`). Si se quiere pureza total, el formateo se hace en el contenedor; **decisión del arquitecto**, no requisito de producto.

**Proporcionalidad:** no toda tarjeta se convierte en contenedor. Los contenedores son **por página** (7), no por sección. Los presentacionales se crean donde hay reutilización real o donde la sección supera ~40 líneas de JSX; no se fragmenta por fragmentar.

### 3.2 Inventario actual (páginas y componentes)

| Archivo | Líneas | Datos/estado que mezcla |
|---|---:|---|
| `src/pages/home/HomePage.tsx` | 222 | `profile`, `sortedProjects`, `site`, `route-meta`, JSON-LD, 4 secciones |
| `src/pages/projects/ProjectsPage.tsx` | 96 | `useState` filtro, `useMemo`, `sortedProjects` |
| `src/pages/project-detail/ProjectDetailPage.tsx` | 131 | `useParams`, `getProjectBySlug`, prev/next, `site`, `formatYear` |
| `src/pages/services/ServicesPage.tsx` | 109 | `services`, `route-meta`, tarjeta de servicio inline |
| `src/pages/about/AboutPage.tsx` | 112 | `profile`, `site`, 3 paneles + retrato |
| `src/pages/contact/ContactPage.tsx` | 614 | estado, efectos, refs, validación, envío, formulario, aside |
| `src/pages/privacy/PrivacyPage.tsx` | 63 | `privacyPolicy`, `formatDate` |
| `src/pages/contact-thanks/ThanksPage.tsx` | 33 | `site` (solo nombre en `title`) |
| `src/pages/not-found/NotFoundPage.tsx` | 36 | `site` |
| `src/components/layout/Header.tsx` | 161 | `site.nav`, estado del diálogo, refs, 3 efectos |
| `src/components/layout/ThemeToggle.tsx` | 37 | `useSyncExternalStore`, `@/lib/theme` |
| `src/components/ui/ProjectCard.tsx` | 62 | `@/content/types`, `formatYear` |

### 3.3 Estructura propuesta (indicativa; la fija `arquitecto`)

```text
src/
├─ pages/
│  ├─ home/
│  │  └─ HomePageContainer.tsx        # contenedor: meta, destacados, JSON-LD, composición
│  ├─ projects/ProjectsPageContainer.tsx
│  ├─ project-detail/ProjectDetailPageContainer.tsx
│  ├─ services/ServicesPageContainer.tsx
│  ├─ about/AboutPageContainer.tsx
│  ├─ contact/ContactPageContainer.tsx
│  ├─ privacy/PrivacyPageContainer.tsx
│  ├─ contact-thanks/ThanksPage.tsx    # se queda como está (§3.7)
│  └─ not-found/NotFoundPage.tsx       # se queda como está (§3.7)
├─ components/
│  ├─ sections/
│  │  ├─ home/        HeroSection, ApproachSection, FeaturedProjectsSection, ContactCtaSection
│  │  ├─ projects/    ProjectsHeader, ProjectsFilterBar, ProjectsGrid, ProjectsEmptyState,
│  │  │              ProjectsConstructionNotice
│  │  ├─ project-detail/ ProjectBreadcrumb, ProjectDetailHeader, ProjectCaseStudy, ProjectPager
│  │  ├─ services/    ServicesHeader, ServiceCard
│  │  ├─ about/       AboutHeader, EducationPanel, SkillsPanel, ApproachPanel, CvCallToAction, PortraitSlot
│  │  ├─ contact/     ContactHeader, ContactForm, ContactSuccess, ContactErrorAlert,
│  │  │              ContactValidationSummary, ContactAside
│  │  └─ privacy/     PrivacyContent            # Should
│  └─ ui/             (primitivas, §3.5)
└─ content/           # SIN CAMBIOS
```

**Alternativa válida:** mantener el nombre actual (`HomePage.tsx`) como contenedor y no renombrar. Cuesta cero cambios en `routes.tsx` y en `ContactPage.a11y.test.tsx`, pero esconde el patrón. Decisión de `arquitecto`; **los criterios de §5 se verifican igual** en ambos casos.

**Restricción de build:** los contenedores deben seguir siendo el `default export` que consumen `src/routes.tsx` y `vite-react-ssg`; `HomePage` debe seguir importándose **de forma eager** (`entry`) para no alterar el LCP ni el code-splitting (ADR-015). No se introduce `lazy` nuevo.

### 3.4 Alcance por ruta y archivo

| Ruta | Contenedor (responsabilidad) | Presentacionales a crear | Prioridad | Pruebas afectadas |
|---|---|---|---|---|
| `/` | `HomePageContainer`: `getRouteMeta('/')`, `featured`/`list`, objeto `Person` del JSON-LD, `site.cvPath`, `profile` | `HeroSection` (hero 7/5 + ventana de código decorativa + píldora de disponibilidad + enlaces CV), `ApproachSection` (Bento numerado de `profile.approach`), `FeaturedProjectsSection` (cabecera + rejilla/estado vacío), `ContactCtaSection` | **Must** | Ninguna directa; verificación por HTML y visual |
| `/proyectos/` | `ProjectsPageContainer`: `useState` del filtro, opciones del select, `visible`, conteo, reinicio de filtro, aviso `< 2` | `ProjectsHeader`, `ProjectsFilterBar` (controlado: `value`, `onChange`, `options`, `count`), `ProjectsGrid`, `ProjectsEmptyState` (`onClear`), `ProjectsConstructionNotice` | **Must** | Ninguna; añadir pruebas de presentación es **Should** |
| `/proyectos/<slug>/` | `ProjectDetailPageContainer`: `useParams`, `getProjectBySlug`, prev/next, `path`, `description`, `sections`, fallback 404 | `ProjectBreadcrumb`, `ProjectDetailHeader` (meta, H1, píldoras, enlaces/`[PENDIENTE]`), `ProjectCaseStudy`, `ProjectPager` | **Must** | Ninguna |
| `/servicios/` | `ServicesPageContainer`: `services`, `getRouteMeta` | `ServicesHeader`, `ServiceCard` (incluye icono, incluye/no incluye, proceso, plazo, CTA) | **Must** | Ninguna |
| `/sobre-mi/` | `AboutPageContainer`: `profile`, `site` | `AboutHeader`/biografía, `EducationPanel`, `SkillsPanel`, `ApproachPanel`, `CvCallToAction`, `PortraitSlot` (`[PENDIENTE]`) | **Must** | Ninguna |
| `/contacto/` | `ContactPageContainer`: `useSearchParams`, estado del borrador/errores/estado/rate-limit, efectos de foco y anuncio, `handleSubmit`, `idempotencyKey`, refs | `ContactHeader`, `ContactForm` (controlado y con slots de error), `ContactField` (texto/select/textarea/checkbox), `ContactValidationSummary`, `ContactErrorAlert`, `ContactSuccess`, `ContactAside` | **Must** | `ContactPage.a11y.test.tsx` (import y árbol; aserción intacta) |
| `/privacidad/` | `PrivacyPageContainer`: `privacyPolicy`, `formatDate` | `PrivacyContent` | **Should** | Ninguna |
| `/contacto/gracias/` | No se separa: no resuelve datos ni estado, solo `site.name` para el `title` | — | **Won't** | Ninguna |
| `404` | No se separa: idem | — | **Won't** | Ninguna |
| Layout | `Header` puede separarse en `SiteHeaderContainer` + `DesktopNav` + `MobileMenu` + `HeaderBrand` (conservando `<dialog>`, foco y `aria-*`) | Opcional | **Should** | `ThemeToggle.test.tsx` no se toca si `ThemeToggle` conserva nombre y API |

### 3.5 Primitivas de estilo (deduplicación)

| Patrón duplicado (hoy) | Usos | Primitiva propuesta | Contrato |
|---|---:|---|---|
| H1 de página | 7 | `PageTitle` (`ui/PageTitle.tsx`) | `children`, `id?`; el H1 del hero de inicio es una variante, no otra primitiva |
| *Eyebrow* monoespaciado | 10 | `Eyebrow` | `children`; renderiza `<p>` |
| Superficie de tarjeta/panel | 7 | `Card` / `Panel` | `as?`, `padding?`, `children` |
| Píldora/badge | 3 variantes | `Pill` | `variant?: 'tech'` o `'status'`, `children` |
| Enlace de CV con subrayado | 2 | `CvLink` | `href`, `fileName`, `children?` |
| Campo de formulario | 5 | `Field` (label + control + ayuda + error) | `id`, `label`, `required`, `hint?`, `error?`, `children` (control) |
| Mensaje de error de campo | 6 | `FieldError` | `id`, `children`; conserva el `⚠` con `aria-hidden` |
| Botón secundario inline (no usa `ButtonLink`) | 3 | `Button` (acción) o variante de `ButtonLink` | `variant`, `onClick`, `disabled` |
| Botón primario con `lift` | 2 | reutilizar `ButtonLink`/`Button` | no duplicar la cadena |
| Espaciado de sección del inicio | 4 | `Section` (`ui/Section.tsx`) | `labelledBy`, `children` |

**Regla de oro de la deduplicación:** las cadenas de clase deben ser **literales estáticas** en el archivo de la primitiva. Tailwind 4 escanea el código fuente; una clase construida por concatenación o interpolación no se genera y el diseño se rompe. Las variantes se resuelven con `Record<Variant, string>` (como ya hace `ButtonLink`), nunca con plantillas dinámicas arbitrarias.

**Conservación obligatoria de textos distintos:** los mapeos duplicados del §1.1-P4 **no se unifican**. `ProjectCard` muestra "Académico" y el detalle "Proyecto académico"; ambas cadenas deben sobrevivir (variante o dos mapas). Igual con "Correo" (resumen de errores) y "Correo electrónico" (etiqueta).

### 3.6 Higiene de CSS (observaciones para `frontend`)

| Observación | Verificación previa | Efecto esperado |
|---|---|---|
| `.glass-surface`, sus 4 bloques de *fallback* y su override de impresión: **0 usos** en `.tsx` | `grep -R "glass-surface" src --include=*.tsx` | Eliminar (o justificar por escrito) sin cambio visual |
| Regla `input[aria-invalid='true']` declarada dos veces | `grep -n "aria-invalid" src/styles/base.css` | Una sola declaración, mismo resultado |
| Reset de tokens de `@media print` repetido para `:root` y `[data-theme='dark']` | Inspección de `base.css` §impresión | Selector único, mismo resultado |
| `.item-menu { padding: auto; border: var(--accent-primary) 4px solid }` | Uso en `Header` (enlace activo) | Declaración inválida eliminada; el estado activo conserva su píldora |
| `.lift { transition: all }` | Uso en tarjetas y botones | Acotar a las propiedades animadas (`transform`, `box-shadow`, `border-color`, `background-color`) sin cambiar duración ni curva |
| `w-full` duplicado en la clase de campo | `ContactPage` ×5 | Sin efecto visual |
| Valores arbitrarios (`text-[11px]`, `w-[calc(100%-2rem)]`, `bg-[var(--nav-bg)]`, `leading-[1.05]`) | `docs/design/07-bento-glass.md` §7.1 | Alinearlos **solo** si el resultado visual es idéntico; si exige token nuevo, fuera de alcance |

**Límite:** la optimización **no puede** modificar los 14 hex canónicos ni los derivados, ni introducir valores nuevos; cualquier token nuevo exige decisión de `diseno` y sale de este encargo.

### 3.7 Fuera de la separación (proporcionalidad explícita)

- **`/contacto/gracias/` y 404**: páginas estáticas sin datos propios. Separarlas añadiría dos archivos y un salto de indirección sin beneficio. Se mantienen.
- **`Seo` y `JsonLd`**: son infraestructura de `<head>` y ya reciben todo por props. No se convierten en "contenedores"; los contenedores son sus únicos consumidores.
- **`ThemeToggle`**: tiene estado global de tema, no de página. Se conserva su API y su test.
- **Formulario**: se extrae **presentación**, no lógica. La máquina de estados, la validación, el `Idempotency-Key`, `formElapsedMs`, el honeypot y los anuncios conservan su comportamiento exacto.

---

## 4. No-objetivos

| # | No se hace | Cómo se comprueba |
|---|---|---|
| N1 | **No se añaden rutas ni páginas** (siguen siendo 9 + 404) | `verify:build` gates 1–5; manifiesto de `src/routes.tsx` sin altas |
| N2 | **No cambia el contenido**: textos, microcopy, `[PENDIENTE]`, proyectos, servicios, política | `git diff` vacío en `src/content/**`; `content:check` con la misma salida |
| N3 | **No cambia la paleta, tipografía, radios, sombras ni espaciado** | Diff de `tokens.css`/`tokens.json` en color = 0; 0 hex fuera de `tokens.css` |
| N4 | **No hay rediseño visual ni "mejoras" de paso** | Comparación 9 rutas × 2 temas contra la rama base |
| N5 | **No se añaden dependencias** (ni de UI, ni de estado, ni de *visual regression*, ni de CSS-in-JS) | `package.json` y lockfile sin altas |
| N6 | **No se reescribe el formulario ni la API**: contrato, campos, códigos, honeypot, consentimiento intactos | Tests de contrato y `ContactPage.a11y` con las mismas aserciones |
| N7 | **No se cambia de framework, bundler ni de Tailwind**; no se migra a otro gestor de estilos | `package.json`, `vite.config.ts`, `tokens.css` (`@theme`) sin cambios de estrategia |
| N8 | **No se toca SEO, SSG, CSP, `.htaccess`, CI ni despliegue** | `verify:build` gates 6–9; sin cambios en `deploy/`, `.github/` |
| N9 | **No se convierte el sitio en una librería de componentes publicable** | Sin `index.ts` de paquete, sin storybook, sin exports públicos |
| N10 | **No se "aprovecha" para unificar textos distintos** (§3.5) | Revisión de `revisor` sobre los mapeos duplicados |

---

## 5. Criterios de aceptación

IDs `AC-ARQ-xx`. Todos observables por `qa`/`revisor` sin interpretación. Los cuantitativos se miden; los de comportamiento van en Gherkin.

### 5.1 Separación de responsabilidades

**AC-ARQ-01 · Contenedor por página**
```gherkin
Dado el árbol src/ tras la refactorización
Cuando reviso cada una de las 7 rutas con datos (inicio, proyectos, detalle, servicios, sobre mí, contacto, privacidad)
Entonces existe exactamente un archivo contenedor que resuelve metadatos y datos de esa ruta
Y ese archivo es el que importa src/routes.tsx (directa o indirectamente por re-export)
Y contiene como máximo una función de página exportada por defecto
```

**AC-ARQ-02 · Presentacionales puros**
```gherkin
Dado cualquier archivo de src/components/sections/**
Cuando reviso sus imports y su cuerpo
Entonces no importa @/content/profile, @/content/projects, @/content/services, @/content/site, @/content/route-meta ni @/content/privacy
Y no importa @/lib/contact-client, @/lib/contact-validation ni @/lib/theme
Y no usa import.meta.env
Y no usa useState, useEffect, useReducer ni useRef
Y todas sus props están tipadas y son la única fuente de sus datos
```

**AC-ARQ-03 · Contenedores sin presentación**
```gherkin
Dado cualquier archivo contenedor de src/pages/**
Cuando busco atributos className y elementos de marcado
Entonces el número de className en el archivo es 0
Y su JSX solo compone: fragmento, Seo, JsonLd y componentes presentacionales importados
Y no replica estructura de secciones, tarjetas, campos ni utilidades de estilo
```

**AC-ARQ-04 · Primitivas de estilo con literales estáticos**
```gherkin
Dado cualquier primitiva de src/components/ui/**
Cuando reviso cómo construye sus clases
Entonces cada cadena de clase es un literal estático o un valor de un Record<Variant, string>
Y no existe concatenación que componga nombres de utilidad de Tailwind en tiempo de ejecución
Y el número de archivos en src/ que contiene cada cadena del inventario §3.5 es exactamente 1
```

### 5.2 Equivalencia de producto

**AC-ARQ-05 · HTML semántico y texto idénticos**
```gherkin
Dado el HTML pre-renderizado de la rama base y el de la rama refactorizada
Cuando normalizo ambos documentos eliminando atributos class, order de atributos y espacios repetidos
Entonces el texto visible es idéntico carácter por carácter
Y la secuencia de elementos semánticos (header, main, footer, section, article, h1-h3, ul/ol/li, nav, form, label, input) es idéntica
Y los atributos aria-*, role, for, id de anclaje y lang son idénticos
Y el número de H1 por página sigue siendo 1
```

**AC-ARQ-06 · Metadatos, JSON-LD y rutas intactos**
```gherkin
Dado el artefacto de producción
Cuando comparo contra la línea base
Entonces cada ruta tiene el mismo title y description, canonical, og:*, twitter:*, lang="es-CO" y noindex donde correspondía
Y el JSON-LD Person del inicio es equivalente (mismos valores)
Y sitemap.xml contiene exactamente las mismas rutas y robots.txt no cambia
Y las 9 rutas + 404 responden como antes (404 real para URL inexistente)
Y npm run verify:build pasa sus 9 gates
```

**AC-ARQ-07 · Red de seguridad completa**
```gherkin
Cuando ejecuto npm run test
Entonces se ejecutan al menos 235 tests y todos pasan
Y no existe ningún .skip, .todo ni .only en la suite
Y ningún test ha sido eliminado
Y si un import o selector cambió, la aserción conductual es equivalente y el motivo está documentado
```

**AC-ARQ-08 · Pipeline y humo en verde**
```gherkin
Cuando ejecuto npm run ci
Entonces typecheck, lint, content:check, test, build, sitemap y verify:build terminan en verde
Cuando ejecuto npm run smoke contra el artefacto de preview
Entonces todas las comprobaciones pasan
```

### 5.3 Calidad percibida y presupuestos

**AC-ARQ-09 · Sin regresiones visuales**
```gherkin
Dado el artefacto servido
Cuando capturo las 9 rutas a 320, 768, 1024 y 1440 px en tema claro y oscuro
Entonces no hay diferencias de layout, color, tipografía, radios, espaciado ni estado (hover, foco, activo)
Y ninguna captura muestra texto cortado, solapado o scroll horizontal
Y el formulario, el menú móvil, el Bento y las tarjetas se ven idénticos
Y las capturas comparadas quedan archivadas en docs/qa/ con fecha y rutas
```

**AC-ARQ-10 · Lighthouse igual o mejor**
```gherkin
Dado el artefacto de la rama servido en el mismo entorno que la checklist de release
Cuando ejecuto Lighthouse móvil en las 9 rutas
Entonces accesibilidad, buenas prácticas y SEO son 1,00 en las rutas indexables
Y rendimiento no baja de la línea base (≥ 95)
Y LCP ≤ 2,5 s, INP < 200 ms y CLS ≤ 0,01
Y el informe queda archivado con comando, fecha y URL
```

**AC-ARQ-11 · Presupuesto de CSS**
```gherkin
Dado el artefacto de producción
Cuando mido el CSS total comprimido con gzip
Entonces es ≤ 6,6 KB (línea base de la rama)
Y no se ha añadido ninguna regla con selectores de color fuera de tokens.css
Y no existen reglas sin uso introducidas por el refactor
```

**AC-ARQ-12 · Presupuesto de JS sin dependencias nuevas**
```gherkin
Dado el artefacto de producción
Cuando sumo el gzip del JS referenciado por dist/index.html
Entonces es ≤ 107 KB en el inicio (gate duro 110 KB), sin superar la línea base de 106,92 KB salvo justificación medida
Y ninguna ruta supera 110 KB
Y package.json y el lockfile no tienen altas de dependencias
Y no se ha añadido ningún import dinámico nuevo ni cambiado el carácter eager del inicio
```

### 5.4 Higiene, accesibilidad y límites

**AC-ARQ-13 · Duplicación eliminada del inventario**
```gherkin
Dado el inventario de patrones duplicados de §3.5 (H1 ×7, eyebrow ×10, tarjeta ×7, campo ×5, error ×6, píldora ×3, CV ×2, botón secundario ×3, espaciado ×4)
Cuando busco cada cadena literal en src/
Entonces aparece exactamente una vez, en su primitiva
Y no queda ninguna copia en páginas ni en secciones
Y las variantes legítimas (H1 del hero, badges con distinta densidad) están modeladas como variante, no como copia
```

**AC-ARQ-14 · Accesibilidad intacta**
```gherkin
Dado el artefacto servido en las 9 rutas y 2 temas
Cuando ejecuto axe y navego solo con teclado
Entonces axe reporta 0 violaciones
Y el skip link sigue siendo el primer foco y lleva a #contenido
Y el foco visible (2 px, offset 2 px) se mantiene en todos los controles
Y el menú móvil conserva foco atrapado, Escape y retorno de foco
Y el formulario conserva label/for, aria-describedby, aria-invalid, anuncios role="alert"/"status" y foco al primer error
```

**AC-ARQ-15 · CSP y estilos sin inline**
```gherkin
Dado el artefacto dist/
Entonces no existe ningún atributo style en línea ni bloque <style> añadido
Y dist/.htaccess mantiene style-src 'self' y script-src con hashes SHA-256
Y verify:build confirma que no falta ningún hash
```

**AC-ARQ-16 · Fronteras y archivos intocables**
```gherkin
Dado el diff de la rama refactorizada
Entonces no hay cambios en src/content/**, src/lib/**, shared/**, api/**, db/**, deploy/**, .github ni package.json
Y ningún archivo presentacional importa api/** ni db/**
Y no se ha creado ninguna dependencia circular nueva entre páginas y componentes
```

**AC-ARQ-17 · Documentación de la estructura viva**
```gherkin
Dado el cierre del encargo
Entonces existe un inventario de contenedores y presentacionales (con su ruta y responsabilidad) registrado por el dueño correspondiente
Y docs/requirements/04-trazabilidad.md refleja los criterios AC-ARQ-01…17
Y las decisiones de nomenclatura y ubicación quedan registradas en 05-preguntas.md
Y el PR documenta los tests cuyo import o selector cambió
```

---

## 6. Métricas de éxito

Sin analítica (D-04) y sin objetivos de tráfico (D-12): todas las métricas son de calidad verificable.

| ID | Métrica | Línea base (real) | Objetivo | Método | Responsable |
|---|---|---|---|---|---|
| M-ARQ-01 | Cadenas de clase duplicadas del inventario §3.5 | H1 ×7 · eyebrow ×10 · tarjeta ×7 · píldora ×3 · CV ×2 · campo ×5 · error ×6 · botón secundario ×3 · sección ×4 | **0 copias**: 1 aparición por primitiva | `grep` de cada literal sobre `src/` | `frontend` + `revisor` |
| M-ARQ-02 | Tamaño del contenedor de contacto | `ContactPage.tsx` 614 L | Contenedor sin `className` y con solo lógica; el JSX vive en `sections/contact/**` | Inspección + `wc -l` | `revisor` |
| M-ARQ-03 | Pureza presentacional | No medible hoy (no existen) | 0 imports prohibidos, 0 hooks de estado en `sections/**` | `grep` de imports y hooks + regla ESLint existente (`no-restricted-imports`) si `frontend` la amplía | `revisor` |
| M-ARQ-04 | Reutilización de primitivas | 0 primitivas de título/tarjeta/campo | Las 9 primitivas de §3.5 existen y son las únicas que definen sus cadenas | `grep` + revisión | `frontend` |
| M-ARQ-05 | Tiempo de cambio de una sección | No medido; bloque de contacto final dentro de un archivo de 222 L con lógica | Cambiar el copy de ese bloque toca **1** archivo presentacional y **0** líneas de lógica; prueba documentada | Prueba práctica registrada en el PR | `lead` |
| M-ARQ-06 | CSS total (gzip) | **6,6 KB** | ≤ 6,6 KB; aspiración ≤ 6,3 KB sin cambio visual | Medición de `dist/assets/*.css` | `frontend` + `qa` |
| M-ARQ-07 | JS inicial (gzip, inicio) | **106,92 KB** (D-34) | ≤ 107 KB blando; 110 KB duro | Medición de `dist/` según D-34 | `qa` |
| M-ARQ-08 | Red de seguridad | **235 tests** | ≥ 235, 0 `skip`/`only` | `npm run test` | `lead` + `qa` |
| M-ARQ-09 | Regresiones visuales | n/a (base = rama actual) | 0 en 9 rutas × 2 temas, 4 anchos | Capturas comparadas archivadas en `docs/qa/` | `qa` |

**Nota:** no se fija un porcentaje de "reducción de duplicación" porque la única cifra honesta es la del inventario contado (M-ARQ-01): el objetivo es 0 copias, no un porcentaje inventado. Tampoco se promete una ganancia de rendimiento: el peso lo domina el framework (ADR-015), y el objetivo es **no empeorarlo**.

---

## 7. Riesgos y supuestos

### 7.1 Riesgos

| ID | Riesgo | Prob. | Impacto | Mitigación | Responsable |
|---|---|---|---|---|---|
| R-ARQ-01 | **Sobre-abstracción**: fragmentar en decenas de archivos de 10 líneas y props triviales | Media | Medio | Contenedores por página, secciones solo donde hay reutilización o > ~40 L de JSX; revisión de `revisor` con criterio de proporcionalidad | `frontend` + `revisor` |
| R-ARQ-02 | **Props pasamanos**: contenedor → sección → primitiva con 8 props derivadas | Media | Medio | Pasar el objeto de dominio ya resuelto (p. ej. `project`, `service`) o agrupar props; máximo un nivel de indirección entre contenedor y primitiva | `arquitecto` |
| R-ARQ-03 | **Deriva visual** por reescribir cadenas de clases "a mano" | Alta | Alto | Primitivas con literales copiados; capturas 9×2 antes/después; AC-ARQ-09 | `frontend` + `qa` |
| R-ARQ-04 | **Clases dinámicas no generadas**: extraer clases a plantillas que Tailwind no escanea y perder estilos | Media | Alto | `Record<Variant, string>` con literales; prohibido concatenar utilidades; verificación visual | `frontend` |
| R-ARQ-05 | **Cambios locales del autor sin comitear** en `src/pages/home/HomePage.tsx`, `src/components/ui/ProjectCard.tsx`, `src/styles/base.css`, `src/content/profile.ts` y `src/content/projects/proyecto-academico-2.ts` | **Alta** | **Alto** | El `lead` resuelve el WIP (commit o stash) **antes** de empezar; tres de esos cinco archivos están en el alcance de este encargo y un `git checkout` los perdería | `lead` |
| R-ARQ-06 | **Tests acoplados a estructura**: imports y selectores de `ContactPage.a11y.test`, `ProjectCard.test`, `ThemeToggle.test` | Alta | Medio | Conservar nombres y API de `ProjectCard`/`ThemeToggle`; ajustar imports/selectores conservando aserciones; total ≥ 235 (D-RV-10) | `frontend` + `qa` |
| R-ARQ-07 | **Pérdida silenciosa de texto** al unificar mapeos duplicados (§1.1-P4) | Media | Alto | AC-ARQ-05 (diff de texto normalizado) + revisión específica de `typeLabel`, `labelFor` y `requiredMessage` | `revisor` |
| R-ARQ-08 | **Cambio de code-splitting**: mover componentes entre `pages/` y `components/` altera chunks y el inicio deja de ser eager | Media | Medio | Mantener el import eager del inicio; no añadir `lazy`; medir JS por ruta (AC-ARQ-12) | `frontend` + `qa` |
| R-ARQ-09 | **Optimizar CSS y romper impresión o estados** (`.lift`, `.control`, reset de tokens) | Media | Medio | Cambios de CSS acotados y justificados; verificar `@media print`, `prefers-reduced-motion`, `forced-colors` | `frontend` + `qa` |
| R-ARQ-10 | **Regresión de accesibilidad** al mover refs, ids y `aria-describedby` del formulario | Media | Alto | AC-ARQ-14; el `id` de cada campo y sus `aria-*` viajan como props explícitas, no se regeneran | `frontend` + `qa` |
| R-ARQ-11 | **Eliminar CSS "muerto" que el autor está usando en local** (`.item-menu` aparece en el WIP de `base.css`) | Media | Medio | Resolver el WIP antes (R-ARQ-05); eliminar solo lo verificado con `grep` y aprobado por `revisor` | `lead` + `frontend` |
| R-ARQ-12 | **Deriva documental**: `03-paginas-y-componentes.md` y `07-bento-glass.md` describen una sección de servicios 2×2 en el inicio que **no existe** en la implementación actual (el inicio tiene 4 secciones: hero, experiencia, proyectos, contacto) | Media | Bajo | El refactor **no** añade esa sección (sería contenido nuevo); se registra la discrepancia para que `diseno` la resuelva | `producto` + `diseno` |

### 7.2 Supuestos

| ID | Supuesto | Si es falso |
|---|---|---|
| S-ARQ-01 | La línea base declarada es la real de la rama: 235 tests, 9 rutas, 106,92 KB JS, 6,6 KB CSS | Se re-mide antes de comparar; ninguna cifra se da por buena sin medir (D-21) |
| S-ARQ-02 | El contenido no cambiará durante el refactor y los `[PENDIENTE]` permanecen | Cualquier cambio de texto entra por `producto` y `content:check`, no por este encargo |
| S-ARQ-03 | El autor/`lead` resuelve el WIP local antes de iniciar | Se detiene la ejecución y se escala: trabajar encima arriesga perder trabajo del autor |
| S-ARQ-04 | La nomenclatura y ubicación finales las fija `arquitecto`; §3.3 es indicativa | Los criterios de §5 se verifican igual con otro naming |
| S-ARQ-05 | Los nombres públicos `ProjectCard` y `ThemeToggle` y sus props se conservan | Si cambian, se actualizan los tests conservando aserciones y se documenta |
| S-ARQ-06 | No se incorpora herramienta de *visual regression* al repositorio (prohibido añadir dependencias) | La comparación se hace con capturas manuales archivadas en `docs/qa/` |
| S-ARQ-07 | `Header` y `ThemeToggle` son layout, no páginas; separarlos es **Should** y no bloquea la entrega | Si se separan, conservan `<dialog>`, foco, `aria-*` y tests |
| S-ARQ-08 | La optimización de CSS se limita a lo verificable en `base.css`/`tokens.css` sin tokens nuevos | Un token nuevo exige decisión de `diseno` y queda fuera de este encargo |
| S-ARQ-09 | El build SSG tolera la nueva estructura sin cambios en `vite.config.ts` | Si exigiera configuración nueva, se detiene y se decide con `arquitecto` |
| S-ARQ-10 | `npm run smoke` puede ejecutarse contra el artefacto de la rama | Se documenta como "no verificable" con motivo, sin firmar el gate |

---

## 8. Trazabilidad criterio → archivo/componente → verificación

| Criterio | Archivo / componente | Verificación prevista | Evidencia |
|---|---|---|---|
| AC-ARQ-01 | `src/pages/*/*Container.tsx`, `src/routes.tsx` | Inspección: 7 contenedores, default export | `grep` + revisión de `revisor` |
| AC-ARQ-02 | `src/components/sections/**` | Búsqueda de imports prohibidos y de hooks de estado | `grep -R` de `useState`, `useEffect` y `@/content` en `src/components/sections` |
| AC-ARQ-03 | Contenedores de `src/pages/**` | `grep -c "className="` por archivo = 0 | `grep` + revisión |
| AC-ARQ-04 | `src/components/ui/**` | Inspección de construcción de clases; 1 aparición por literal | `grep` de literales del inventario |
| AC-ARQ-05 | 9 rutas pre-renderizadas | Diff de DOM normalizado sin `class` | Script/comparación manual archivada |
| AC-ARQ-06 | `dist/`, `sitemap.xml`, `robots.txt` | Comparación de `<head>`, JSON-LD y manifiesto | `npm run verify:build`, `serve:dist` |
| AC-ARQ-07 | Suite completa | Ejecución y conteo | `npm run test` (log) |
| AC-ARQ-08 | Pipeline | Ejecución completa | `npm run ci`, `npm run smoke` (log) |
| AC-ARQ-09 | 9 rutas × 2 temas × 4 anchos | Comparación de capturas | `docs/qa/` |
| AC-ARQ-10 | 9 rutas | Lighthouse móvil | Informe archivado en `docs/qa/` |
| AC-ARQ-11 | `dist/assets/*.css` | Medición gzip | Log de medición |
| AC-ARQ-12 | `dist/index.html` + chunks | Suma gzip por ruta; diff de `package.json` | Medición D-34 + diff |
| AC-ARQ-13 | Primitivas de §3.5 | `grep` de cada literal | Log de `grep` |
| AC-ARQ-14 | `Header`, `ContactForm`, `main#contenido` | axe + teclado + focus | `docs/qa/` (9×2) |
| AC-ARQ-15 | `dist/`, `deploy/.htaccess` | Gates 8–9 | `npm run verify:build` |
| AC-ARQ-16 | `src/content`, `src/lib`, `api`, `shared`, `deploy`, `.github` | Diff vacío | `git diff` |
| AC-ARQ-17 | `docs/requirements/04`, `05`, inventario | Revisión documental | `lead` + `producto` |

---

## 9. Preguntas al `lead` (no bloqueantes, con opción recomendada)

Se resuelven como supuesto si no hay respuesta (§7.2). No cambian el alcance funcional.

| ID | Pregunta | Impacto | Opción recomendada |
|---|---|---|---|
| P-ARQ-01 | ¿Se renombran las páginas a `<Page>Container.tsx` o se mantiene el nombre actual como contenedor? | Renombrar toca `routes.tsx` (9 imports) y `ContactPage.a11y.test.tsx`; mantener oculta el patrón | **Renombrar**: el patrón se vuelve visible y evita que futuras secciones vuelvan a mezclarse; el cambio es mecánico y cubierto por tests |
| P-ARQ-02 | ¿Dónde viven los presentacionales: `src/components/sections/<page>/` o colocados en `src/pages/<page>/sections/`? | Descubribilidad y reutilización del Bento entre inicio y sobre mí | **`src/components/sections/**`**: expresa lenguaje visual compartido y deja `pages/` como capa de datos |
| P-ARQ-03 | ¿Se autoriza eliminar `.glass-surface` (0 usos) y demás CSS muerto detectado? | Peso y claridad; riesgo de borrar trabajo en curso | **Sí**, tras resolver el WIP del autor (R-ARQ-05) y con `grep` de verificación |
| P-ARQ-04 | ¿Entra la separación de `Header` (contenedor de layout + nav + menú) en este encargo? | Añade superficie de riesgo en la cabecera (foco, `<dialog>`, sticky) | **Should**, después de las 6 páginas y solo si el presupuesto de tiempo lo permite |
| P-ARQ-05 | ¿El `lead` comitea o hace *stash* del WIP del autor antes de empezar? | Tres archivos del WIP están en el alcance; sin resolverlo hay riesgo de pérdida | **Sí, obligatorio**: commit del autor o *stash* documentado antes del primer cambio |
| P-ARQ-06 | ¿Se amplía la regla ESLint `no-restricted-imports` para impedir imports de contenido en `components/sections/**`? | Convierte AC-ARQ-02 en gate automático en lugar de revisión manual | **Sí, si no añade dependencias**: solo configuración de una regla existente |
| P-ARQ-07 | ¿La medición de CSS de referencia es 6,6 KB (rama actual) y no 6,3 KB (M-RV-08)? | Umbral del gate | **Sí, 6,6 KB**; se re-mide al inicio y se registra la cifra usada |

---

## 10. Verificación de este documento

| Qué | Cómo | Responsable |
|---|---|---|
| No añade alcance funcional | Contraste con `02-alcance.md`: no crea REQ ni US nuevos | `producto` |
| No exige contenido nuevo | §3 y §4 revisados contra `src/content/**` | `producto` + `revisor` |
| Cifras reales | 235 tests, 9 rutas, 106,92 KB JS, 6,6 KB CSS, 222/614/161 L, y los conteos del inventario §3.5 (7, 10, 7, 3, 2, 5, 6, 3, 4 usos) | `producto` (grep sobre la rama) |
| Criterios ejecutables | `qa` recorre AC-ARQ-01…17 y marca ✅/❌ con evidencia | `qa` |
| Decisiones registradas | `lead` traslada §9 a `05-preguntas.md` al aprobar | `lead` |
| Deriva documental señalada | R-ARQ-12 (servicios 2×2 en inicio) trasladada a `diseno` | `producto` |
