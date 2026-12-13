# 06 · Handoff para `frontend`

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.2 · **Fecha:** 2026-12-13
**Autor:** `diseno` · **Estado:** vigente (alineado con la implementación de `feat/bento-glass-redesign`)
**Para:** `frontend` (implementación), `revisor` (criterios de rechazo), `qa` (verificación visual).
**Vinculante:** `docs/design/tokens.json` v1.2.0 + `01-sistema-visual.md` v2.0 + `07-bento-glass.md` (detalle del rediseño). Los valores salen de ahí; este documento explica cómo llevarlos al código sin inventar.

> **Revisión 1.1 (2026-12-13).** Sincronización documental con la implementación cerrada. Cambian cifras y estados, no decisiones de diseño: (1) presupuesto de JS inicial **110 KB gzip por ruta** (ADR-015) con la medición real de 105,5 KB; (2) estado de éxito que conserva la cabecera y el `<h1>`; (3) una sola región `alert` activa; (4) honeypot fuera de pantalla (nunca `display:none`); (5) cambio de tema sin transición de color; (6) anuncio y foco al cambiar de ruta. El detalle verificable está en §16.
>
> **Revisión 1.2 (2026-12-13) — cierre de la deriva con el rediseño.** Se actualizan solo los valores y listas que el rediseño dejó obsoletos, sin cambiar la estructura del handoff: (1) radios `--radius-control|card|card-lg` y sombras `--shadow-control|elevated` en el `@theme`; (2) contenedor de 1024 px (`max-w-5xl`); (3) `backdrop-blur` deja de estar prohibido **en `.glass-surface` / `.glass-pill`** y sigue prohibido en cualquier otro elemento; (4) las utilidades permitidas son `rounded-control|card|card-lg|full|sm` y `shadow-control|elevated`. Detalle visual en `07` §2 y §7.1.

---

## 1. Qué recibes y qué no

| Recibes | No recibes (y no debes esperar) |
|---|---|
| Tokens en JSON con nombres y valores finales | Componentes React implementados |
| Tipografía, escala, espaciado, radios, sombras, z-index, movimiento, breakpoints | CSS de componentes o utilidades propias más allá de las listadas |
| Especificación de las 9 pantallas con jerarquía, responsive y estados | Textos de negocio definitivos (marcados `[PENDIENTE]`) |
| Inventario de componentes con variantes y estados | Iconos como archivos (se dibujan inline según §8 de `01-sistema-visual.md`) |
| Microcopy completo del formulario por código de error | Decisión sobre el proveedor del API (ya definido en `03-contratos-api.md`) |

**Autoridad en caso de conflicto:** `tokens.json` para valores → `docs/architecture/*` para contratos y estructura → `05-accesibilidad.md` para criterios de aceptación → este documento para el cómo.

---

## 2. Archivos a crear (y nada más)

| Archivo | Contenido permitido |
|---|---|
| `src/styles/tokens.css` | Las 14 variables canónicas, los 4 derivados, `@theme` de Tailwind, tipografía, espaciado heredado, radios, sombras, z-index, breakpoints. **Único lugar del proyecto con hex.** |
| `src/styles/base.css` | Reset mínimo, `body`, `::selection`, `:focus-visible`, enlaces, regla global de `prefers-reduced-motion`, `.skip-link`, `.container-page`, `.prose`, `.ui-transition` |
| `src/styles/print.css` | Reglas de `@media print` de §13 de `01-sistema-visual.md` |
| `public/theme-init.js` | Arranque de tema (~0,4 KB, sin dependencias) |
| `public/fonts/inter-latin.woff2` | Fuente variable subset latin (archivo único, ~47 KB) |
| `public/favicon.svg`, `public/apple-touch-icon.png`, `public/site.webmanifest` | Identidad mínima (P-13) |

Prohibido crear: `tailwind.config.js` (Tailwind 4 es CSS-first), archivos de tema por componente, `@import` de fuentes, hojas de estilo por pantalla y cualquier `style={}` con color.

---

## 3. De `tokens.json` a variables CSS

Bloque canónico, copiado literal de `tokens.json` (no reinterpretar; los derivados están justificados en §3.2 de `01-sistema-visual.md`):

