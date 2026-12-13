# 03 · Páginas y componentes

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 2.0 · **Fecha:** 2026-12-13
**Autor:** `diseno` · **Estado:** vigente (alineado con la implementación de `feat/bento-glass-redesign`)
**Depende de:** `01-sistema-visual.md` v2.0 y `tokens.json` v1.2.0 (valores), `07-bento-glass.md` (**especificación de detalle del rediseño; prevalece en composición y valores de componente**), `docs/architecture/01-stack.md` (rutas y estructura), `02-modelo-datos.md` §10 (campos de contenido), `03-contratos-api.md` (formulario), `05-plan-implementacion.md` (H0–H7).

> **Revisión 1.1 (2026-12-13).** Sincronización con la implementación: el estado de éxito del formulario sustituye solo al formulario y conserva la cabecera y el `<h1>` de la página. Sin cambios en rutas, jerarquía ni componentes.
>
> **Revisión 2.0 (2026-12-13) — cierre de `REV-RV-04`.** Se actualizan las especificaciones que contradecían lo implementado, **sin cambiar la estructura de contenido, la jerarquía de encabezados, los textos ni las rutas**:
>
> 1. **`Header`** deja de ser barra opaca con borde inferior y `--shadow-xs`: es una **cápsula flotante de vidrio**, sticky, con 8 px de aire superior, radio `full` y `--shadow-elevated`; navegación completa en **`lg` (1024 px)** y menú `<dialog>` por debajo (§3.2, §5.1).
> 2. **`MobileMenu`** es el panel `.mobile-menu`: diálogo centrado, opaco, radio 20 px, borde `--border-strong` y sombra `--shadow-elevated`; el velo es `--overlay-scrim` sin blur (§3.3).
> 3. **`Button`** pasa a radio 12 px (`--radius-control`), alto mínimo 44 px y elevación de 2 px en hover (`.lift`); **`Card`** a radio 16 px (`--radius-card`) con borde, hover de borde/sombra y padding 24–32 px; **badges y píldoras** a `--radius-full` (§5.2).
> 4. **Hero** en 2 columnas 7/5 desde `lg` (no desde 1280), sin retrato: el visual es una ventana de código decorativa; **proyectos en 2 columnas** también en `xl` (§4.1, §4.2).
> 5. Añadidos los patrones Bento ("Cómo trabajo" 5/4/3, servicios 2×2, cabecera geométrica de proyecto) como referencia a `07`, sin duplicar su especificación numérica.
>
> **Precedencia:** `05-accesibilidad.md` → `07-bento-glass.md` (detalle) → `01-sistema-visual.md` v2.0 (base) → `tokens.json` (valores) → este documento (composición). Si este documento y `07` difieren en un valor de componente, gana `07`.

---

## 1. Sitemap y alcance

Rutas del MVP. **No se añade ninguna otra** (ni blog, ni /notas, ni páginas legales adicionales).

| Ruta | Salida en `dist/` | Plantilla | Hito | Indexable | Acción primaria (única de acento) |
|---|---|---|---|---|---|
| `/` | `index.html` | Inicio | H1 | Sí | "Ver proyectos" |
| `/proyectos/` | `proyectos/index.html` | Listado | H3 | Sí | Ninguna (filtros y enlaces) |
| `/proyectos/<slug>/` | `proyectos/<slug>/index.html` | Caso de estudio | H3 | Sí | Ninguna (enlaces a repositorio/demo) |
| `/sobre-mi/` | `sobre-mi/index.html` | Perfil | H4 | Sí | "Hablemos" |
| `/servicios/` | `servicios/index.html` | Catálogo | H4 | Sí | "Escribirme" del bloque final |
| `/contacto/` | `contacto/index.html` | Formulario | H6 | Sí | "Enviar mensaje" |
| `/contacto/gracias/` | `contacto/gracias/index.html` | Confirmación | H6 | No (`noindex`) | "Ver proyectos" |
| `/privacidad/` | `privacidad/index.html` | Legal | H4 | Sí | Ninguna |
| 404 | `404.html` (raíz) | Error | H0 | No (`noindex`) | Ninguna |

Regla de acción primaria: **un solo control con relleno `--accent-primary` por pantalla**. Todos los demás botones son secundarios (borde `--border-strong`) o silenciosos (solo texto y subrayado). Esto mantiene la lectura jerárquica y la regla de escasez del acento.

### 1.1 Navegación

| Ubicación | Enlaces | Etiqueta accesible |
|---|---|---|
| Cápsula de cabecera (≥1024) | Inicio, Proyectos, Sobre mí, Servicios, Contacto | `nav aria-label="Navegación principal"` |
| Diálogo móvil (<1024) | Los mismos + Descargar CV | `nav aria-label="Navegación móvil"` (solo una expuesta a la vez: la otra está en `display:none` o dentro de un `<dialog>` cerrado) |
| Pie | Inicio, Proyectos, Sobre mí, Servicios, Contacto, Privacidad | `nav aria-label="Navegación del pie"` |
| Pie · profesional | GitHub, LinkedIn, WhatsApp (si existe), Instagram (si existe), Email, CV | `<ul>` sin `nav` (no es navegación del sitio) |

El enlace de CV está siempre disponible: en la cabecera escrita como "CV" con icono `download` y nombre accesible "Descargar CV en PDF" (≥1024), en el diálogo móvil, en el hero (enlace de texto) y en `/sobre-mi/` y `/contacto/`. **Nunca** se presenta como botón de acento (US-08).

La navegación del pie existe también para el caso sin JavaScript: con JS desactivado el diálogo móvil no se abre, pero todos los enlaces principales están en el pie de cada página.

---

## 2. Flujos

### 2.1 Reclutador técnico (audiencia primaria)

```text
Entra a / (enlace de LinkedIn o búsqueda)
  → lee nombre, rol y propuesta en el hero (≤10 s)
  → "Ver proyectos" (CTA de acento)
  → /proyectos/  elige tarjeta por título + resumen + tecnologías
  → /proyectos/<slug>/  lee problema, rol, decisiones, stack, resultado
  → abre repositorio o demo en pestaña nueva
  → vuelve al listado con "Anterior/Siguiente" o "Volver a proyectos"
  → descarga el CV desde la cabecera
```

### 2.2 Cliente freelance (audiencia secundaria)

```text
Entra a / o /servicios/ (búsqueda o recomendación)
  → /servicios/  compara 3–4 servicios: a quién va, incluye, no incluye, proceso, plazo, precio
  → "Hablemos de este servicio"
  → /contacto/?motivo=freelance&servicio=<id>
  → formulario con motivo "Proyecto freelance" y servicio preseleccionados
  → envía y ve la confirmación (o /contacto/gracias/ sin JS)
```

### 2.3 Contacto con error (estado crítico)

```text
/contacto/  completa y envía
  → error de validación (422): resumen de errores arriba del formulario (role="alert")
    + foco al primer campo inválido + mensajes por campo con aria-describedby
    + valores conservados
  → 429: aviso con tiempo de espera; el botón se habilita al terminar la cuenta
  → 500/503: aviso con correo alternativo (mailto) y datos conservados
  → 200: confirmación anunciada, formulario reemplazado por el bloque de éxito
```

### 2.4 Redirección de entrada

| Parámetro | Formato | Efecto | Validación en cliente |
|---|---|---|---|
| `motivo` | `job` \| `freelance` \| `other` | Preselecciona el motivo | Si no es válido, se ignora y queda sin seleccionar |
| `servicio` | `^[a-z0-9][a-z0-9-]{0,63}$` | Preselecciona el servicio **solo si** `motivo=freelance` y el id existe en el catálogo | Si no existe, se ignora sin mensaje de error |

