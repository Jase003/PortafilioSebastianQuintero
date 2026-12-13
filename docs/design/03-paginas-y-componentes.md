# 03 · Páginas y componentes

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.1 · **Fecha:** 2026-12-13
**Autor:** `diseno` · **Estado:** propuesto
**Depende de:** `01-sistema-visual.md` y `tokens.json` (valores), `docs/architecture/01-stack.md` (rutas y estructura), `02-modelo-datos.md` §10 (campos de contenido), `03-contratos-api.md` (formulario), `05-plan-implementacion.md` (H0–H7).

> **Revisión 1.1 (2026-12-13).** Sincronización con la implementación: el estado de éxito del formulario sustituye solo al formulario y conserva la cabecera y el `<h1>` de la página. Sin cambios en rutas, jerarquía ni componentes.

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
| Cabecera (≥1024) | Inicio, Proyectos, Sobre mí, Servicios, Contacto | `nav aria-label="Principal"` |
| Diálogo móvil (<1024) | Los mismos + Descargar CV | `nav aria-label="Principal"` (única expuesta a la vez) |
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
<header class="site-header">  …  </header>
<main id="contenido" tabindex="-1">  …  </main>
<footer class="site-footer">  …  </footer>
<dialog id="menu-principal">  …  </dialog>   (solo <1024)
```

Un solo `<main>` por página, un solo `<h1>`, `<header>`/`<footer>` de nivel sitio (no dentro de `<main>`).

### 3.2 Cabecera

| Aspecto | Especificación |
|---|---|
| Posición | `position: sticky; top: 0`, `z-index: var(--z-sticky)`, fondo `--bg-primary` opaco (sin desenfoque) |
| Alto | 64 px (<1024) / 72 px (≥1024); `--header-height` |
| Borde | `1px solid var(--border-subtle)` abajo; con scroll, se permite `--shadow-xs` |
| Contenido | Marca (nombre) · nav · botón de tema · enlace CV · botón "Menú" (<1024) |
| Separación | `display:flex; align-items:center; justify-content:space-between; gap: var(--space-6)` |
| Marca | Enlace a `/` con `Profile.fullName`, `--text-base` 600, `--text-primary`. Sin logo gráfico: el nombre es la marca |
| Enlace activo | `aria-current="page"` + subrayado 2 px `--accent-text` con `text-underline-offset: 0.5em` |
| Enlaces de nav | Alto efectivo ≥44 px (`padding-block: var(--space-3)`), `--text-base` 500 |
| Enlace CV | Secundario con icono `download`; texto visible "CV", nombre accesible completo |
| Botón de tema | 44×44, icono 20 px, `--text-primary`, hover `--bg-surface` |
| Botón de menú | 44×44 con texto "Menú" + icono `menu`; `aria-expanded`, `aria-controls="menu-principal"` |
| Desbordamiento | Nunca. Si a 1024 px no cabe, el corte a menú móvil está mal calculado: es un error de implementación, no una excusa para reducir tipografía |

### 3.3 Menú móvil (`<dialog>` nativo)

| Aspecto | Especificación |
|---|---|
| Elemento | `<dialog id="menu-principal" aria-label="Menú principal">` abierto con `showModal()` (foco atrapado y `Escape` nativos) |
| Disposición | Panel a pantalla completa bajo la cabecera, fondo `--bg-primary`, velo `--overlay-scrim` en `::backdrop` |
| Contenido | Botón "Cerrar" (44×44, arriba a la derecha) · enlaces de la nav con separadores de 1 px `--border-subtle`, alto 56 px cada uno · enlace "Descargar CV en PDF" (secundario, ancho completo) · correo directo |
| Apertura | Foco al primer enlace (no al contenedor); `aria-expanded="true"` en el botón que lo abrió |
| Cierre | `Escape`, botón "Cerrar" o clic en el velo → foco vuelve al botón "Menú" |
| Scroll | Se bloquea el scroll del documento mientras está abierto; se restaura al cerrar |
| Responsive | Solo existe por debajo de 1024 px; a ≥1024 la nav del header se muestra y el diálogo permanece sin abrir (fuera del árbol de accesibilidad) |
| Sin JS | No se abre; la navegación del pie cubre el caso |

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
  [retrato 4:5, 280 px, después de los CTA, eager + fetchpriority low]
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
  [ tarjeta ] [ tarjeta ] [ tarjeta ]   (1 col; 2 desde 768)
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

**Responsive**

| Ancho | Cambios |
|---|---|
| 320 | Una columna; CTA apilados a ancho completo; retrato 240–280 px; hero sin `100svh` (el contenido manda) |
| 360 | Igual; los dos CTA pueden ir en fila si el texto cabe sin truncar |
| 768 | Hero con más aire (`--section-gap` 63); CTA en fila; proyectos 2 columnas; retrato 240 px alineado a la izquierda del texto de disponibilidad |
| 1024 | Nav horizontal; cabecera 72 px; hero 2 columnas (texto 7 / retrato 5) desde 1280 |
| 1280 | Hero 2 columnas; retrato 400–420 px; proyectos 3 columnas |
| 1440–1920 | Contenedor 1200 px centrado; escala tipográfica en máximo; sin más columnas |

**Estados**

- **Sin proyectos publicados** (RG-01): la sección de proyectos muestra un bloque honesto "El portafolio está en construcción: quedan los primeros casos de estudio en publicación." y un enlace a `/servicios/`. Nunca tarjetas vacías ni proyectos ficticios.
- **Sin retrato disponible**: se omite la figura; el hero pasa a una columna centrada a la izquierda (no se deja un hueco vacío).
- **Sin disponibilidad definida**: se omite la línea de disponibilidad.
- **Carga**: no aplica (HTML pre-renderizado). La única carga es la imagen, con proporción reservada.
- **Error**: no aplica (contenido estático).

**Tema:** la prueba de oficio usa `--bg-surface` en ambos temas; el retrato no se filtra. El hero no cambia de composición.

**Accesibilidad**

- El H1 es el nombre; el rol va en una línea de metadatos (no un encabezado) para no romper la jerarquía.
- Los dos CTA son enlaces (`<a>`) estilizados como botón, no `<button>`: navegan.
- El retrato tiene `alt` descriptivo desde `Profile.photo.alt`; si es decorativo, `alt=""` y se omite del flujo visual en móvil.
- La lista de prueba de oficio es un `<dl>`: no crea encabezados falsos y se anuncia como pares término/definición.
- El enlace de CV anuncia "Descargar CV en PDF (archivo PDF, [PENDIENTE: tamaño])".
- Ningún texto depende del color: la disponibilidad lleva texto, no solo un punto.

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
   portada 16:9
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

**Responsive**

| Ancho | Columnas | Notas |
|---|---|---|
| 320 | 1 | Tarjeta a sangre del contenedor; enlaces apilados con 44 px de alto |
| 768 | 2 | Filtros en una fila (fieldset + select) |
| 1024 | 2 | Filtros alineados a la izquierda del título, misma línea si cabe |
| 1280 | 3 | Tercera columna; las tarjetas mantienen 16:9 y no superan 380 px de ancho |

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
- Sin dependencia de color: el chip activo tiene borde 2 px + `aria-pressed`/`checked` y texto.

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

**Responsive**

| Ancho | Cambios |
|---|---|
| 320 | Cada servicio es un bloque apilado; listas y pasos en una columna; el CTA a ancho completo |
| 768 | "Incluye" y "No incluye" en dos columnas (50/50); proceso en una columna con numeración |
| 1024 | Cabecera de servicio en 8 columnas + panel de plazo/precio/CTA en 4 columnas a la derecha |
| 1440 | Igual; el panel lateral no crece más de 320 px |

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
| `SkipLink` | Saltar al contenido | Única | Reposo (fuera de pantalla), `:focus-visible` (visible, arriba izquierda, `--shadow-sm`) | Igual | Primer elemento enfocable; destino `#contenido` con `tabindex="-1"` |
| `Header` | Cabecera fija | Única | Reposo, con scroll (`--shadow-xs`) | 64 px <1024 / 72 px ≥1024 | `<header>` de sitio; no contiene `main` |
| `Nav` | Navegación principal | Escritorio, móvil (dentro del diálogo) | Activo (`aria-current`), hover (subrayado), foco | Visible ≥1024; en móvil solo la del diálogo | `<nav aria-label="Principal">`; una sola expuesta a la vez |
| `MobileMenu` | Panel de navegación | Única | Cerrado, abierto | Solo <1024 | `<dialog>` + `showModal()`; `Escape`; retorno de foco; scroll bloqueado |
| `ThemeToggle` | Cambiar tema | Única | Claro (`aria-pressed="false"`), oscuro (`true`), hover, foco | Igual | Nombre accesible constante "Tema oscuro"; estado por `aria-pressed` |
| `Footer` | Pie con navegación y enlaces | Única | Hover de enlaces, foco | 1 / 4 columnas | `<footer>` + `<nav aria-label="Navegación del pie">` |
| `Container` | Ancho y márgenes | `page`, `narrow`, `form`, `prose` | — | `--gutter` fluido | No introduce landmarks |
| `Section` | Bloque de página | `default`, `surface`, `tight` | — | `--section-gap` | `<section>` solo con `aria-labelledby`; si no, `<div>` |
| `Prose` | Contenido Markdown | Única | Enlaces, listas, código, citas | 68ch | Jerarquía de encabezados validada en build |