```css
:root {
  --bg-primary: #FFFFFF;
  --bg-surface: #F8F9FA;
  --border-subtle: #E4E4E7;

  --accent-primary: #880000;
  --accent-hover: #660000;
  --accent-text: #880000;

  --text-primary: #000000;
  --text-secondary: #52525B;

  --accent-on-strong: #FFFFFF;
  --border-strong: #8E8E93;
  --focus-ring: #880000;
  --overlay-scrim: rgba(0, 0, 0, 0.45);

  color-scheme: light;
}

[data-theme="dark"] {
  --bg-primary: #0A0A0A;
  --bg-surface: #141414;
  --border-subtle: #262626;

  --accent-primary: #880000;
  --accent-hover: #B30000;
  --accent-text: #FF4D4D;

  --text-primary: #FFFFFF;
  --text-secondary: #A3A3A3;

  --accent-on-strong: #FFFFFF;
  --border-strong: #6B6B70;
  --focus-ring: #FF4D4D;
  --overlay-scrim: rgba(0, 0, 0, 0.65);

  color-scheme: dark;
}
```

Reglas duras:

1. **Ningún otro hex en el repositorio.** `revisor` lo verifica con búsqueda literal.
2. Los nombres canónicos no se renombran ni se envuelven en alias que confundan (nada de `--color-red`).
3. El tema se resuelve **solo** por `[data-theme]`. Prohibido `dark:` de Tailwind en componentes, `prefers-color-scheme` dentro de componentes y clases condicionales por tema.
4. Ningún componente recibe color por props.

---

## 4. Mapeo a Tailwind 4 (`@theme`)

Skeleton de referencia (solo el mapeo; el resto de `@theme` sale de `tokens.json`):

```css
@import "tailwindcss";

@theme {
  --color-canvas: var(--bg-primary);
  --color-surface: var(--bg-surface);
  --color-line: var(--border-subtle);
  --color-line-strong: var(--border-strong);
  --color-accent: var(--accent-primary);
  --color-accent-hover: var(--accent-hover);
  --color-accent-text: var(--accent-text);
  --color-on-accent: var(--accent-on-strong);
  --color-ink: var(--text-primary);
  --color-ink-muted: var(--text-secondary);
  --color-focus: var(--focus-ring);
  --color-scrim: var(--overlay-scrim);

  --font-sans: "Inter Variable", "Inter Fallback", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;

  --text-2xs: 0.75rem;
  --text-xs: clamp(0.8125rem, 0.795rem + 0.09vw, 0.875rem);
  --text-base: clamp(1rem, 0.98rem + 0.1vw, 1.0625rem);
  --text-lg: clamp(1.125rem, 1.08rem + 0.23vw, 1.25rem);
  --text-xl: clamp(1.25rem, 1.17rem + 0.4vw, 1.5rem);
  --text-2xl: clamp(1.375rem, 1.2rem + 0.87vw, 1.875rem);
  --text-3xl: clamp(1.625rem, 1.32rem + 1.5vw, 2.5rem);
  --text-4xl: clamp(2rem, 1.45rem + 2.7vw, 3.5rem);
  --text-5xl: clamp(2.25rem, 1.5rem + 3.6vw, 4rem);

  --radius-control: 0.75rem;
  --radius-card: 1rem;
  --radius-card-lg: 1.25rem;
  --radius-sm: 4px;
  --radius-full: 9999px;

  --breakpoint-xs: 22.5rem;
  --breakpoint-sm: 30rem;
  --breakpoint-md: 48rem;
  --breakpoint-lg: 64rem;
  --breakpoint-xl: 80rem;
  --breakpoint-2xl: 90rem;
  --breakpoint-3xl: 120rem;

  --container-page: 64rem;
  --container-narrow: 48rem;
  --container-form: 40rem;
  --container-prose: 68ch;
}
```

Notas:

- **Espaciado:** se conserva la escala dinámica de Tailwind (`--spacing: 0.25rem`), que coincide exactamente con la escala de 4 px de `tokens.json`. No se redefinen claves de espaciado y no se usan valores arbitrarios.
- **Radios:** los vigentes son `--radius-control` (12 px), `--radius-card` (16 px), `--radius-card-lg` (20 px), `--radius-sm` (4 px, solo checkbox y código en línea) y `--radius-full` (píldoras y cápsula). `--radius-xs/md/lg` (2/6/8 px) son legado y no se aplican a componentes nuevos (`07` §2.1).
- **Sombras:** `--shadow-control` y `--shadow-elevated` se declaran por tema con los valores de `tokens.json`; el valor crudo vive en `--elevation-control` / `--elevation-elevated` y se mapea con `@theme inline` (`07` §2.5). `--shadow-xs/sm/md` son legado y no se usan en componentes.
- **Contenedor:** `--container-page` vale **1024 px** (`max-w-5xl`), no 1200: es el contenedor de la implementación y sobre él se calcula el hero 7/5 (`07` §10.1).
- **Line-height:** no se ata al tamaño. Los roles tipográficos usan utilidades `leading-*` y `tracking-*` según la tabla §4.3 de `01-sistema-visual.md`.
- **Z-index:** `--z-*` no genera utilidades; se usa `class="z-sticky"` solo si se declara `--z-sticky` en `@theme` como `--z-index-sticky`. Alternativa aceptada: clases propias en `base.css` (`.z-header`, `.z-dialog`). Escoger una y documentarla.