Sin JS, los parámetros se leen en el build si la página se prerenderiza por ruta; el formulario se prerenderiza en su estado neutro y el cliente aplica la preselección al montar (documentado en `06-handoff-frontend.md` §8). Nunca se muestra un error por un parámetro inválido.

---

## 3. Anatomía global

### 3.1 Orden del documento (todas las páginas)

```text
<a class="skip-link" href="#contenido">Saltar al contenido</a>
<header class="site-header">  …cápsula de vidrio…  </header>
<main id="contenido" tabindex="-1">  …  </main>
<footer class="site-footer">  …  </footer>
<dialog id="menu-movil">  …  </dialog>   (solo <1024)
```

Un solo `<main>` por página, un solo `<h1>`, `<header>`/`<footer>` de nivel sitio (no dentro de `<main>`).

### 3.2 Cabecera

La cabecera es una **cápsula flotante de vidrio** (único `backdrop-filter` del sitio). Detalle exacto en `07-bento-glass.md` §4.1; esta tabla fija el comportamiento y lo que no se negocia.

| Aspecto | Especificación |
|---|---|
| Posición | `<header class="sticky top-0 z-20 px-5 pt-2 sm:px-8">`; la cápsula queda a **8 px** del borde superior y no se pega al borde |
| Forma | Cápsula `rounded-full glass-surface`; `mx-auto w-full max-w-5xl` (1024 px, igual que `Container`); `px-2 sm:px-3 lg:px-4`; **sin `overflow: hidden`** para que el foco no se recorte |
| Material | Fondo `--glass-bg` —alfa de `--bg-primary`: blanco 84 % en claro, `#0A0A0A` al 88 % en oscuro—, borde 1 px `--glass-border`, `backdrop-filter: blur(12px)` y sombra `--shadow-elevated` |
| Fallback | Sin `backdrop-filter`, sin `color-mix`, con `prefers-contrast: more`, `prefers-reduced-transparency` o `forced-colors`: fondo opaco `--bg-primary`, borde `--border-strong`, sin blur ni sombra (`07` §3.2) |
| Alto | Cápsula 56 px (`h-14`) por debajo de `lg`; 64 px (`lg:h-16`) desde 1024. `--header-height` sigue siendo 64 / 72 px = 8 px de aire + cápsula |
| Borde inferior | **No hay borde de cabecera**: la separación la producen el aire, el radio de píldora, el borde del vidrio y la sombra |
| Contenido <1024 | Marca · toggle de tema (44×44) · botón "Menú" (`min-h-11`, `rounded-control`, `border-glassline`) |
| Contenido ≥1024 | Marca · nav principal (5 enlaces) · toggle de tema · enlace CV |
| Marca | Enlace a `/` con `site.name`, `--text-sm` 600, `--text-primary`; subtítulo "/ desarrollador web" oculto por debajo de `sm`; `truncate` como red de seguridad. Sin logo gráfico |
| Enlaces de nav | `min-h-11` (44 px), `rounded-full`, `px-3`, `text-sm` 500, `--text-primary` en hover con fondo `--bg-surface`; `gap` de 8 px para que el anillo de foco no toque al vecino |
| Enlace activo | Píldora `--bg-surface` + borde `--glass-border` + 600, con `aria-current="page"` (lo aporta `NavLink`). **No** se usa subrayado de 2 px como señal principal ni el color como única señal |
| Enlace CV | Secundario: `min-h-11`, `rounded-control`, `border-glassline`, texto visible "CV", nombre accesible "Descargar CV en PDF". **Nunca** botón de acento |
| Botón de tema | 44×44, `rounded-control`, `border-glassline`, icono 20 px, hover `--bg-surface`, `aria-pressed` |
| Botón de menú | `min-h-11`, `rounded-control`, `border-glassline`, texto "Menú" + icono `menu`; `aria-expanded` y `aria-controls="menu-movil"`; visible solo por debajo de `lg` |
| Scroll | Sin JS y sin cambio de estado: el vidrio, el borde, el radio y la sombra son constantes; la cápsula no se encoge ni cambia de opacidad. El contenido pasa por debajo y el blur lo insinúa |
| Anclas | `html { scroll-padding-top: calc(var(--header-height) + 1rem) }`: la cápsula no tapa `#contenido` |
| Z-index | `z-20` (= `--z-sticky`); sin valores arbitrarios |
| Desbordamiento | Nunca. Si a 1024 px no cabe, el corte a menú móvil está mal calculado: es un error de implementación, no una excusa para reducir tipografía |

**Estados de la cabecera:** reposo (vidrio + sombra constante), foco visible en cada enlace/control (anillo 2 px + offset 2 px sobre vidrio: 7,06:1 claro / 4,57:1 oscuro), activo (`aria-current` + píldora), hover solo en `@media (hover: hover)`.

### 3.3 Menú móvil (`<dialog>` nativo, `.mobile-menu`)

| Aspecto | Especificación |
|---|---|
| Elemento | `<dialog id="menu-movil" aria-label="Menú de navegación">` abierto con `showModal()` (foco atrapado y `Escape` nativos); el botón que lo abre lleva `aria-controls="menu-movil"` y `aria-expanded` |
| Disposición | Panel flotante centrado (`width: min(100% - 2rem, 24rem)`, `margin: 5rem auto auto`, `max-height: calc(100dvh - 6rem)`, `overflow-y: auto`), **opaco** (`--bg-primary`), radio 20 px (`--radius-card-lg`), borde `--border-strong`, sombra `--shadow-elevated`. **Sin `backdrop-filter`**: el panel no es vidrio (`07` §3.5) |
| Velo | `::backdrop { background: var(--overlay-scrim) }`; sin blur (rendimiento y contraste medible) |
| Contenido | Botón "Cerrar" 44×44 arriba a la derecha · enlaces de la nav con separadores de 1 px `--border-subtle`, alto mínimo 48 px · enlace "Descargar CV en PDF" (secundario, ancho completo) · correo directo |
| Apertura | Foco al primer enlace de navegación (no al panel); `aria-expanded="true"` en el botón |
| Cierre | `Escape`, "Cerrar" o clic en el velo → foco vuelve al botón "Menú". Al cruzar `lg`, el diálogo se cierra solo |
| Scroll | Clase `.scroll-locked { overflow: hidden }` en `<html>`; se retira al cerrar. **Prohibido** `style` inline |
| Responsive | Solo existe por debajo de 1024 px; a ≥1024 la nav del header se muestra y el diálogo no se abre ni queda en el árbol de accesibilidad |
| Sin JS | No se abre (el `<dialog>` no se muestra); la navegación del pie cubre el caso |

### 3.4 Pie

```text
[ Nombre + headline (≤120) ]        [ Navegación ]   [ Profesional ]
                                     Inicio           GitHub
                                     Proyectos        LinkedIn
                                     Sobre mí         WhatsApp (si existe)
                                     Servicios        Instagram (si existe)
                                     Contacto         Correo
                                     Privacidad       Descargar CV (PDF)

[ © 2026 [NOMBRE] · Hecho con React, Vite y TypeScript ]        [ Volver arriba ]
```

- Fondo `--bg-surface`, borde superior `--border-subtle`, `padding-block: var(--space-12)`.
- Rejilla 12 columnas ≥1024 (4/2/3/3); en móvil, bloques apilados con `--space-8`.
- Enlaces externos con `target="_blank"` y `rel="noopener noreferrer"`, icono `external-link` y aviso accesible "(se abre en una pestaña nueva)".
- Copyright con año calculado en build (`Intl.DateTimeFormat('es-CO')`), sin rango de años inventado.
- "Volver arriba" es un enlace a `#contenido`; no se implementa scroll suave (movimiento innecesario).