### 5.2 UI

| Componente | Propósito | Variantes | Estados | Medidas | A11y |
|---|---|---|---|---|---|
| `Button` | Acción o navegación | `primary` (relleno), `secondary` (borde), `quiet` (solo texto) | default, hover, focus-visible, active, disabled, loading | alto 44 px (56 px a ancho completo en móvil), padding 20 px, radio `--radius-sm`, `--text-base` 500 | Si navega, es `<a>`; si ejecuta, `<button type>`; en carga usa `aria-disabled` (nunca `disabled` mientras tiene el foco) |
| `IconButton` | Acción con icono | `theme`, `menu`, `close` | default, hover, focus, active | 44×44, icono 20 | Nombre accesible obligatorio (texto oculto o `aria-label`) |
| `InlineLink` | Enlace en prosa o navegación | `prose`, `standalone` | default, hover (subrayado 2 px), focus, visited (mismo color) | Subrayado 1 px, `underline-offset: 0.18em` | Subrayado siempre visible (no solo en hover) |
| `Badge` | Tecnología, tipo o estado | `tech`, `type`, `status` | Reposo | alto 24 px, padding 8 px, `--radius-xs`, `--text-2xs`, borde `--border-subtle` | Texto legible; sin `aria-label` que duplique |
| `Card` | Contenedor de contenido | `project`, `service`, `plain` | Reposo, hover del título | borde 1 px, radio `--radius-lg`, padding 24 | No es clicable como bloque (sin `role="link"`) |
| `ProjectCard` | Tarjeta de proyecto | `grid`, `featured` | Reposo, hover del título, foco del título | Portada 16:9, meta, H2/H3, resumen, badges, enlaces | Enlaces independientes y etiquetados; sin anidar interactivos |
| `ProjectFilters` | Filtro de proyectos | `type` (radios), `technology` (select) | Reposo, marcado, deshabilitado (sin JS), foco | Radios con etiqueta tipo chip de 36 px de alto | `fieldset`/`legend`; resultado en `role="status"` |
| `EmptyState` | Sin resultados / sin contenido | `filter`, `incomplete` | Única | Bloque centrado, `--space-8` | Texto + acción; sin ilustración decorativa |
| `CaseStudyNav` | Anterior/siguiente | `both`, `prev-only`, `next-only` | Hover, foco | 2 columnas ≥768; 1 en móvil | `nav aria-label="Otros proyectos"`, títulos como texto |
| `ServiceCard` | Servicio del catálogo | `full`, `summary` (home) | Hover del título, foco | Bloque completo; panel lateral 320 px máx. | `<section aria-labelledby>`; listas reales |
| `SectionHeading` | H2 con enlace opcional | `withLink`, `plain` | — | `--text-3xl`, margen inferior 32 px | Nivel de encabezado inyectado por prop, sin saltos |
| `CvDownloadLink` | Descargar CV | `inline`, `secondary` | Hover, foco | 44 px de alto | Nombre accesible "Descargar CV en PDF"; `type="application/pdf"` |
| `Figure` / `MediaFrame` | Imagen con proporción | `cover`, `portrait`, `screenshot`, `placeholder` | Cargada, placeholder `[PENDIENTE]` | Proporción fija, borde `--border-subtle`, radio `--radius-md` | `alt` obligatorio; `figcaption` cuando aporta contexto |
| `Alert` | Aviso de estado | `error`, `info`, `success` | Estático | Borde 1 px + barra izquierda 4 px (solo success/error), padding 16/20 | `role="alert"` (error) / `role="status"` (info, success); icono + texto |
| `Field` | Envoltorio de campo | `text`, `email`, `textarea`, `radio-group`, `select`, `checkbox` | Reposo, hover, focus, error, disabled, readonly | Alto 44 px (textarea 160 px mínimo), borde `--border-strong`, radio `--radius-sm` | `<label for>`, `aria-describedby`, `aria-invalid`, `aria-required` |
| `FieldMessage` | Ayuda o error de campo | `hint`, `error` | Única | `--text-xs`, separación 8 px | `id` referenciado por `aria-describedby`; el error empieza por icono `alert` |
| `ErrorSummary` | Resumen de errores | `form` | Solo tras 422 | Bloque con borde de acento, H2 "Revisa estos campos", lista de enlaces a cada campo | `role="alert"`, `tabindex="-1"` en el contenedor, enlaces a `#campo` |
| `FormStatus` | Región de estado del envío | `submitting`, `success`, `error` | Dinámico | Bloque bajo el botón; en éxito sustituye solo al formulario (nunca a la página) | `role="status"`/`alert`, sin mover el foco salvo en el éxito |
| `AvailabilityNote` | Disponibilidad | `open`, `closed` | Única | `--text-xs`, punto 8 px + texto | Texto obligatorio; el punto es decorativo |
| `Icon` | Icono SVG | 12 iconos | — | 16/20/24 px, trazo 1.75 | `aria-hidden` salvo que sea la única etiqueta |