### 4.1 Utilidades permitidas (lista cerrada)

| Grupo | Permitidas |
|---|---|
| Color | `bg-canvas`, `bg-surface`, `bg-accent`, `bg-accent-hover`, `bg-scrim`, `text-ink`, `text-ink-muted`, `text-accent-text`, `text-on-accent`, `border-line`, `border-line-strong`, `border-accent`, `border-accent-text`, `outline-focus`, `ring-focus` |
| Tipografía | `font-sans`, `font-mono`, `text-2xs`…`text-5xl`, `font-normal/medium/semibold/bold`, `leading-none/tight/snug/normal/relaxed`, `tracking-tighter/tight/snug/normal/wide`, `tabular-nums`, `text-balance`, `text-pretty` |
| Espaciado | `p-*`, `px-*`, `py-*`, `m-*`, `gap-*`, `space-y-*` con los pasos `0,1,2,3,4,5,6,8,10,12,16,20,24` |
| Layout | `max-w-page`, `max-w-narrow`, `max-w-form`, `max-w-prose`, `grid-cols-4/8/12`, `col-span-*`, `flex`, `items-*`, `justify-*`, `sticky`, `relative` |
| Radio/sombra | `rounded-control`, `rounded-card`, `rounded-card-lg`, `rounded-full`, `rounded-sm` (checkbox), `border`, `border-2`, `shadow-control`, `shadow-elevated` |

**Prohibido:** valores arbitrarios (`text-[15px]`, `p-[18px]`, `bg-[#880000]`, `w-[37%]`, `z-[9999]`), `dark:`, `!important`, `style={{}}` con color, `opacity-*` sobre texto atenuado, `filter` y `backdrop-blur` **fuera de `.glass-surface` / `.glass-pill`**. Los radios `rounded-xs/md/lg` y las sombras `shadow-xs/sm/md` son legado: no se usan en componentes nuevos (`01` §7, `07` §2.1–§2.2).

Si un diseño "necesita" un valor fuera de la lista, **es un defecto de la especificación**: se reporta a `diseno`, no se improvisa.

### 4.2 Clases propias permitidas (definidas una sola vez en `base.css`)

`.skip-link`, `.container-page`, `.prose`, `.ui-transition`, `.link-hover`, `.sr-only` (la de Tailwind sirve), `.focus-ring` (aplicada a `:focus-visible` global), `.glass-surface`, `.glass-pill`, `.hero-grid`, `.project-visual`, `.pulse-dot`, `.service-card`, `.lift`, `.control`, `.mobile-menu`, `.elevated`, `.scroll-locked`. Nada más. Las nuevas se definen una sola vez en `base.css` dentro de `@layer components` y se listan en `07` §7.1.

---

## 5. Estructura de componentes

Según `docs/architecture/01-stack.md` §5. Nombres y responsabilidades ya fijados; no se añaden carpetas nuevas.

```text
src/components/
├─ layout/   SkipLink, Header, Nav, MobileMenu, ThemeToggle, Footer
├─ ui/       Button, IconButton, InlineLink, Badge, Card, SectionHeading,
│            Figure, Alert, Field, FieldMessage, ErrorSummary, FormStatus,
│            EmptyState, AvailabilityNote, Icon
└─ seo/      buildHeadTags, JsonLd, OgTags
src/pages/
├─ home/           Hero, CraftProof, FeaturedProjects, ServicesSummary, ContactBlock
├─ projects/       ProjectList, ProjectFilters, ProjectCard, EmptyState (propio)
├─ project-detail/ CaseStudy, CaseStudySection, DecisionBlock, ProjectLinks, CaseStudyNav
├─ about/          Profile, Education, Skills, Approach
├─ services/       ServiceList, ServiceCard, ServiceProcess
├─ contact/        ContactForm, FieldGroup, ConsentField, HoneypotField, ContactAside
├─ contact-thanks/ Thanks
├─ privacy/        PrivacyPolicy
└─ not-found/      NotFound
```