---

## 4. Especificación por pantalla

Convenciones de los wireframes: `[ ]` = elemento, `▸` = texto, `( )` = nota de comportamiento, `==` = separador de sección. Los rótulos son microcopy de interfaz (estable); los textos de negocio van como `[PENDIENTE]`.

### 4.1 `/` — Inicio (H1)

**Objetivo:** que un visitante entienda en menos de 10 segundos quién es, qué hace y qué puede hacer a continuación, y que vea trabajo real sin scroll excesivo.

**Fuente de datos:** `Profile` (`fullName`, `roles`, `headline`, `valueProposition`, `photo`, `availability`, `cv`) y `publishedProjects`.

**Wireframe (320–767 px)**

```text
[cabecera: marca · tema · menú]
====================================================
HERO
  meta: "Desarrollador web · Estudiante de ingeniería"
  H1:   Sebastián Quintero                     (36–44 px)
  lead: [PENDIENTE: propuesta de valor, ≤160]
  [ Ver proyectos ]      ← primario, ancho completo
  [ Hablemos ]           ← secundario, ancho completo
  ↓ Descargar CV en PDF  ← enlace de texto con icono
  · Disponible para [PENDIENTE: disponibilidad]
  [visual decorativo: ventana de código CSS, aria-hidden, después de los CTA]
====================================================
PRUEBA DE OFICIO (fondo --bg-surface)
  H2: "Cómo está hecho este sitio"
  dl:
    Sitio estático   → HTML pre-renderizado por ruta
    Accesibilidad    → WCAG 2.2 AA (auditado)
    Rendimiento      → [PENDIENTE: Lighthouse móvil medido]
    Código           → [PENDIENTE: enlace al repositorio]
====================================================
PROYECTOS DESTACADOS
  H2: "Proyectos"        enlace: "Ver todos los proyectos →"
  [ tarjeta ] [ tarjeta ] [ tarjeta ]   (1 col; 2 desde 768; nunca 3)
====================================================
CÓMO PUEDO AYUDARTE
  H2: "Cómo puedo ayudarte"
  H3 servicio · una línea · "Ver detalle →"   (3–4, en lista)
  enlace: "Ver servicios →"
====================================================
HABLEMOS (fondo --bg-surface)
  H2: "Hablemos"
  ▸ [PENDIENTE: una frase sobre qué contar en el mensaje]
  [ Escribirme ]  ← secundario (el primario de la página ya está en el hero)
  correo · LinkedIn · Descargar CV
====================================================
[pie]
```

**Jerarquía de encabezados:** H1 nombre → H2 "Cómo está hecho este sitio" → H2 "Proyectos" (H3 por tarjeta) → H2 "Cómo puedo ayudarte" (H3 por servicio) → H2 "Hablemos". Sin saltos.

**Composición (rediseño):** el hero, el Bento de "Cómo trabajo", la rejilla de proyectos con cabecera geométrica y el 2×2 de servicios están especificados con clases y medidas en `07` §4.2–§4.7. Esta sección fija el contenido, el orden y la jerarquía; `07` fija la composición visual. **El hero del rediseño no usa retrato**: el visual es una ventana de código decorativa (`aria-hidden`), y el retrato queda reservado a `/sobre-mi/`.

**Responsive**

| Ancho | Cambios |
|---|---|
| 320 | Una columna; cápsula 56 px con marca + tema + "Menú"; CTA apilados a ancho completo; hero 36 px; hero sin `100svh` (el contenido manda); el visual va debajo de la disponibilidad |
| 360 | Igual; los dos CTA pueden ir en fila si el texto cabe sin truncar |
| 768 | Hero con más aire; CTA en fila; proyectos 2 columnas; "Cómo trabajo" 2 columnas con la tercera a ancho completo; servicios 2×2; **la nav sigue en el menú móvil** |
| 1024 | **Nav horizontal y cápsula de 64 px**; **hero en 2 columnas 7/5** (texto / visual); proyectos 2 columnas; servicios 2×2 |
| 1280 | Sin cambios estructurales: hero 7/5, **proyectos siguen en 2 columnas**; crece el margen |
| 1440–1920 | Contenedor 1024 px centrado; escala tipográfica en máximo; sin más columnas ni contenido más ancho |

**Estados**

- **Sin proyectos publicados** (RG-01): la sección de proyectos muestra un bloque honesto "El portafolio está en construcción: quedan los primeros casos de estudio en publicación." y un enlace a `/servicios/`. Nunca tarjetas vacías ni proyectos ficticios.
- **Sin retrato disponible** (aplica a `/sobre-mi/`): se omite la figura y el bloque de texto ocupa la columna; no se deja un hueco vacío. El hero no depende de imagen.
- **Sin disponibilidad definida**: se omite la píldora completa de disponibilidad (no queda un hueco).
- **Sin CV**: se omite el enlace; `STRICT_CONTENT=1` falla el release (el CV es obligatorio).
- **Carga**: no aplica (HTML pre-renderizado). La única carga es la del formulario y las imágenes del caso de estudio.
- **Error**: no aplica (contenido estático).

**Tema:** la prueba de oficio usa `--bg-surface` en ambos temas; el retrato no se filtra. El hero no cambia de composición. La rejilla de puntos del hero se desvanece hacia `--bg-primary`, que en oscuro es `#0A0A0A`.

**Accesibilidad**

- El H1 es el nombre; el rol va en una línea de metadatos (no un encabezado) para no romper la jerarquía.
- Los dos CTA son enlaces (`<a>`) estilizados como botón, no `<button>`: navegan.
- La ventana de código del hero es `aria-hidden="true"`, no es enfocable y no es la única fuente del stack (está en proyectos y habilidades).
- El retrato de `/sobre-mi/` tiene `alt` descriptivo desde `Profile.photo.alt`; si es decorativo, `alt=""`.
- La lista de prueba de oficio es un `<dl>`: no crea encabezados falsos y se anuncia como pares término/definición.
- El enlace de CV anuncia "Descargar CV en PDF (archivo PDF, [PENDIENTE: tamaño])".
- Ningún texto depende del color: la disponibilidad lleva texto, no solo un punto; el punto es decorativo y su pulso desaparece con `prefers-reduced-motion`.

---

### 4.2 `/proyectos/` — Listado (H3)

**Objetivo:** permitir a un reclutador elegir qué casos leer, con contexto suficiente para decidir.

**Fuente de datos:** `publishedProjects` (orden: `featured` primero, luego `year` desc).

**Wireframe**

```text
H1: Proyectos
lead: [PENDIENTE: una frase sobre el tipo de trabajo y la etapa]
====================================================
FILTROS
  fieldset "Filtrar por tipo":
    ( Todos ) ( Académico ) ( Personal ) ( Freelance )      ← radios nativos
  label "Tecnología" + select: "Todas las tecnologías"
  [ Limpiar filtro ]   ← visible solo si hay filtro activo
  ▸ "Mostrando 3 de 5 proyectos"   (role="status")
====================================================
[ tarjeta proyecto ]
   cabecera geométrica CSS 5:2 (decorativa, aria-hidden; sin portada en la tarjeta)
   meta: 2025 · Académico
   H2 (enlace): Título del proyecto
   ▸ resumen ≤160
   tecnologías: [React] [TypeScript] [MySQL] +2
   enlaces: "Ver caso de estudio →" · "Repositorio" (si existe) · "Demo" (si existe)
[ … ]
====================================================
(estado sin resultados)
  ▸ "No hay proyectos que coincidan con ese filtro."
  [ Limpiar filtro ]   ← secundario
====================================================
[pie]
```