### 5.3 Reglas transversales de componentes

1. **Nada de `div` clicable.** Toda acción es `<a>` o `<button>` nativo.
2. **Sin estados nuevos**: los ocho estados del sistema (reposo, hover, foco, activo, deshabilitado, carga, error, éxito) son los únicos.
3. **Sin variantes ad hoc**: si una pantalla "necesita" un botón de otro color, se está rompiendo la jerarquía, no el componente.
4. **Sin props de estilo**: los componentes aceptan variantes y tamaños de la tabla, no `className` con colores.
5. **Todos los iconos son decorativos por defecto** (`aria-hidden="true"`), salvo que sustituyan a una etiqueta.
6. **Todo componente con foco** debe pasar la prueba de anillo visible sobre `--bg-primary` y sobre `--bg-surface`, en ambos temas.

---

## 6. Matriz de estados por pantalla

| Pantalla | Vacío | Carga | Error | Tema oscuro |
|---|---|---|---|---|
| `/` | Sin proyectos → bloque "en construcción"; sin retrato → hero a una columna | No aplica | No aplica | Superficie secundaria y retrato sin filtros |
| `/proyectos/` | Sin resultados por filtro; inventario <2 | No aplica (filtrado síncrono) | No aplica | Chips/badges con borde `--border-strong` |
| Caso de estudio | Sin enlaces → se omite el bloque; extremo de la lista → un solo enlace | No aplica | Slug inexistente → 404 real | Prosa con `--text-secondary` para metadatos |
| `/sobre-mi/` | Habilidades sin área → se omite; datos faltantes → `[PENDIENTE]` | No aplica | No aplica | Retrato sin filtro; aviso de etapa visible |
| `/servicios/` | Menos de 3 servicios → build falla | No aplica | No aplica | Paneles laterales con borde `--border-subtle` |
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
| Las 9 rutas existen con el layout descrito | Recorrido en 320/768/1024/1440 + comparación con los wireframes | `qa` |
| Un solo H1 por página y jerarquía sin saltos | axe + revisión del outline de encabezados | `qa` |
| Un solo control de acento por pantalla | Revisión visual por ruta | `revisor` |
| Menú móvil con foco atrapado, `Escape` y retorno de foco | Prueba manual de teclado a 320 px | `qa` |
| Enlaces del pie operativos sin JS | Prueba con JS desactivado | `qa` |
| Estados vacíos y de error con el texto exacto de esta especificación | Comparación literal | `qa` |
| Ausencia de `[PENDIENTE]` en release | `STRICT_CONTENT=1` | `devops` |