### 5.1 API de componentes (nombres exactos, sin inventar variantes)

| Componente | Props | Valores permitidos |
|---|---|---|
| `Button` | `variant`, `size`, `as`, `iconEnd`, `loading`, `full` | `variant: primary \| secondary \| quiet`; `size: md \| lg`; `as: 'button' \| 'a'`; `loading` solo en `button` |
| `IconButton` | `label`, `icon`, `size` | icono 20 px, 44×44 fijo |
| `InlineLink` | `to`/`href`, `external`, `variant` | `variant: prose \| standalone` |
| `Badge` | `tone` | `tone: tech \| type \| status` |
| `Card` | `as`, `padding` | `as: 'article' \| 'div'`; `padding: default \| compact` |
| `SectionHeading` | `as` (`h2`/`h3`), `id`, `action` | `action` es un `InlineLink` opcional |
| `Alert` | `tone`, `title`, `children` | `tone: error \| info \| success` |
| `Field` | `type`, `name`, `label`, `hint`, `error`, `required` | `type: text \| email \| textarea \| select \| radios \| checkbox` |
| `Figure` | `src`, `srcSet`, `sizes`, `width`, `height`, `alt`, `ratio`, `caption` | `ratio: cover \| portrait \| screenshot \| square` |
| `ProjectFilters` | `types`, `technologies`, `value`, `onChange` | valores derivados del contenido; nunca hardcodeados |

Regla: **no** se crean props de estilo (`className` se acepta solo para layout, nunca para color o tipografía).

---

## 6. Reglas de color y de tema en el código

1. `tokens.css` es el único archivo con hex. Cualquier otro hex, rgba o nombre de color CSS (`red`, `white`) en un componente es un defecto bloqueante.
2. `--accent-primary` solo como `bg-accent` o `border-accent`. **Nunca** `text-accent` (en oscuro da 1,93:1). Para texto acentuado: `text-accent-text`.
3. `--border-subtle` solo en contenedores no interactivos (`border-line`). Todo control interactivo usa `border-line-strong`.
4. En el tema oscuro el borde y el texto de error usan `--accent-text` (se obtiene gratis si el componente usa `border-accent-text` + `text-accent-text` en lugar de `accent`).
5. Texto sobre relleno de acento: `text-on-accent`. Jamás `text-ink`.
6. El hover de enlaces **no** cambia de color: aplica `.ui-transition` y `hover:decoration-2 hover:underline-offset-[0.25em]`… como los valores arbitrarios están prohibidos, se define `.link-hover` en `base.css` con esos dos valores. Se admite esa clase propia adicional (excepción documentada).
7. El foco se resuelve **globalmente** en `base.css`:

```css
:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
```

**Sin `border-radius` en la regla de foco:** el `outline` sigue el radio propio del elemento (píldora, cápsula, tarjeta). Forzar un radio en el foco afeitaría la cápsula y las píldoras; es un rechazo (`07` §6.2). No se declara foco por componente salvo que el elemento tenga `overflow: hidden` (en ese caso, el anillo se dibuja en el contenedor padre) — y la cápsula de la cabecera **no** usa `overflow: hidden` precisamente para evitarlo.

---

## 7. Tema sin FOUC (`theme-init.js`)

### 7.1 Contrato del script

| Aspecto | Especificación |
|---|---|
| Ubicación | `public/theme-init.js`, servido desde `/theme-init.js` |
| Carga | `<head>`, **sin** `defer` ni `async`, después del `<link rel="stylesheet">`; una sola petición bloqueante de ~0,4 KB |
| Clave de almacenamiento | `theme` con valores `"light"` o `"dark"` |
| Destino | `document.documentElement.dataset.theme` |
| Sin dependencias | No importa nada, no usa `window.onload`, no toca el DOM del cuerpo |
| CSP | `theme-init.js` es externo y **no** añade hashes (ADR-013). El SSG emite **3 scripts inline** (estado de hidratación y datos de ruta) que `postbuild` autoriza con sus hashes SHA-256 en `script-src`; nunca `unsafe-inline`. `beasties` está desactivado: no hay `<style>` inline y `style-src 'self'` se cumple sin hashes de estilo |

### 7.2 Algoritmo (orden exacto)