**Jerarquía:** H1 "Proyectos"; cada tarjeta usa H2 (no H3) porque no hay una sección intermedia que las agrupe. Si en el futuro se agrupan por año, pasarán a H3.

**Nota de implementación (rediseño):** el filtro por tipo se resuelve con un único `<select>` etiquetado (`control min-h-11 rounded-control border border-line-strong bg-surface px-4 py-2.5 text-base`) y el contador en `role="status"`. El campo por tecnología del wireframe se añadirá, si `producto` lo mantiene, como segundo `<select>` nativo con `<label>` visible; nunca como chips inventados. Los estilos de los controles de filtro son los de `07` §4.5.

**Responsive**

| Ancho | Columnas | Notas |
|---|---|---|
| 320 | 1 | Tarjeta a sangre del contenedor; enlaces apilados con 44 px de alto |
| 768 | 2 | Filtros en una fila (fieldset + select) |
| 1024 | 2 | Filtros alineados a la izquierda del título, misma línea si cabe |
| 1280 | 2 | **Sin tercera columna** (decisión del rediseño, `07` §4.5): dos columnas fijas para mantener el resumen legible sobre un contenedor de 1024 px |
| 1440–1920 | 2 | Contenedor 1024 px centrado; las tarjetas no crecen más de la mitad del contenedor |

**Regla de la tarjeta:** cabecera geométrica CSS de proporción 5:2, idéntica en todas las tarjetas y `aria-hidden`; la portada real (`cover`) se usa **solo** en `/proyectos/<slug>/`. Medidas, patrón y estados en `07` §4.4.

**Estados**

| Estado | Comportamiento |
|---|---|
| **Sin resultados** | Bloque `EmptyState` bajo los filtros con el texto exacto indicado y botón "Limpiar filtro". El contador anuncia "Ningún proyecto coincide" en la región `role="status"` |
| **Listado incompleto (<2 proyectos)** | Aviso honesto arriba: "Portafolio en construcción: estoy publicando los primeros casos de estudio." Se muestran las tarjetas disponibles |
| **Filtro activo** | El radio queda marcado; el botón "Limpiar filtro" aparece; el contador se actualiza y se anuncia |
| **Carga** | No aplica (pre-renderizado). El filtrado es síncrono en cliente, sin indicador |
| **Error** | No aplica; si el JS falla, se muestran todos los proyectos y los filtros quedan inertes (con `aria-describedby` que explica "Requiere JavaScript" solo si el JS no cargó; opcional, no bloqueante) |

**Accesibilidad**

- Filtro por tipo = `<fieldset>` + `<legend>` + `<input type="radio">` nativos (sin `role="tablist"` inventado). Flechas del grupo funcionan por sí solas.
- El filtro por tecnología es un `<select>` nativo con `<label>` visible.
- El resultado del filtrado se anuncia en `role="status"` (texto, no solo cambio visual).
- El filtro **no** se anuncia con `aria-live` en cada tecla: solo al cambiar el resultado.
- Cada tarjeta es un `<article>` con su H2 enlazado; los enlaces secundarios van fuera del enlace del título (sin anidar interactivos).
- Los enlaces repetidos se distinguen por texto oculto: "Ver caso de estudio: {título}", "Repositorio de {título}", "Demo de {título}" (SC 2.4.4).
- Sin dependencia de color: el control marcado comunica su estado por el propio `<select>` nativo (valor visible y `option selected`), nunca solo por color.

---

### 4.3 `/proyectos/<slug>/` — Caso de estudio (H3)

**Objetivo:** demostrar criterio técnico y de comunicación con evidencia verificable.

**Fuente de datos:** `Project` completo (`title`, `summary`, `year`, `type`, `technologies`, `links`, `cover`, `caseStudy.{problem,role,decisions[],result,learnings}`, `evidence`, `updatedAt`).

**Wireframe**

```text
enlace: "← Volver a proyectos"
H1: Título del proyecto
lead: summary (≤160)
meta: 2025 · Académico · Actualizado el 15 de enero de 2026
[foto de portada 16:9 con pie opcional]
====================================================
H2 "Contexto y problema"        ← caseStudy.problem (prosa)
H2 "Mi rol"                     ← caseStudy.role (prosa)
H2 "Decisiones y alternativas"
   H3 "Por qué no usé un framework de backend"   ← decisions[i].title
   prosa                                        ← decisions[i].body
   (1–6 bloques)
H2 "Stack y enlaces"
   lista de tecnologías (badges, no enlaces)
   [ Repositorio ] [ Demo ]   ← solo si existen en links
   "Evidencia" (si evidence): lista de enlaces con etiqueta
H2 "Resultado y aprendizajes"   ← result (prosa) + learnings (prosa, con H3 "Qué aprendí")
====================================================
NAV "Otros proyectos"
  ← Proyecto anterior (título)      Proyecto siguiente (título) →
====================================================
[pie]
```

**Mapeo a las 5 secciones exigidas:** (1) Contexto y problema, (2) Mi rol, (3) Decisiones y alternativas, (4) Stack y enlaces, (5) Resultado y aprendizajes. Los campos `result` y `learnings` del contrato se muestran en la quinta sección; `evidence` cuelga de la cuarta como verificabilidad (US-04).

**Responsive**

| Ancho | Cambios |
|---|---|
| 320 | Una columna; portada a sangre del contenedor; badges con `flex-wrap`; nav anterior/siguiente apilada a ancho completo |
| 768 | Prosa a 68ch; portada 720 px máx. |
| 1024 | Rejilla 12: prosa 8 columnas (máx. 720 px) + rail de 3 columnas con índice de secciones (opcional, estático, sin `sticky`) |
| 1440 | Igual, con margen mayor; el rail no se estira |

**Estados**

| Estado | Comportamiento |
|---|---|
| Slug inexistente | `404.html` con estado HTTP 404 real (H0, ADR-005). No se renderiza un caso vacío |
| Proyecto `draft` | No se prerenderiza; la URL responde 404 |
| Proyecto sin repositorio ni demo | Se omite el bloque de enlaces y no queda hueco ni texto "no disponible" |
| Proyecto en un extremo del orden | La navegación muestra solo el enlace existente y se alinea a la izquierda |
| Sin decisiones | El contrato exige 1–6: el build falla antes de publicar (`content:check`) |
| Carga / error | No aplican (pre-renderizado) |

**Accesibilidad**

- Un único H1 (título del proyecto); los H3 solo dentro de la sección de decisiones.
- La navegación anterior/siguiente es `<nav aria-label="Otros proyectos">` con el título del destino como texto del enlace (nunca "siguiente" a secas) y `rel="prev"`/`rel="next"`.
- Figuras con `<figure>` + `<figcaption>`; la portada lleva `alt` del contrato.
- Los enlaces externos avisan de pestaña nueva y usan `rel="noopener noreferrer"`.
- Prosa con listas reales, sin `<br>` para separar párrafos; el contenido Markdown se valida en build.
- Fechas en `es-CO` con `<time datetime="2026-01-15">`.

---

### 4.4 `/sobre-mi/` — Perfil (H4)

**Objetivo:** dar contexto humano y verificable: quién es, qué estudia, qué sabe hacer y cómo trabaja.

**Fuente de datos:** `Profile` (`fullName`, `headline`, `location`, `photo`, `education`, `skills`, `availability`, `cv`, `links`).

**Wireframe**