1. `let stored = null; try { stored = localStorage.getItem('theme'); } catch { stored = null; }`
2. Validar: si `stored` no es exactamente `"light"` ni `"dark"`, tratarlo como ausente (no lanzar, no avisar).
3. Si no hay preferencia válida: `const dark = matchMedia('(prefers-color-scheme: dark)').matches;` → `"dark"` o `"light"`.
4. `document.documentElement.dataset.theme = theme;` **siempre** se escribe, incluso en claro, para que el CSS sea determinista.
5. No se escribe `style` en línea (evita problemas de CSP); `color-scheme` se resuelve en CSS con `:root` / `[data-theme="dark"]`.
6. Si algo falla (excepción de `localStorage`, `matchMedia` ausente), el script termina sin romper: el HTML queda en claro, que es la degradación declarada.

### 7.3 Toggle (`ThemeToggle`)

1. Estado inicial del componente: leer `document.documentElement.dataset.theme` **después de montar** (efecto), no durante el render, para no provocar desajuste de hidratación. El HTML prerenderizado lleva `aria-pressed="false"` y se sincroniza al hidratar.
2. Al activar: `next = actual === 'dark' ? 'light' : 'dark'`; escribir `dataset.theme`; guardar en `localStorage` dentro de `try/catch`; actualizar `aria-pressed` (`true` si el tema resultante es oscuro) y el `<meta name="theme-color">` activo.
3. No se mueve el foco, no se recarga, no se anuncia nada por `aria-live` (el propio estado del botón ya lo comunica).
4. El cambio es **instantáneo**: no hay transición de color global. Mientras se repinta, el documento lleva la clase temporal `theme-switching` que anula todas las transiciones (`transition: none !important` en `base.css`); se retira dos frames después. Un `transition-colors` de un control nunca interpola el color entre temas.
5. Nombre accesible constante "Tema oscuro"; el icono cambia (`moon` en claro como invitación, `sun` en oscuro) y es decorativo.
6. No se escucha `matchMedia` después de la elección del usuario: la preferencia guardada manda. Sin preferencia guardada, cada carga sigue al sistema (simplificación aceptada en MVP).
7. El `<meta name="theme-color">` se declara dos veces con `media` (claro/oscuro) y el script/toggle actualiza el valor del meta sin `media`; sin JS, los dos `media` cubren el caso.

### 7.4 Pruebas de "sin FOUC" (obligatorias antes de cerrar H1)

| Caso | Procedimiento | Resultado esperado |
|---|---|---|
| Sistema oscuro, sin preferencia | Vaciar `localStorage`, sistema en oscuro, recargar con caché vacía y grabación de pantalla | El primer frame pintado ya es oscuro; no aparece un destello blanco |
| Elección clara con sistema oscuro | Guardar `theme=light`, recargar | El primer frame es claro |
| Valor corrupto | Guardar `theme=blue`, recargar | Se aplica la preferencia del sistema, sin errores en consola |
| `localStorage` bloqueado | Navegación privada/iframe con almacenamiento restringido | Se aplica el sistema; no hay excepción no capturada |
| JS desactivado | Bloquear JavaScript | Sitio en claro, navegable, sin contenido oculto |
| Navegación interna | Cambiar de ruta 3 veces con cada tema | Sin parpadeo ni cambio de tema; el foco pasa a `main#contenido` y un `role="status"` anuncia "Página cargada: {h1}" |
| Cambio de tema con transiciones activas | Conmutar el tema con un control que tiene `transition-colors` | El color cambia en un solo frame (sin interpolación); la clase `theme-switching` se retira sin dejar transiciones pendientes |

Herramienta: DevTools → Rendering → "Paint flashing" + Performance → Screenshots; y grabación a 60 fps del primer segundo.

---

## 8. Formulario: cableado exacto