```text
H1: Sobre mí
lead: [PENDIENTE: una frase que resuma el enfoque]
====================================================
[retrato 4:5]        H2 "Quién soy"
                     prosa [PENDIENTE: 2 párrafos, 80–120 palabras]
                     ▸ Ciudad: [PENDIENTE]
                     ▸ Disponibilidad: [PENDIENTE]
====================================================
H2 "Formación"
   ▸ [Programa] · [Institución]
   ▸ [Semestre o "En curso"] · [Estado]
   (nota honesta: "Aún no tengo experiencia laboral formal; estos son mis trabajos de curso y proyectos propios." si aplica)
====================================================
H2 "Habilidades"
   H3 [Área: Frontend]
     ▸ React · TypeScript · HTML · CSS · Vite          ← texto, no barras de %
   H3 [Área: Backend y datos]
     ▸ Node.js · PostgreSQL · SQL
   H3 [Área: Herramientas]
     ▸ Git · Figma · Accesibilidad
====================================================
H2 "Cómo trabajo"
   3 pasos numerados cortos (entender → construir → verificar)
====================================================
H2 "Siguiente paso"   (fondo --bg-surface)
   ▸ [PENDIENTE: invitación a escribir]
   [ Hablemos ]  ← primario de la página
   [ Descargar CV en PDF ]  ← secundario
====================================================
[pie]
```

**Jerarquía:** H1 "Sobre mí" → H2 (Quién soy, Formación, Habilidades, Cómo trabajo, Siguiente paso) → H3 por área de habilidad.

**Responsive**

| Ancho | Cambios |
|---|---|
| 320 | Retrato a ancho completo (máx. 280 px), texto debajo |
| 768 | Retrato 240 px a la izquierda del bloque "Quién soy" (flujo, no flotado) |
| 1024 | Retrato en 4 columnas, texto en 7; habilidades en 2 columnas |
| 1440 | Igual; prosa limitada a 68ch |

**Estados**

- **Datos de formación pendientes**: se muestran los campos disponibles y `[PENDIENTE: semestre]` donde falte; nunca se inventa un título ni un cargo.
- **Sin habilidades declaradas en un área**: el área no se muestra (no se deja un H3 vacío).
- **Sin CV**: se omite el enlace; con `STRICT_CONTENT=1` el release falla (el CV es `Must`).
- **Carga / error**: no aplican.

**Accesibilidad**

- Foto no decorativa con `alt` descriptivo; el retrato no es un enlace.
- Habilidades como listas (`<ul>`), no como gráficos ni barras: se leen y se comparan sin depender del color.
- El aviso de etapa ("estudiante, sin experiencia formal") es texto visible, no una nota al pie.
- Descarga de CV: enlace con nombre accesible completo y `type="application/pdf"` recomendado.

---

### 4.5 `/servicios/` — Catálogo (H4)

**Objetivo:** que un cliente pequeño entienda qué se entrega, qué no y cómo empieza, sin ambigüedad ni promesas infladas.

**Fuente de datos:** `Service[]` (3–4), con `includes`, `excludes`, `process`, `deliveryEstimate`, `pricing`, `ctaServiceId`.

**Wireframe**

```text
H1: Servicios
lead: [PENDIENTE: a quién sirve esto y en qué etapa estoy]
====================================================
H2 "Landing page para un negocio"          (id="<service.id>")
  meta: Para [audience]
  ▸ 2–3 líneas de descripción [PENDIENTE]
  H3 "Qué incluye"        → lista de 2–8 viñetas
  H3 "Qué no incluye"     → lista de 1–6 viñetas
  H3 "Cómo trabajamos"    → ol de 3–5 pasos (título + descripción)
  dl: Plazo estimado → [deliveryEstimate]
      Precio         → [pricing.note]  ("Cotización por proyecto")
  [ Hablemos de este servicio ]   ← secundario, a /contacto/?motivo=freelance&servicio=<id>
  ─────────────────────────────────────────────
H2 "…"  (servicio 2)   (misma estructura)
H2 "…"  (servicio 3)
====================================================
H2 "¿No sabes cuál necesitas?"   (fondo --bg-surface)
  ▸ [PENDIENTE: una frase]
  [ Escribirme ]  ← primario único de la página
====================================================
[pie]
```

**Jerarquía:** H1 "Servicios" → un H2 por servicio → H3 "Qué incluye", "Qué no incluye", "Cómo trabajamos" (repetidos por servicio, sin saltos).

**Composición (rediseño):** cada servicio es una **tarjeta Bento 2×2** (`rounded-card`, `bg-surface`, `p-6 lg:p-8`) con tile de icono 44×44 `rounded-control`, listas en dos columnas cuando caben, proceso en `<ol>` y pie con plazo/precio/CTA separado por un borde superior de 1 px. El panel lateral de 320 px de la versión 1.0 se sustituye por ese pie dentro de la tarjeta; el detalle exacto y los 4 SVG están en `07` §4.6. No se añade ni se quita contenido.

**Responsive**

| Ancho | Cambios |
|---|---|
| 320 | Cada servicio es un bloque apilado; listas y pasos en una columna; el CTA a ancho completo |
| 768 | "Incluye" y "No incluye" en dos columnas (50/50); proceso en una columna con numeración |
| 1024 | Tarjetas 2×2 (dos por fila); "incluye/no incluye" en dos columnas; proceso en una fila que envuelve; el pie de la tarjeta pone plazo y precio junto al CTA si caben |
| 1440 | Igual; el contenedor sigue en 1024 px y las tarjetas no crecen más allá de la mitad del contenedor |

**Estados**

- **Menos de 3 servicios**: no se publica (contrato exige 3–4); `content:check` falla.
- **Sin precio definido**: se muestra "Cotización por proyecto" (S-08), nunca un rango inventado.
- **Servicio sin `excludes`**: no se publica; el contrato exige 1–6 ("qué no incluye" es parte de la honestidad del catálogo).
- **Carga / error**: no aplican.

**Accesibilidad**

- Cada servicio es un `<section>` con `aria-labelledby` a su H2 y `id` estable (ancla `#<service.id>`).
- Proceso como `<ol>` con numeración semántica (no solo un número en un `div`).
- "Qué incluye"/"Qué no incluye" con iconos `check`/`alert` **y** texto; nunca solo signo verde/rojo.
- El CTA incluye el nombre del servicio en su nombre accesible ("Hablemos del servicio Landing page") para que un lector no oiga cuatro veces "Hablemos de este servicio".

---

### 4.6 `/contacto/` — Formulario (H6)

**Objetivo:** que el mensaje llegue y que el visitante sepa qué pasó.

**Fuente de datos:** `Profile.publicEmail`, `links`, `cv`, `privacy.version`; catálogo de servicios para el select.

**Wireframe (≥768)**

```text
H1: Hablemos
lead: [PENDIENTE: qué conviene contar en el mensaje]
====================================================
[ formulario 7 col, máx 640 ]          [ datos 4 col ]
  (resumen de errores: solo tras 422,    H2 "Otros canales"
   role="alert", arriba del form)        ▸ correo (enlace mailto)
  Nombre *                               ▸ LinkedIn
  Correo electrónico *                   ▸ Descargar CV
  Motivo del mensaje *  (3 radios)       ▸ Tiempo de respuesta
  Servicio de interés (select,             [PENDIENTE]
   opcional)                            H2 "Tus datos"
  Mensaje * (textarea)                    ▸ enlace a /privacidad/
   ayuda + contador 0/2000
  [ ] Acepto la política de privacidad *
  [ Enviar mensaje ]   ← primario
  (estado: "Enviando…" / alerta de error / éxito)
====================================================
[pie]
```

**Jerarquía:** H1 "Hablemos"; H2 solo en la columna lateral ("Otros canales", "Tus datos"). Los campos no generan encabezados; se agrupan con `<fieldset>`/`<legend>` donde corresponda (motivo).