| Pieza | Implementación |
|---|---|
| Esquema | Importar `ContactRequestSchema` y `CONTACT_LIMITS` de `shared/contact-contract.ts`. **No** redefinir límites ni patrones |
| `maxlength` | Desde `CONTACT_LIMITS` (`name.max`, `email.max`, `message.max`) |
| Microcopy | Un archivo `src/pages/contact/messages.ts` con mapas `Record<FieldErrorCode, string>` por campo y `Record<ApiErrorCode, string>` global, copiados literalmente de `04-formulario-y-estados.md`. Se tipan con `satisfies` para que un código nuevo rompa el build |
| `Idempotency-Key` | `crypto.randomUUID()` al montar; se reutiliza en reintentos; se regenera solo al montar de nuevo |
| `formElapsedMs` | `Math.round(performance.now() - mountedAt)` en el envío |
| `policyVersion` | `<input type="hidden">` con `PrivacyPolicy.version` |
| Envío con JS | `fetch` a `VITE_API_BASE_URL + '/api/contact'`, `JSON`, cabecera `Idempotency-Key`, `AbortController` de 10 s |
| Sin JS | El `<form>` prerenderizado apunta al API con `application/x-www-form-urlencoded`; el `303` lleva a `/contacto/gracias/` |
| Mensajes | Se mapea por `code`; **nunca** se muestra `error.message` |
| Preselección | Leer `motivo`/`servicio` de `location.search`, validar contra el catálogo y limpiar la URL con `history.replaceState` |
| Honeypot | Contenedor fuera de pantalla (`position:absolute`, desplazado a la izquierda, 1×1, `overflow:hidden`), `aria-hidden="true"`, input `tabindex="-1"`, `autocomplete="off"`, `maxlength=100`. **Nunca** `display:none` ni `visibility:hidden` |
| Alertas | Una sola región `alert` activa: la alerta global (429/5xx/red/4xx de protocolo) y el resumen de campos **nunca** coexisten; si hay errores de campo, se muestra solo el resumen |
| Éxito | Se sustituye **solo el formulario** dentro de la página: la cabecera y el `<h1>` permanecen. El bloque de confirmación es `role="status"` y el foco va a su `<h2>` (`tabindex="-1"`) |

El detalle de estados, anuncios y microcopy está en `04-formulario-y-estados.md`; este documento solo fija el cómo técnico. Cualquier divergencia se resuelve a favor de `04`.

---

## 9. Contenido → UI (sin inventar campos)

| Pantalla | Campos usados | Regla |
|---|---|---|
| Inicio | `Profile.fullName`, `roles`, `valueProposition`, `photo`, `availability`, `cv`; `publishedProjects` | El H1 es `fullName`; la propuesta es la entradilla. Si falta un campo opcional, se omite el bloque, no se rellena |
| Proyectos | `title`, `summary`, `year`, `type`, `featured`, `technologies`, `links`, `cover` | `summary` ya viene ≤160: no se recorta en CSS |
| Caso de estudio | `caseStudy.*`, `evidence`, `updatedAt` | Las 5 secciones son fijas; `decisions` genera H3 |
| Sobre mí | `education`, `skills`, `availability`, `photo`, `links` | `skills` es `{area, items[]}` → H3 por área, `ul` por área |
| Servicios | `Service.*` | El CTA usa `ctaServiceId`; nunca un id escrito a mano |
| Contacto | `publicEmail`, `links.linkedin`, `cv`, `privacy.version` | El correo alternativo es el mismo `publicEmail` |
| Privacidad | `privacy.controller`, `sections`, `updatedAt`, `version` | Orden de secciones = orden del array |

Prohibido: duplicar textos en componentes, concatenar strings de negocio ("+ 3 años de experiencia"), calcular métricas o añadir fechas relativas ("hace 2 semanas") en el cliente.

---

## 10. Imágenes y tipografía: contrato de implementación

| Uso | `width`/`height` | `sizes` | `loading` | `fetchpriority` |
|---|---|---|---|---|
| Retrato de "Sobre mí" (único retrato del sitio) | 640×800 | `(min-width: 1024px) 280px, 240px` | `lazy` | — |
| Portada de caso (solo `/proyectos/<slug>/`) | 1280×720 | `(min-width: 1024px) 768px, 100vw` | `eager` | `high` (es el LCP de esa ruta) |
| Captura en caso | 1280×800 | `(min-width: 1024px) 768px, 100vw` | `lazy` | — |

- **El hero no lleva imagen**: su visual es CSS decorativo (`aria-hidden`) con la ventana de código. Las tarjetas del listado tampoco usan portada: llevan cabecera geométrica CSS (`07` §4.2, §4.4).

- `vite-imagetools`: AVIF + WebP, anchos `[320, 640, 960, 1280]`, calidad 55–65 (ADR-014). Siempre `width`/`height` explícitos.
- `decoding="async"` en todas; `alt` desde el contenido; nunca `alt` generado con el título del proyecto.
- Fuente: `@font-face` con `font-display: swap`, `font-family: "Inter Variable"`, `src: url("/fonts/inter-latin.woff2") format("woff2-variations")`, `font-weight: 100 900` (eje variable completo; la interfaz usa 400–700 según `01-sistema-visual.md`) y `unicode-range` latin. `preload` con `crossorigin` solo de ese archivo. Medición real del build: **47 KB en un único `woff2`**.
- Prohibido: `@import` de fuentes, más de un `woff2`, iconos como imágenes, `background-image` con texto.

---

## 11. Guardarraíles de rendimiento (no negociables)

| Regla | Verificación |
|---|---|
| JS inicial ≤ **110 KB gzip por ruta** (ADR-015). Medición real del build: **105,5 KB** en el inicio (`vendor-react` 95,5 KB + `app` 10,0 KB); `ContactPage` 5,4 KB y el resto de rutas ≤ 1,3 KB | Medición del artefacto (`dist/assets/*.js` gzip) en cada release; comparación contra ADR-015 y `01-stack.md` §10.1.1 |
| CSS total ≤ 20 KB gzip | Gate de CI |
| Fuentes ≤ 60 KB, un archivo (medido: 47 KB) | Reporte de build |
| Sin librerías de UI, animación o iconos | `package.json` (solo las dependencias de `01-stack.md` §3) |
| Sin `zod` ni `markdown-it` en el navegador: constantes compartidas en `shared/contact-constants.ts` y prosa como texto plano | Code-splitting por ruta + revisión de imports |
| Sin `moment`, `lodash`, `framer-motion`, `swiper`, `heroicons` | Revisión de dependencias |
| Imagen LCP ≤ 120 KB en el ancho usado | Reporte de build |

---

## 12. "Listo" visual por pantalla (checklist de cierre)

Aplica a las 9 rutas, en 320, 768, 1024 y 1440 px y en ambos temas. Si algo falla, no está lista.

| # | Criterio | Cómo comprobarlo |
|---|---|---|
| 1 | Un solo `<h1>`, jerarquía sin saltos, outline igual al de `03-paginas-y-componentes.md` | Inspección / axe |
| 2 | Un solo control con `bg-accent` en la pantalla (y es el indicado en la tabla de rutas) | Búsqueda visual + recuento |
| 3 | Ningún hex fuera de `tokens.css` | `grep` del §13 |
| 4 | Todo texto ≥ 4,5:1 y controles/foco ≥ 3:1 medidos en ambos temas | Tabla §3.4 + cuentagotas |
| 5 | Foco visible en cada elemento enfocable, no oculto por la cabecera | Recorrido `Tab` |
| 6 | Sin scroll horizontal a 320 px y sin pérdida de contenido a 200 % de zoom | Medición |
| 7 | Objetivos táctiles ≥ 24×24 (controles a 44) y separación ≥ 8 px | DevTools |
| 8 | Estados vacío/carga/error con el texto exacto de la especificación | Comparación literal |
| 9 | Ambos temas sin elementos "fuera de sistema" (sombras fuertes, colores inventados, imágenes invertidas) | Captura por tema |
| 10 | Sin FOUC de tema y sin salto de layout al cargar la fuente | Pruebas de §7.4 + CLS |
| 11 | Sin `[PENDIENTE]` cuando `STRICT_CONTENT=1` | `npm run content:check` |
| 12 | `prefers-reduced-motion` sin animaciones | Emulación |

---

## 13. Verificaciones de CI que debe poder pasar

```text
# 1. Ningún hex fuera de tokens.css
grep -RInE "#[0-9a-fA-F]{6}" src --include=*.css --include=*.tsx --include=*.ts  |  grep -v "src/styles/tokens.css"   → sin resultados

# 2. Sin valores arbitrarios ni colores en línea
grep -RInE "(text|bg|border|w|h|p|m|gap|z)-\[" src   → sin resultados
grep -RInE "style=\{\{[^}]*color" src                → sin resultados

# 3. Sin dark: ni outline-none
grep -RIn "dark:" src                                 → sin resultados
grep -RIn "outline-none\|outline: none" src           → sin resultados

# 4. Un solo h1 por HTML generado y skip link presente
npm run verify:build

# 5. Accesibilidad
npm run test        # axe en componentes: 0 serious/critical
# Lighthouse CI: accesibilidad 100 en las 9 rutas
```

Si una regla de este documento choca con una necesidad real de implementación, el procedimiento es: documentar el caso, pedir ajuste a `diseno` (un commit a `docs/design/`) y solo entonces cambiar el código. Nunca al revés.

---

## 14. Errores frecuentes que se rechazan en revisión

1. Duplicar el bloque de variables en un componente "porque era más rápido".
2. Usar `text-accent` en lugar de `text-accent-text` (falla en oscuro).
3. Poner `border-line` en inputs (falla 3:1).
4. Añadir un tercer botón con `bg-accent` en una pantalla.
5. Resolver el tema con `dark:` de Tailwind o con un contexto de React que duplique la lógica de `theme-init.js`.
6. Cargar la fuente con `@import` o con dos pesos como archivos separados.
7. Usar una librería de iconos o un sprite externo.
8. Escribir mensajes de error nuevos en lugar de los de `04-formulario-y-estados.md`.
9. Mostrar `error.message` del API en la interfaz.
10. Añadir una animación de entrada "porque la página se ve plana".
11. Renderizar `data-theme` desde React en `<html>` (provoca desajuste de hidratación y FOUC).
12. Usar `opacity` para atenuar texto (rompe el contraste calculado).