**Responsive**

| Ancho | Cambios |
|---|---|
| 320 | Una columna; campos a ancho completo; el contador se alinea a la derecha bajo el textarea; botón a ancho completo (56 px de alto) |
| 768 | Formulario 640 px; la columna de datos pasa debajo del formulario con separación `--space-12` |
| 1024 | Dos columnas 8/4; la columna lateral no es `sticky` |
| 1440 | Igual; contenedor `--container-page` |

**Estados:** la especificación completa (campos, microcopy por código de error, envío, éxito, 429, 5xx, sin JS) está en `04-formulario-y-estados.md`. Resumen:

| Estado | Dónde se ve | Anuncio |
|---|---|---|
| `idle` | Formulario habilitado | — |
| `validating` (blur) | Mensaje por campo si aplica | `aria-describedby` |
| `submitting` | Botón "Enviando…" con `aria-disabled="true"`, `aria-busy="true"` en el formulario | `role="status"` "Enviando mensaje…" |
| `invalid` (422) | Resumen arriba + mensajes por campo + foco al primer campo inválido | `role="alert"` + `aria-describedby` |
| `throttled` (429) | Alerta con tiempo de espera y cuenta atrás | `role="alert"` |
| `failed` (5xx/red) | Alerta con correo alternativo y botón "Reintentar" | `role="alert"` |
| `success` (200) | Bloque de confirmación en lugar del formulario; la cabecera y el `<h1>` de la página permanecen | `role="status"` + foco al H2 de confirmación |

**Accesibilidad**

- Todos los campos con `<label for>` real (nunca solo placeholder), `autocomplete` correcto y `inputmode` en correo.
- Obligatorios con `required` + `aria-required="true"` y leyenda "Los campos con * son obligatorios" antes del primer campo.
- Enlace a privacidad **junto** a la casilla, antes de enviar, abierto en pestaña nueva con aviso accesible (US-12).
- Honeypot fuera del flujo (`tabindex="-1"`, `aria-hidden="true"`, `autocomplete="off"`) y sin `<label>` visible.
- Área táctil del botón 56 px de alto en móvil; checkbox con etiqueta clicable de ≥44 px de alto.

---

### 4.7 `/contacto/gracias/` — Confirmación (H6)

```text
H1: Mensaje recibido
▸ Gracias, [nombre]. Guardé tu mensaje el [fecha y hora, es-CO].
▸ Te responderé [PENDIENTE: plazo real comprometido].
====================================================
[H2 "Mientras tanto"]
  [ Ver proyectos ]  ← primario
  [ Volver al inicio ] · correo directo
```

- `noindex`, fuera del sitemap, `title` propio y `description` propia.
- Accesible sin JS (es el destino del `303` del formulario sin JS).
- No promete plazos inventados: el plazo es `[PENDIENTE]` y se toma de `Profile`.
- No muestra el contenido enviado (el API no lo devuelve).
- Si se llega sin envío previo (acceso directo), no se muestra el nombre: el bloque usa "Gracias. Guardé tu mensaje" en tercera persona neutra. Nunca se lee un nombre desde la URL.

---

### 4.8 `/privacidad/` — Política (H4)

```text
H1: Política de privacidad
▸ Última actualización: [updatedAt]      (time datetime)
(intro: qué se recoge y para qué, 2–3 líneas)
====================================================
H2 por sección (desde privacy.sections):
   Responsable del tratamiento
   Finalidad
   Datos que se recogen
   Plazo de conservación (12 meses)
   Base legal
   Derechos (acceso, corrección, supresión)
   Cómo ejercerlos (correo)
====================================================
▸ Volver al contacto
```

- Prosa a 68ch, sin tarjetas ni iconos.
- Enlace de retorno al formulario al final.
- Índice de secciones opcional a ≥1024 (sin `sticky`).
- Se muestra la fecha de actualización y la versión en un `<p>` de metadatos; la versión es la que viaja como `policyVersion`.
- Sin consentimiento aquí: es informativa. La casilla vive solo en `/contacto/`.

---

### 4.9 `404.html` — Página no encontrada (H0)

```text
[cabecera y pie del sitio completos]
main:
  H1: Página no encontrada
  ▸ La dirección que buscas no existe o cambió de lugar.
  ▸ Si llegaste desde un enlace, puedes avisarme por correo.
  [ Ver proyectos ]  ← primario
  [ Ir al inicio ] · [ Escribirme ]
```

- Estado HTTP 404 real servido por `ErrorDocument` (`.htaccess`), `noindex`, fuera del sitemap.
- No se muestra la URL solicitada (evita reflejar contenido arbitrario).
- Conserva cabecera y pie (US-11).
- No usa ilustraciones ni mensajes humorísticos.

---

## 5. Inventario de componentes

Nomenclatura alineada con `docs/architecture/01-stack.md` §5 (`components/layout`, `components/ui`). Todos los componentes: sin dependencias de UI externas, sin estilos en línea, sin colores fuera de tokens.

### 5.1 Layout

| Componente | Propósito | Variantes | Estados | Responsive | A11y |
|---|---|---|---|---|---|
| `SkipLink` | Saltar al contenido | Única | Reposo (fuera de pantalla), `:focus-visible` (visible, arriba izquierda, borde 2 px `--focus-ring` y `--shadow-elevated`) | Igual | Primer elemento enfocable; destino `#contenido` con `tabindex="-1"` |
| `Header` | **Cápsula flotante de vidrio** con marca, navegación y controles | Única | Reposo (vidrio + `--shadow-elevated` constante), foco en enlaces/controles, activo (`aria-current`). **Sin estado "con scroll"** | Cápsula 56 px (<1024) / 64 px (≥1024), a 8 px del borde superior; `max-w-5xl`; nav completa desde `lg` | `<header>` de sitio; no contiene `main`; sin `overflow: hidden` (el foco no se recorta); único `backdrop-filter` del sitio |
| `Nav` | Navegación principal | Escritorio (≥1024), móvil (dentro del diálogo) | Activo (`aria-current` + píldora `--bg-surface` + 600), hover (fondo `--bg-surface`), foco con 8 px de separación | `display:none` por debajo de `lg`; una sola nav expuesta a la vez | `<nav aria-label="Navegación principal">`; objetivos `min-h-11` |
| `MobileMenu` | Panel de navegación (`.mobile-menu`) | Única | Cerrado, abierto | Solo <1024; panel `min(100% - 2rem, 24rem)` centrado, radio 20 px, opaco, borde `--border-strong`, `--shadow-elevated` | `<dialog id="menu-movil">` + `showModal()`; `Escape`; retorno de foco al botón "Menú"; scroll bloqueado por clase; cierre al cruzar `lg` |
| `ThemeToggle` | Cambiar tema | Única | Claro (`aria-pressed="false"`), oscuro (`true`), hover, foco | 44×44, `rounded-control`, `border-glassline`, icono 20 px | Nombre accesible constante "Tema oscuro"; estado por `aria-pressed` |
| `Footer` | Pie con navegación y enlaces | Única | Hover de enlaces, foco | 1 columna <768; 3 desde 768; contenido ≤1024 | `<footer>` + `<nav aria-label="Navegación del pie">`; **sin vidrio**; enlaces `min-h-11` |
| `Container` | Ancho y márgenes | `page`, `narrow`, `form`, `prose` | — | `max-w-5xl` (1024 px); padding 20 px / 32 px desde `sm` | No introduce landmarks |
| `Section` | Bloque de página | `default`, `surface`, `tight` | — | `--section-gap` | `<section>` solo con `aria-labelledby`; si no, `<div>` |
| `Prose` | Contenido Markdown | Única | Enlaces, listas, código, citas | 68ch | Jerarquía de encabezados validada en build |