---

## 15. Orden recomendado dentro de H1–H6

| Hito | Qué implementar primero | Puerta de salida visual |
|---|---|---|
| H1 | `tokens.css` → `base.css` → `theme-init.js` → `SkipLink`, `Header`, `Nav`, `MobileMenu`, `ThemeToggle`, `Footer` → `Button`, `Icon`, `Container` → hero del inicio | Tema sin FOUC, skip link, menú con `Escape`, un solo acento, contraste medido |
| H3 | `Badge`, `Card`, `ProjectCard`, `ProjectFilters`, `EmptyState`, `CaseStudy*` | Filtros con `role="status"`, 320 px sin scroll, prev/next correctos |
| H4 | `ServiceCard`, `SectionHeading`, `CvDownloadLink`, `Prose` | 3–4 servicios con CTA correcto, CV con nombre accesible |
| H6 | `Field`, `FieldMessage`, `ErrorSummary`, `FormStatus`, `Alert` | Los 6 estados del formulario, foco al primer error, microcopy literal |
| H7 | `Figure` con `srcset` final, OG, favicon, `theme-color` | Las 9 rutas con metadatos y sin `[PENDIENTE]` |

Cada puerta se verifica en 320 y 1440 px y en ambos temas antes de pasar al siguiente hito.

---

## 16. Sincronización con la implementación (2026-12-13)

Esta sección registra el comportamiento **verificado** del artefacto final cuando una lectura ingenua de los documentos anteriores pudiera describir otro estado. No introduce requisitos nuevos: fija la interpretación correcta de §8, §7 y §11.

| Tema | Comportamiento final (verificable) | Dónde se comprueba |
|---|---|---|
| Presupuesto de JS | **110 KB gzip por ruta** (ADR-015). Inicio medido: **105,5 KB** = `vendor-react` 95,5 KB + `app` 10,0 KB; `ContactPage` 5,4 KB; resto ≤ 1,3 KB. Margen: 4,5 KB | `dist/assets/*.js` gzip + `docs/architecture/01-stack.md` §10.1.1 |
| Alertas del formulario | **Una sola** región `role="alert"` simultánea. El resumen de campos tiene prioridad; la alerta global solo aparece si no hay errores de campo. El resumen se anuncia una vez | DOM tras `422`/`429`/`5xx`: `alertCount === 1` |
| Honeypot | Contenedor **fuera de pantalla** (posición absoluta, 1×1, `overflow:hidden`), `aria-hidden="true"`, campo `tabindex="-1"`. **No** se usa `display:none` ni `visibility:hidden` | `getComputedStyle(contenedor).display !== 'none'`; `Tab` nunca lo enfoca |
| Éxito | Se sustituye **solo el formulario**; la cabecera de la página y el `<h1>` permanecen. Bloque `role="status"` con `<h2>` que recibe el foco (`tabindex="-1"`) | DOM tras `200`: un solo `<h1>` y `document.activeElement` en el `<h2>` |
| Cambio de tema | **Instantáneo**, sin transición de color global: `html.theme-switching` anula transiciones durante el repintado y se retira dos frames después. No mueve el foco ni recarga | `transitionDuration` efectivo durante el cambio; captura del primer frame |
| Cambio de ruta (cliente) | El foco pasa a `main#contenido` (`tabindex="-1"`) y un `role="status"` del layout anuncia "Página cargada: {h1}". No cambia el scroll sin motivo | Navegación interna con teclado + lector; `activeElement === MAIN#contenido` |
| CSP y CSS crítico | `beasties` **desactivado**: no hay `<style>` inline. Los **3 scripts inline** del SSG llevan su hash SHA-256 inyectado por `postbuild`; `theme-init.js` es externo y no aporta hash. Nunca `unsafe-inline` | `dist/.htaccess` (`script-src`) y `verify:build` |
| Fuente | Un único `inter-latin.woff2` variable (subset latin), **47 KB**, `font-display: swap` | `public/fonts/` + reporte de build |

Si el artefacto deja de cumplir una fila, es una regresión de implementación: se corrige en código o se documenta un ADR; no se cambia esta tabla para justificarla.