### 5.2 UI

| Componente | Propósito | Variantes | Estados | Medidas | A11y |
|---|---|---|---|---|---|
| `Button` / `ButtonLink` | Acción o navegación | `primary` (relleno), `secondary` (borde), `quiet` (solo texto) | default, hover (elevación 2 px + `--shadow-elevated`), focus-visible, active (`translateY(1px)`), disabled, loading | `min-h-11` (44 px; 56 px a ancho completo en móvil), padding horizontal 20 px, **radio `--radius-control` (12 px)**, `text-sm` 600, `.lift`; primario `bg-accent` → hover `bg-accent-hover`; secundario borde `--border-strong` → hover `--text-primary` | Si navega, es `<a>`; si ejecuta, `<button type>`; en carga usa `aria-disabled` (nunca `disabled` mientras tiene el foco); `no-underline` |
| `IconButton` | Acción con icono | `theme`, `menu`, `close` | default, hover, focus, active | 44×44, **radio `--radius-control`**, borde `--glass-border`, icono 20 | Nombre accesible obligatorio (texto oculto o `aria-label`) |
| `InlineLink` | Enlace en prosa o navegación | `prose`, `standalone` | default, hover (subrayado 2 px), focus, visited (mismo color) | Subrayado 1 px, `underline-offset: 0.18em`; enlaces sueltos `min-h-11` | Subrayado siempre visible (no solo en hover) |
| `Badge` / píldora | Tecnología, tipo o estado | `tech`, `type`, `status` | Reposo | **radio `--radius-full`**, padding `px-3 py-1` (chips de tecnología) o `px-2 py-0.5` (destacado), borde 1 px, `font-mono text-xs`; el destacado usa `--accent-text` sin relleno | Texto legible; sin `aria-label` que duplique; no interactivo (no aplica 2.5.8) |
| `Card` | Contenedor de contenido | `project`, `service`, `approach`, `cta`, `plain` | Reposo (borde `--border-subtle`, sin sombra), hover (`--border-strong` + `--shadow-elevated` + `translateY(-2px)`), foco en el enlace interno | **radio `--radius-card` (16 px)**; borde 1 px; padding 24 px (`p-6`) y 32 px (`lg:p-8`) en tarjetas de servicio y enfoque; variante grande `--radius-card-lg` (20 px) para banners y ventana de código | No es clicable como bloque (sin `role="link"`); el foco va al enlace, nunca a la tarjeta |
| `ProjectCard` | Tarjeta de proyecto | `grid`, `featured` | Reposo, hover de la tarjeta y del título, foco del título | `rounded-card bg-surface p-6 overflow-hidden`; **cabecera geométrica CSS 5:2** (`aria-hidden`), meta, H2/H3, resumen, badges en píldora, enlace final `min-h-11` | Enlaces independientes y etiquetados (`sr-only` con el título); sin anidar interactivos; la cabecera no contiene texto |
| `ProjectFilters` | Filtro de proyectos | `type` (`<select>`), `technology` (`<select>`) | Reposo, marcado, deshabilitado (sin JS), foco | `<select>` `control min-h-11 rounded-control border-line-strong bg-surface px-4 py-2.5`, 44 px; botón "Limpiar filtro" secundario de 44 px | `<label for>` visible; resultado en `role="status"`; sin chips inventados |
| `EmptyState` | Sin resultados / sin contenido | `filter`, `incomplete` | Única | `rounded-card border border-line bg-surface p-8`; texto + acción secundaria | Texto + acción; sin ilustración decorativa |
| `CaseStudyNav` | Anterior/siguiente | `both`, `prev-only`, `next-only` | Hover (elevación), foco | Tarjetas `rounded-card`; 2 columnas ≥768; 1 en móvil | `nav aria-label="Otros proyectos"`, títulos como texto, `rel="prev"`/`rel="next"` |
| `ServiceCard` | Servicio del catálogo o resumen del Home | `full`, `summary` (home) | Hover (`--border-strong` + `--shadow-elevated`), `focus-within` (segmento de 2 px), foco del CTA | `lift rounded-card border-line bg-surface p-6 lg:p-8`; tile de icono 44×44 `rounded-control`; panel lateral ≤320 px; micro-interacción de 48×2 px en `--accent-text` | `<section>`/`<article>` con `aria-labelledby`; listas reales; icono `aria-hidden` |
| `SectionHeading` | H2 con enlace opcional | `withLink`, `plain` | Enlace: hover, foco | `--text-3xl`, margen inferior 32 px; enlace `min-h-11` | Nivel de encabezado inyectado por prop, sin saltos |
| `CvDownloadLink` | Descargar CV | `inline`, `secondary` | Hover, foco | 44 px de alto; `rounded-control` si es secundario | Nombre accesible "Descargar CV en PDF"; `type="application/pdf"`; nunca botón de acento |
| `Figure` / `MediaFrame` | Imagen con proporción | `portrait`, `cover`, `screenshot`, `placeholder` | Cargada, placeholder `[PENDIENTE]` | Proporción fija, borde `--border-subtle`, **radio `--radius-card`** | `alt` obligatorio; `figcaption` cuando aporta contexto |
| `Alert` | Aviso de estado | `error`, `info`, `success` | Estático | `rounded-card border-line bg-surface p-4/p-6`, barra izquierda **2 px** `--accent-text` (solo error/success) | `role="alert"` (error) / `role="status"` (info, success); icono + texto |
| `Field` | Envoltorio de campo | `text`, `email`, `textarea`, `radio-group`, `select`, `checkbox` | Reposo, hover (`--shadow-control`), focus (anillo), error, disabled, readonly | `min-h-11` (textarea ≥160 px), borde `--border-strong`, **radio `--radius-control` (12 px)**; **checkbox 24×24 con `--radius-sm` (4 px)** | `<label for>`, `aria-describedby`, `aria-invalid`, `aria-required`; sin `opacity` en estados |
| `FieldMessage` | Ayuda o error de campo | `hint`, `error` | Única | `--text-xs`, separación 8 px | `id` referenciado por `aria-describedby`; el error empieza por icono `alert` |
| `ErrorSummary` | Resumen de errores | `form` | Solo tras 422 | `rounded-card border-line bg-surface p-4`, borde izquierdo 2 px `--accent-text`, H2 "Revisa estos campos", lista de enlaces a cada campo | `role="alert"`, `tabindex="-1"` en el contenedor, enlaces a `#campo` |
| `FormStatus` | Región de estado del envío | `submitting`, `success`, `error` | Dinámico | `rounded-card`; bajo el botón; en éxito sustituye solo al formulario (nunca a la página) | `role="status"`/`alert`, sin mover el foco salvo en el éxito |
| `AvailabilityNote` | Disponibilidad | `open`, `closed` | Única | Píldora `rounded-full border-line bg-surface px-4 py-2 text-xs`; punto 8 px `--accent-text` con `.pulse-dot` | Texto obligatorio; el punto es decorativo (`aria-hidden`) y su pulso desaparece con `prefers-reduced-motion` |
| `Icon` / `ServiceIcon` | Icono SVG | 12 iconos + 4 de servicio | — | 16/20/24 px, trazo 1.75, `currentColor` | `aria-hidden` salvo que sea la única etiqueta |

### 5.3 Reglas transversales de componentes

1. **Nada de `div` clicable.** Toda acción es `<a>` o `<button>` nativo.
2. **Sin estados nuevos**: los ocho estados del sistema (reposo, hover, foco, activo, deshabilitado, carga, error, éxito) son los únicos.
3. **Sin variantes ad hoc**: si una pantalla "necesita" un botón de otro color, se está rompiendo la jerarquía, no el componente.
4. **Sin props de estilo**: los componentes aceptan variantes y tamaños de la tabla, no `className` con colores.
5. **Todos los iconos son decorativos por defecto** (`aria-hidden="true"`), salvo que sustituyan a una etiqueta.
6. **Todo componente con foco** debe pasar la prueba de anillo visible sobre `--bg-primary`, sobre `--bg-surface` y sobre el vidrio de la cápsula, en ambos temas.
7. **Radios cerrados**: 12 px controles · 16 px tarjetas · 20 px superficies grandes · `full` píldoras · 4 px checkbox · 0 a sangre. Ningún componente nuevo usa 2/6/8 px (`01` §7).
8. **Vidrio solo en `Header`** (y en el chip opcional). Cualquier otro componente con `backdrop-filter` se rechaza (`07` §3.5).
9. **Elevación en hover, no en reposo**: tarjetas y botones elevan 2 px con `--shadow-elevated`; los campos solo cambian de sombra y no se desplazan.

### 5.4 Patrones de composición (Bento y hero)

| Patrón | Composición | Referencia de detalle |
|---|---|---|
| Hero del Home | Rejilla de 12 columnas; texto 7 / visual 5 desde `lg`; rejilla de puntos CSS con desvanecido; ventana de código decorativa `aria-hidden`; píldora de disponibilidad; una sola CTA primaria ("Ver proyectos") | `07` §4.2 |
| "Cómo trabajo" (Bento) | `<ol>` con 3 tarjetas; en `lg` spans 5/4/3; en `md` 2 columnas con la tercera a ancho completo; en base 1 columna; número en píldora decorativa `aria-hidden` | `07` §4.3 |
| Proyectos | 2 columnas desde `md` y también en `xl`; tarjeta con cabecera geométrica 5:2, badges en píldora y enlace final de 44 px | `07` §4.4, §4.5 |
| Servicios | 2×2 desde `md`, nunca 4 en fila; tile de icono 44×44; segmento de 2 px en hover/`focus-within`; CTA secundario | `07` §4.6 |
| CTA y banners | Bloque `rounded-card-lg` (20 px) sobre `--bg-surface` con segmento de acento de 48×2 px; CTA secundario | `07` §4.7 |

Estos patrones **no añaden contenido**: reutilizan los textos y datos existentes (`01` §2.6, D-RV-01, D-RV-06).

---

## 6. Matriz de estados por pantalla

| Pantalla | Vacío | Carga | Error | Tema oscuro |
|---|---|---|---|---|
| `/` | Sin proyectos → bloque "en construcción" con `rounded-card`; sin disponibilidad → se omite la píldora | No aplica | No aplica | Superficies y ventana de código sin filtros; los puntos se desvanecen hacia `#0A0A0A` |
| `/proyectos/` | Sin resultados por filtro; inventario <2 | No aplica (filtrado síncrono) | No aplica | Badges en píldora con borde `--border-subtle`; hover de tarjeta con `--border-strong` |
| Caso de estudio | Sin enlaces → se omite el bloque; extremo de la lista → un solo enlace | No aplica | Slug inexistente → 404 real | Prosa con `--text-secondary` para metadatos |
| `/sobre-mi/` | Habilidades sin área → se omite; datos faltantes → `[PENDIENTE]` | No aplica | No aplica | Retrato sin filtro; aviso de etapa visible |
| `/servicios/` | Menos de 3 servicios → build falla | No aplica | No aplica | Tarjetas `bg-surface` con borde `--border-subtle` y hover `--border-strong` |
| `/contacto/` | Formulario vacío (estado inicial) | Envío en curso | 422, 429, 500, 503, red | Borde de error con `--accent-text` |
| `/contacto/gracias/` | Acceso directo sin nombre | No aplica | No aplica | Igual |
| `/privacidad/` | Sección vacía → build falla | No aplica | No aplica | Prosa y metadatos |
| 404 | — | No aplica | Es el error | Igual |

**Loading:** el sitio es pre-renderizado; no existen esqueletos de página ni `spinner` de ruta. Solo hay carga en (a) el envío del formulario y (b) imágenes, que reservan su proporción.

---

## 7. Microcopy de interfaz (estable)

| Contexto | Texto |
|---|---|
| Skip link | "Saltar al contenido" |
| Nav | "Inicio", "Proyectos", "Sobre mí", "Servicios", "Contacto" |
| CV | "Descargar CV en PDF" (visible "CV" en cabecera) |
| Menú | "Menú" / "Cerrar" |
| Tema | "Tema oscuro" (nombre accesible), estados por `aria-pressed` |
| Volver | "Volver a proyectos" |
| Nav de caso | "Proyecto anterior" / "Proyecto siguiente" (con el título del destino) |
| Filtros | "Filtrar por tipo", "Todos", "Académico", "Personal", "Freelance", "Tecnología", "Todas las tecnologías", "Limpiar filtro" |
| Contador | "Mostrando {n} de {total} proyectos" / "Ningún proyecto coincide" |
| Sin resultados | "No hay proyectos que coincidan con ese filtro." |
| Construcción | "Portafolio en construcción: estoy publicando los primeros casos de estudio." |
| Enlaces externos | "(se abre en una pestaña nueva)" |
| 404 | "Página no encontrada" / "La dirección que buscas no existe o cambió de lugar." |
| Error de página | "Algo salió mal" (solo si se implementa una página 500; no es del MVP) |

Los textos de negocio (propuesta de valor, bios, servicios, plazos, precios, disponibilidad) son `[PENDIENTE]` y los provee el autor. **Prohibido** rellenarlos con texto genérico de plantilla.

---

## 8. Verificación de esta pantalla-especificación

| Criterio | Método | Responsable |
|---|---|---|
| Las 9 rutas existen con el layout descrito | Recorrido en 320/360/768/1024/1440 + comparación con los wireframes | `qa` |
| Un solo H1 por página y jerarquía sin saltos | axe + revisión del outline de encabezados | `qa` |
| Un solo control de acento por pantalla | Revisión visual por ruta | `revisor` |
| Cápsula sticky, sin borde inferior, con 8 px de aire y `--shadow-elevated` | Inspección a 320, 768, 1024 y 1440 px | `qa` |
| Vidrio solo en la cápsula (y chip opcional) | `grep` de `backdrop-blur`/`backdrop-filter` en `src/` + revisión de menú, tarjetas, formulario y pie | `revisor` |
| Navegación completa desde `lg`; menú móvil por debajo y cierre al cruzar `lg` | Redimensionado en vivo + zoom 200 % | `qa` |
| Hero 7/5 desde 1024 px | Inspección a 768, 1024 y 1280 px | `qa` |
| Radios 12/16/20/`full` y checkbox 4 px | `grep -nE "rounded-\[|rounded-(xs|md|lg)\b" src/**/*.tsx` → sin resultados | `revisor` |
| Botones con `min-h-11` y elevación de 2 px solo en hover | DevTools a 320 y 1024 px, con `prefers-reduced-motion` activo (sin desplazamiento) | `qa` |
| Menú móvil con foco atrapado, `Escape` y retorno de foco | Prueba manual de teclado a 320 px | `qa` |
| Enlaces del pie operativos sin JS | Prueba con JS desactivado | `qa` |
| Estados vacíos y de error con el texto exacto de esta especificación | Comparación literal | `qa` |
| Ausencia de `[PENDIENTE]` en release | `STRICT_CONTENT=1` | `devops` |
