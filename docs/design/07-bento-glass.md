# 07 · Rediseño Bento Grid Técnico + Glassmorphism Sutil

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `diseno` · **Estado:** propuesto (validación de `lead`, `frontend`, `qa` y `revisor`)
**Base vinculante:** implementación actual en `feat/portfolio-mvp` (React 19 + Vite 7 + Tailwind 4, 9 rutas SSG, WCAG 2.2 AA, Lighthouse 1.00, CSP estricta sin `style` inline, JS ≤ 110 KB gzip).
**Documentos que extiende:** `01-sistema-visual.md`, `tokens.json`, `03-paginas-y-componentes.md`, `04-formulario-y-estados.md`, `05-accesibilidad.md`, `06-handoff-frontend.md`.

> **Vigencia y precedencia.** Este documento sustituye, solo para el rediseño visual, estas reglas anteriores: el máximo de radio de 8 px de `01` §7, la prohibición absoluta de glassmorphism de `01` §14.5, la prohibición de `backdrop-blur` de `06` §4.1 y el `transition-all` prohibido de `01` §10. **Todo lo demás sigue vigente**, en especial: los 14 hex canónicos, la tabla de contrastes C1–C14 y O1–O14, la jerarquía de encabezados, el formulario de `04`, los criterios de `05` y los presupuestos de `06` §11. Si hay conflicto de valores, manda `tokens.json`; si hay conflicto de accesibilidad, manda `05-accesibilidad.md`.

---

## 0. Resumen ejecutivo

El sitio pasa de una estética editorial de líneas finas a un **Bento Grid técnico**: una rejilla de 12 columnas con superficies modulares de radio 16–20 px, bordes de 1 px, tipografía y espacio como protagonistas, y un único material translúcido en la navbar. El acento rojo no aumenta: se concentra en la acción primaria, el foco, el punto de disponibilidad y micro-segmentos de 2 px.

| Decisión | Resultado |
|---|---|
| Material de tarjetas | `bg-surface` + `border-line`; `bg-canvas` para visuales, badges y tiles internos |
| Radios | Controles 12 px · tarjetas 16 px · superficies grandes 20 px · píldoras `full` |
| Elevación | Reposo sin sombra; hover con `translateY(-2px)` + sombra neutra; navbar/diálogo/código con sombra constante |
| Glass | Solo navbar (y, opcionalmente, un chip de estado ≤ 24 caracteres). Nunca en tarjetas, formularios, prosa ni footer |
| Hero | 12 columnas en `lg` (texto 7 / visual 5); rejilla de puntos CSS con desvanecido; ventana de código decorativa |
| Proyectos | Grid de 2 columnas; cabecera geométrica CSS 5:2 consistente y decorativa; sin portadas en la tarjeta |
| Servicios | Grid 2×2; 4 iconos SVG inline; micro-interacción de borde en hover/focus-within |
| Movimiento | 200 ms para controles/tarjetas; 150 ms para nav; `prefers-reduced-motion` elimina desplazamientos y pulso |
| Presupuesto | CSS nuevo ≤ 4 KB gzip (estimado 1 KB); JS +0 KB; 0 fuentes/imágenes nuevas |

---

## 1. Principios del rediseño

1. **Bento estructural, no “cajas redondeadas”.** La composición se decide con la rejilla de 12 columnas y spans intencionales (7/5, 5/4/3, 6/6, 2×2). Si una tarjeta no aporta una unidad de contenido, no existe.
2. **El vidrio es navegación, no decoración.** `backdrop-filter` se usa una sola vez: la cápsula flotante. El contenido vive sobre superficies opacas para que el contraste sea calculable y estable.
3. **Un solo acento.** El rojo `#880000` / `#FF4D4D` sigue siendo escaso: CTA primaria, foco, subrayado activo, punto de disponibilidad y segmento de 2 px. Nunca como fondo de una tarjeta ni como texto sobre vidrio.
4. **La elevación es una respuesta, no un estado permanente.** Las tarjetas y controles están planos en reposo; el hover añade 2 px de elevación y una sombra neutra. La navbar, el diálogo y la ventana de código son las únicas superficies “flotantes” por función.
5. **Técnico y verificable.** Los visuales son CSS puro (puntos, rejilla, geometría, terminal). Cero capturas falsas, cero métricas inventadas, cero testimonios. Lo decorativo se marca `aria-hidden`.
6. **Rendimiento como decisión de diseño.** Una sola capa de blur, gradientes estáticos, 4 SVG de ~300 bytes, sin JS nuevo, sin fuentes ni imágenes nuevas. El LCP sigue siendo el H1 de texto.
7. **Accesibilidad antes que estética.** El foco se dibuja fuera del elemento, los objetivos miden 44×44 px, los bordes funcionales superan 3:1 y ningún estado depende solo del color.
8. **Consistencia con la implementación.** Se conservan el contenedor de 1024 px (`max-w-5xl`), la escala tipográfica, los textos, las rutas y la lógica. El rediseño es una capa visual, no una reescritura.

### 1.1 Cómo se evita el “glass genérico”

| Riesgo del glass genérico | Regla de este rediseño |
|---|---|
| Vidrio en todas las tarjetas | Solo la navbar; como máximo un chip de estado ≤ 24 caracteres |
| Texto blanco sobre una foto borrosa | Nunca hay texto sobre imágenes; el vidrio solo contiene etiquetas cortas |
| Degradados morados/azules y orbes | Cero degradados de color; la paleta es rojo + neutros canónicos |
| Bordes invisibles | Borde de vidrio con 3,58:1 (claro) / 4,33:1 (oscuro) y fallback opaco |
| Dependencia del blur | La información se transmite con texto, borde, sombra y posición; el blur es solo textura |
| Radio de 24–32 px en todo | Escala cerrada 12/16/20/`full`; nada de “burbujas” |
| Sombras de color | Solo sombras negras/neutras derivadas de los tonos canónicos |
| Animación del vidrio | El fondo del vidrio no se anima; el blur no se anima; no hay parallax |

### 1.2 Referencias y anti-referencias

- **Referencia de estructura:** dashboards de ingeniería y documentación técnica con rejilla visible, jerarquía tipográfica y superficies modulares; la navbar se lee como una barra de herramientas flotante, no como un adorno.
- **Referencia de material:** vidrio funcional de sistemas operativos: una cápsula, un borde fino, una sombra suave y contenido nítido detrás.
- **Anti-referencia:** landing de SaaS con tarjetas translúcidas, degradados, iconos de colores, “glass” en cada bloque y texto blanco sobre fondos impredecibles.
- **Anti-referencia:** bento decorativo con tarjetas de alturas arbitrarias, números gigantes y métricas inventadas.

### 1.3 Dirección elegida y alternativa

- **Elegida:** Bento técnico con tarjetas opacas y navbar de vidrio.
- **Alternativa de degradación (aprobada por este documento):** la misma composición con navbar opaca: `bg-canvas`, `border-line-strong`, `shadow-elevated`, sin `backdrop-filter`. Es el fallback de `@supports` y el resultado si Lighthouse o el rendimiento en móvil exigen retirar el blur. No cambia ningún layout, texto ni token de color.

---

## 2. Radios, sombras y elevación

### 2.1 Escala de radios

| Token | Valor | px | Equivalente Tailwind | Uso |
|---|---|---|---|---|
| `--radius-control` | `0.75rem` | 12 | `rounded-control` (= `rounded-xl`) | `button`, `input`, `select`, `textarea`, toggle de tema, botón de menú, enlace CV, tile de icono |
| `--radius-card` | `1rem` | 16 | `rounded-card` (= `rounded-2xl`) | tarjetas de proyecto, servicio, “Cómo trabajo”, CTA, estado vacío, alerta, aside del formulario |
| `--radius-card-lg` | `1.25rem` | 20 | `rounded-card-lg` | ventana de código del hero, banner CTA grande, panel del menú móvil |
| `--radius-full` | `9999px` | — | `rounded-full` | cápsula de navbar, badges, píldora de disponibilidad, puntos |
| `--radius-sm` | `0.25rem` | 4 | `rounded-sm` | checkbox (conserva la affordance cuadrada), código en línea |
| `--radius-xs` / `--radius-md` / `--radius-lg` | 2 / 6 / 8 px | — | `rounded-xs` / `rounded-md` / `rounded-lg` | legado; no se usan en componentes nuevos |

**Reglas**

- Ningún componente nuevo usa radios fuera de esta tabla. Prohibido `rounded-[2px]`, `rounded-[10px]`, `rounded-3xl` o radios mezclados en el mismo borde.
- La cápsula de navbar y las píldoras son las únicas formas `full`; los controles no son círculos.
- El checkbox mantiene 4 px para no confundirse con un radio nativo.
- `--radius-card` en `src/styles/tokens.css` hoy vale `0.25rem`; se cambia a `1rem`. No hay usos de `rounded-card` en el código actual, así que el cambio no produce regresión.

### 2.2 Escala de sombras y elevación

| Nivel | Token | Claro | Oscuro | Uso |
|---|---|---|---|---|
| 0 | `none` | `none` | `none` | Tarjetas y campos en reposo; separación por borde |
| 1 | `--shadow-control` | `0 1px 2px rgba(0, 0, 0, 0.04)` | `0 1px 2px rgba(10, 10, 10, 0.55)` | Hover de campos; sombra casi imperceptible |
| 2 | `--shadow-elevated` | `0 10px 30px -12px rgba(0, 0, 0, 0.16), 0 2px 6px -2px rgba(0, 0, 0, 0.08)` | `0 16px 40px -12px rgba(10, 10, 10, 0.80), inset 0 1px 0 0 rgba(255, 255, 255, 0.06)` | Navbar, diálogo, ventana de código, hover de tarjetas y botones |

**Comportamiento por componente**

| Componente | Reposo | Hover | Foco | Active |
|---|---|---|---|---|
| Tarjeta (proyecto, servicio, enfoque, CTA) | Sin sombra, borde `--border-subtle` | `translateY(-2px)` + `--shadow-elevated` + borde `--border-strong` | El foco va al enlace interno con anillo global | Sin cambio de tamaño |
| Botón primario | `bg-accent`, sin sombra | `bg-accent-hover` + `translateY(-2px)` + `--shadow-elevated` | Anillo 2 px + offset 2 px | Vuelve a `bg-accent` + `translateY(1px)` |
| Botón secundario | Borde `--border-strong`, sin sombra | `bg-surface` + borde `--text-primary` + `translateY(-2px)` + `--shadow-elevated` | Anillo | `bg-surface` + borde 2 px |
| Campo de texto / select / textarea | Borde `--border-strong`, `bg-surface` | `--shadow-control` (sin desplazamiento) | Anillo global; borde se mantiene | Sin cambio de tamaño |
| Navbar | `--shadow-elevated` constante | No aplica | Anillo en enlaces/controles | — |
| Diálogo móvil | `--shadow-elevated` | No aplica | Anillo en enlaces/cerrar | — |

**Reglas**

- La sombra es siempre neutra: negro derivado de `--text-primary` (claro) o de `--bg-primary`/`--text-primary` (oscuro). Prohibidas las sombras de color y `filter: drop-shadow`.
- El hover solo se activa en `@media (hover: hover) and (pointer: fine)`; en táctil no quedan estados “pegados”.
- La elevación nunca cambia el tamaño del elemento ni el layout: solo `transform`, `box-shadow` y `border-color`.
- El `translateY(-2px)` se aplica a tarjetas y botones; **no** a campos, para no desalinear la etiqueta ni el cursor.

### 2.3 Tokens nuevos propuestos

| Token | Claro | Oscuro | Derivación | Equivalente Tailwind | Uso |
|---|---|---|---|---|---|
| `--glass-bg` | `color-mix(in srgb, var(--bg-primary) 84%, transparent)` | `color-mix(in srgb, var(--bg-primary) 88%, transparent)` | `--bg-primary` canónico | `.glass-surface` | Fondo de la navbar |
| `--glass-border` | `color-mix(in srgb, var(--text-secondary) 80%, transparent)` | La misma fórmula; `--text-secondary` cambia de tema | `--text-secondary` canónico | `border-glassline` | Borde de navbar y píldora activa |
| `--glass-blur` | `12px` | `12px` | — | `backdrop-blur-md` | Desenfoque de navbar |
| `--glass-fallback-bg` | `var(--bg-primary)` | `var(--bg-primary)` | `--bg-primary` | — | Fallback opaco |
| `--glass-fallback-border` | `var(--border-strong)` | `var(--border-strong)` | Derivado canónico de 3:1 | — | Fallback opaco |
| `--radius-control` | `0.75rem` | `0.75rem` | — | `rounded-control` | Controles |
| `--radius-card` | `1rem` | `1rem` | — | `rounded-card` | Tarjetas |
| `--radius-card-lg` | `1.25rem` | `1.25rem` | — | `rounded-card-lg` | Superficies grandes |
| `--shadow-control` | `0 1px 2px rgba(0, 0, 0, 0.04)` | `0 1px 2px rgba(10, 10, 10, 0.55)` | Negro / `--bg-primary` | `shadow-control` / `.control` | Hover de campos |
| `--shadow-elevated` | `0 10px 30px -12px rgba(0, 0, 0, 0.16), 0 2px 6px -2px rgba(0, 0, 0, 0.08)` | `0 16px 40px -12px rgba(10, 10, 10, 0.80), inset 0 1px 0 0 rgba(255, 255, 255, 0.06)` | Negro / `--bg-primary` / `--text-primary` | `shadow-elevated` / `.lift` | Tarjetas, navbar, diálogo, código |

**Cumplimiento de la restricción de color**

- No se añade ningún hex nuevo. `--glass-bg` es `--bg-primary` con alfa; `--glass-border` es `--text-secondary` con alfa; las sombras usan negro (`--text-primary` en claro), `#0A0A0A` (`--bg-primary` en oscuro) y blanco (`--text-primary` en oscuro) con alfa.
- Los valores `rgba()` de la tabla son la resolución numérica de los hex canónicos, no colores nuevos:
  - Claro: `rgba(255, 255, 255, 0.84)` = `#FFFFFF`; `rgba(82, 82, 91, 0.80)` = `#52525B`.
  - Oscuro: `rgba(10, 10, 10, 0.88)` = `#0A0A0A`; `rgba(163, 163, 163, 0.80)` = `#A3A3A3`.
- Los 14 hex de `tokens.json` no se renombran, no se aclaran y no se sustituyen. Los tokens nuevos solo derivan de ellos.

### 2.4 Actualización mínima de `tokens.json`

Añadir estas claves a los objetos existentes (`"radius"` y `"shadow"`) y crear el objeto `"glass"`. No se reemplaza el archivo ni se tocan las secciones `"color"` / `"colorDerived"`.

```json
{
  "radius": {
    "--radius-control": "0.75rem",
    "--radius-card": "1rem",
    "--radius-card-lg": "1.25rem"
  },
  "shadow": {
    "light": {
      "--shadow-control": "0 1px 2px rgba(0, 0, 0, 0.04)",
      "--shadow-elevated": "0 10px 30px -12px rgba(0, 0, 0, 0.16), 0 2px 6px -2px rgba(0, 0, 0, 0.08)"
    },
    "dark": {
      "--shadow-control": "0 1px 2px rgba(10, 10, 10, 0.55)",
      "--shadow-elevated": "0 16px 40px -12px rgba(10, 10, 10, 0.80), inset 0 1px 0 0 rgba(255, 255, 255, 0.06)"
    }
  },
  "glass": {
    "light": {
      "--glass-bg": "color-mix(in srgb, var(--bg-primary) 84%, transparent)",
      "--glass-border": "color-mix(in srgb, var(--text-secondary) 80%, transparent)",
      "--glass-blur": "12px",
      "--glass-fallback-bg": "var(--bg-primary)",
      "--glass-fallback-border": "var(--border-strong)"
    },
    "dark": {
      "--glass-bg": "color-mix(in srgb, var(--bg-primary) 88%, transparent)",
      "--glass-border": "color-mix(in srgb, var(--text-secondary) 80%, transparent)",
      "--glass-blur": "12px",
      "--glass-fallback-bg": "var(--bg-primary)",
      "--glass-fallback-border": "var(--border-strong)"
    },
    "resolved": {
      "light": {
        "--glass-bg": "rgba(255, 255, 255, 0.84)",
        "--glass-border": "rgba(82, 82, 91, 0.80)"
      },
      "dark": {
        "--glass-bg": "rgba(10, 10, 10, 0.88)",
        "--glass-border": "rgba(163, 163, 163, 0.80)"
      }
    }
  }
}
```

Notas de aplicación:

- Subir `meta.version` a `1.1.0` y actualizar `meta.date`; el resto de metadatos no cambia.
- Actualizar `shadow.allowedUsage` para documentar `--shadow-control` (hover de campos) y `--shadow-elevated` (tarjetas, navbar, diálogo, código).
- `--glass-border` se repite por tema porque `tokens.json` es estático; en CSS la fórmula es única y sigue a `--text-secondary`.
- El bloque `"resolved"` es para `qa`: permite medir el píxel compuesto sin interpretar `color-mix`.

### 2.5 Actualización mínima de `src/styles/tokens.css`

```css
@theme {
  --radius-control: 0.75rem;
  --radius-card: 1rem;
  --radius-card-lg: 1.25rem;
  --radius-full: 9999px;
}

:root {
  --header-height: 4rem;
  --duration-0: 0ms;
  --duration-fast: 100ms;
  --duration-base: 150ms;
  --duration-slow: 200ms;
  --duration-slower: 300ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);
  --elevation-control: 0 1px 2px rgba(0, 0, 0, 0.04);
  --elevation-elevated:
    0 10px 30px -12px rgba(0, 0, 0, 0.16),
    0 2px 6px -2px rgba(0, 0, 0, 0.08);
  --glass-bg: color-mix(in srgb, var(--bg-primary) 84%, transparent);
  --glass-border: color-mix(in srgb, var(--text-secondary) 80%, transparent);
  --glass-blur: 12px;
}

@media (min-width: 64rem) {
  :root {
    --header-height: 4.5rem;
  }
}

[data-theme='dark'] {
  --elevation-control: 0 1px 2px rgba(10, 10, 10, 0.55);
  --elevation-elevated:
    0 16px 40px -12px rgba(10, 10, 10, 0.80),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.06);
  --glass-bg: color-mix(in srgb, var(--bg-primary) 88%, transparent);
}

@theme inline {
  --shadow-control: var(--elevation-control);
  --shadow-elevated: var(--elevation-elevated);
  --color-glassline: var(--glass-border);
  --color-scrim: var(--overlay-scrim);
}
```

Reglas de implementación:

- **Eliminar** la línea `--radius-card: 0.25rem;` del `@theme inline` actual y sustituirla por los tres radios de arriba.
- No duplicar los 14 colores ni los 4 derivados; siguen exactamente como están.
- El token público es `--shadow-elevated`; el valor crudo se guarda en `--elevation-elevated` para poder mapearlo con `@theme inline` sin autorreferencia. Lo mismo aplica a `--shadow-control` / `--elevation-control`.
- Si `@theme inline` no genera `shadow-elevated` en el build, usar la clase `.elevated` definida en `base.css` (ver §7.1). No inventar valores en el componente.
- Verificar en el CSS generado que `shadow-elevated` usa `var(--elevation-elevated)` y no un valor estático; el tema oscuro debe cambiar la sombra.

---

## 3. Glassmorphism seguro

### 3.1 Fórmula exacta

```css
.glass-surface,
.glass-pill {
  background-color: var(--glass-bg);
  background-clip: padding-box;
  border: 1px solid var(--glass-border);
  -webkit-backdrop-filter: blur(var(--glass-blur));
  backdrop-filter: blur(var(--glass-blur));
  color: var(--text-primary);
}

.glass-surface {
  border-radius: var(--radius-full);
  box-shadow: var(--elevation-elevated);
}

.glass-pill {
  border-radius: var(--radius-full);
}
```

- `--glass-bg` claro: blanco al 84 %; oscuro: `#0A0A0A` al 88 %. No se usa `background` con gradiente, imagen ni `linear-gradient`.
- `--glass-border` claro: `#52525B` al 80 %; oscuro: `#A3A3A3` al 80 %. Es el mínimo que mantiene 3:1 sobre el vidrio compuesto.
- `backdrop-filter: blur(12px)` es el único filtro. No hay `saturate`, `brightness`, `contrast` ni `drop-shadow`.
- `background-clip: padding-box` evita que el fondo se derrame bajo el borde semitransparente.
- La navbar añade `box-shadow: var(--elevation-elevated)`. El resto del glass no usa sombra adicional.

### 3.2 Fallbacks

```css
/* 1. Navegador sin backdrop-filter */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass-surface,
  .glass-pill {
    background-color: var(--bg-primary);
    border-color: var(--border-strong);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

/* 2. Navegador sin color-mix */
@supports not (background: color-mix(in srgb, currentColor 50%, transparent)) {
  .glass-surface,
  .glass-pill {
    background-color: var(--bg-primary);
    border-color: var(--border-strong);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

/* 3. Preferencias de transparencia/contraste */
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .glass-surface,
  .glass-pill {
    background-color: var(--bg-primary);
    border-color: var(--border-strong);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

/* 4. Alto contraste forzado */
@media (forced-colors: active) {
  .glass-surface,
  .glass-pill {
    background-color: Canvas;
    border: 1px solid CanvasText;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: none;
  }
}
```

**Regla de oro:** el fallback es siempre **opaco** (`--bg-primary`) con borde `--border-strong`; nunca un vidrio más transparente. Si el blur desaparece, la navbar sigue siendo reconocible por el borde, la sombra y la posición.

### 3.3 Contraste calculado (peor caso)

Método: luminancia relativa WCAG 2.2 sobre sRGB; composición alfa en espacio sRGB de 8 bits (`C = α·F + (1−α)·B`), redondeada a 8 bits. Los ratios se calcularon con los hex canónicos; no son estimaciones.

> **Nota:** los hex como `#D6D6D6`, `#ECD6D6`, `#272727`, `#6C6C74`, etc. son **composites calculados** para verificar el contraste; no son tokens, no se declaran en CSS y no se usan como color de interfaz. El CSS real solo contiene `color-mix()`/`rgba()` derivados de los 14 canónicos.

**Peor caso claro:** el vidrio (blanco al 84 %) sobre el contenido más oscuro posible, `--text-primary` `#000000` → `#D6D6D6`. También se mide sobre el relleno de acento `#880000` → `#ECD6D6`.
**Peor caso oscuro:** el vidrio (`#0A0A0A` al 88 %) sobre el contenido más claro posible, `--text-primary` `#FFFFFF` → `#272727`.

| # | Primer plano | Fondo compuesto | Ratio | Mínimo | Resultado | Uso / restricción |
|---|---|---|---|---|---|---|
| G1 | `--text-primary` `#000000` | vidrio claro sobre negro `#D6D6D6` | **14,45:1** | 4,5 | Cumple | Marca y enlaces de navbar |
| G2 | `--text-secondary` `#52525B` | `#D6D6D6` | **5,32:1** | 4,5 | Cumple | Enlaces inactivos, metadatos |
| G3 | `--focus-ring` `#880000` | `#D6D6D6` | **7,06:1** | 3 | Cumple | Anillo de foco sobre vidrio |
| G4 | `--accent-text` `#880000` | `#D6D6D6` | **7,06:1** | 4,5 | Cumple | **Prohibido como texto** (regla de consistencia); solo subrayado/icono |
| G5 | `--glass-border` efectivo `#6C6C74` | `#D6D6D6` | **3,58:1** | 3 | Cumple | Borde de la cápsula |
| G6 | `--text-secondary` `#52525B` | vidrio claro sobre acento `#ECD6D6` | **5,58:1** | 4,5 | Cumple | Navbar si pasa sobre un CTA |
| G7 | `--text-primary` `#000000` | `#ECD6D6` | **15,16:1** | 4,5 | Cumple | Marca sobre CTA |
| G8 | `--glass-border` efectivo `#75757C` | `--bg-primary` `#FFFFFF` | **4,57:1** | 3 | Cumple | Borde de la cápsula sobre página |
| G9 | `--glass-border` efectivo `#73737B` | `--bg-surface` `#F8F9FA` | **4,46:1** | 3 | Cumple | Borde sobre tarjeta |
| G10 | `--text-primary` `#FFFFFF` | vidrio oscuro sobre blanco `#272727` | **14,94:1** | 4,5 | Cumple | Marca y enlaces de navbar |
| G11 | `--text-secondary` `#A3A3A3` | `#272727` | **5,92:1** | 4,5 | Cumple | Enlaces inactivos, metadatos |
| G12 | `--focus-ring` `#FF4D4D` | `#272727` | **4,57:1** | 3 | Cumple | Anillo de foco sobre vidrio |
| G13 | `--accent-text` `#FF4D4D` | `#272727` | **4,57:1** | 4,5 | Cumple por 0,07 | **Prohibido como texto**: sin margen; a 86 % baja a 4,27:1 |
| G14 | `--glass-border` efectivo `#8A8A8A` | `#272727` | **4,33:1** | 3 | Cumple | Borde de la cápsula |
| G15 | `--glass-border` efectivo `#848484` | `--bg-primary` `#0A0A0A` | **5,29:1** | 3 | Cumple | Borde sobre página oscura |
| G16 | `--glass-border` efectivo `#868686` | `--bg-surface` `#141414` | **5,06:1** | 3 | Cumple | Borde sobre tarjeta oscura |

**Superficies opacas usadas por los componentes nuevos** (referencia rápida; los pares base están en `01` §3.4):

| # | Primer plano | Fondo | Ratio claro | Ratio oscuro | Uso |
|---|---|---|---|---|---|
| N1 | `--text-primary` | `--bg-primary` | 21,00:1 | 19,80:1 | Texto principal |
| N2 | `--text-secondary` | `--bg-primary` | 7,73:1 | 7,85:1 | Metadatos |
| N3 | `--text-primary` | `--bg-surface` | 19,92:1 | 18,42:1 | Texto de tarjeta, código |
| N4 | `--text-secondary` | `--bg-surface` | 7,33:1 | 7,30:1 | Resumen, badges, disponibilidad |
| N5 | `--accent-text` | `--bg-primary` | 10,26:1 | 6,05:1 | Enlaces, errores |
| N6 | `--accent-text` | `--bg-surface` | 9,73:1 | 5,63:1 | Enlaces y errores en tarjeta |
| N7 | `--accent-on-strong` | `--accent-primary` / `--accent-hover` | 10,26 / 13,42 | 10,26 / 7,20 | Botón primario |
| N8 | `--border-strong` | `--bg-primary` / `--bg-surface` | 3,26 / 3,09 | 3,74 / 3,48 | Bordes de campo y hover de tarjeta |
| N9 | `--focus-ring` | `--bg-primary` / `--bg-surface` | 10,26 / 9,73 | 6,05 / 5,63 | Foco |
| N10 | `--accent-text` (punto 8 px) | `--bg-surface` | 9,73:1 | 5,63:1 | Punto de disponibilidad (no texto) |

### 3.4 Umbrales de opacidad (restricciones duras)

| Par | Umbral calculado | Valor elegido | Margen | Restricción |
|---|---|---|---|---|
| `--text-secondary` sobre vidrio claro | α ≥ 77,5 % | 84 % | 6,5 pts | No bajar de 84 %; por debajo de 77,5 % falla 4,5:1 |
| `--text-secondary` sobre vidrio oscuro | α ≥ 80,3 % | 88 % | 7,7 pts | No bajar de 88 % |
| `--accent-text` sobre vidrio oscuro | α ≥ 87,6 % para 4,5:1 | 88 % | 0,4 pts | **Prohibido como texto**; solo subrayado/icono (≥3:1) |
| Borde de vidrio | α ≥ 70,9 % para 3:1 | 80 % | 9,1 pts | No bajar de 80 %; a 65 % el borde cae a ~2,7:1 |

**Consecuencia:** la opacidad del vidrio no es una preferencia estética; es un requisito de contraste. Si el diseño “necesita” más transparencia, se cambia el texto a `--text-primary` y se recalcula; no se baja el alfa.

### 3.5 Dónde se permite y dónde se prohíbe

| Superficie | ¿Vidrio? | Motivo |
|---|---|---|
| Navbar cápsula | **Sí, único uso principal** | Barra de herramientas flotante; contiene solo etiquetas cortas |
| Chip de estado ≤ 24 caracteres | Opcional (`.glass-pill`) | Superficie de acento pequeña; nunca texto largo |
| Tarjetas de proyecto / servicio / enfoque / CTA | **No** | Contienen párrafos, listas y enlaces; el contraste debe ser estable |
| Hero (texto y ventana de código) | **No** | El texto y el código van sobre `--bg-canvas` / `--bg-surface` |
| Formulario, errores, éxito, ayudas | **No** | El error y el foco deben medirse sobre un fondo opaco |
| Footer, prosa, privacidad, 404 | **No** | Bloques de texto largo |
| Menú móvil (`<dialog>`) | **No** | El panel es opaco `--bg-primary`; solo el `::backdrop` es scrim |
| Botones y campos | **No** | Son controles; usan `--bg-surface` / `--bg-primary` y borde funcional |

**Regla cuantitativa:** si una superficie contiene más de 2 líneas de texto a `--text-base` o un párrafo de más de 80 caracteres, no puede ser vidrio. La navbar es la única excepción porque solo contiene etiquetas de 1–2 palabras.

---

## 4. Especificación por pantalla y componente

### 4.1 Navbar cápsula

**Wireframe (≥ 1024 px)**

```text
[ 8 px de aire superior ]
╭──────────────────────────────────────────────────────────────╮
│ Sebastián Quintero  ·  Inicio  Proyectos  Sobre mí  Servicios │
│                         Contacto        [◐]  [CV]           │
╰──────────────────────────────────────────────────────────────╯
```

**Wireframe (< 1024 px)**

```text
[ 8 px ]
╭──────────────────────────────────────────╮
│ Sebastián Quintero          [◐]  [Menú]  │
╰──────────────────────────────────────────╯
```

| Aspecto | Especificación |
|---|---|
| Posición | `<header class="sticky top-0 z-20 px-5 pt-2 sm:px-8">`; la cápsula queda a 8 px del borde superior |
| Altura | Cápsula `h-14` (56 px) < `lg`; `lg:h-16` (64 px) ≥ `lg`. `--header-height` sigue en 64/72 px, porque 8 + 56 = 64 y 8 + 64 = 72 |
| Ancho | `mx-auto w-full max-w-5xl` (1024 px), igual que `Container`; no se ensancha |
| Forma | `rounded-full glass-surface`; `px-2 sm:px-3 lg:px-4`; sin `overflow-hidden` (el foco no se recorta) |
| Fondo | `--glass-bg` (84/88 %), `backdrop-filter: blur(12px)`, borde `--glass-border`, sombra `--elevation-elevated` |
| Contenido < `lg` | Marca · toggle de tema · botón “Menú” |
| Contenido ≥ `lg` | Marca · nav principal · toggle de tema · enlace CV |
| Marca | `<Link to="/">` con `min-h-11 inline-flex min-w-0 items-center text-sm font-semibold tracking-tight text-ink no-underline`; subtítulo `/ desarrollador web` oculto < `sm`; `truncate` como red de seguridad |
| Nav | `<nav aria-label="Navegación principal">`; enlaces `min-h-11 rounded-full border border-transparent px-3 text-sm font-medium text-ink-muted no-underline transition-colors duration-150 hover:bg-surface hover:text-ink` |
| Enlace activo | `aria-current="page"` (lo aporta `NavLink`) + `bg-surface text-ink font-semibold no-underline border border-glassline`; el estado no depende solo del color |
| Toggle de tema | 44×44, `control h-11 w-11 rounded-control border border-glassline text-ink hover:bg-surface`, icono 20 px; nombre accesible “Tema oscuro”; `aria-pressed` |
| Enlace CV | `control min-h-11 rounded-control border border-glassline px-3 text-sm font-medium text-ink no-underline hover:bg-surface`; visible “CV”, nombre accesible “Descargar CV en PDF”; no es botón de acento |
| Botón “Menú” | `control min-h-11 rounded-control border border-glassline px-3 text-sm font-medium text-ink hover:bg-surface lg:hidden`; `aria-expanded`, `aria-controls="menu-movil"` |
| Foco | Anillo global 2 px + offset 2 px; el enlace de nav tiene `gap-2` (8 px) para que el anillo no toque al vecino; contraste 7,06:1 / 4,57:1 sobre vidrio |
| Scroll | Sin JS: el vidrio, el borde y la sombra son constantes; la cápsula no se encoge, no cambia de opacidad y no se anima. El contenido pasa por debajo y el blur lo insinúa |
| Scroll de anclas | `scroll-padding-top: calc(var(--header-height) + 1rem)` en `html`; la cápsula no tapa `#contenido` |
| `z-index` | `z-20` de Tailwind = 20 = `--z-sticky`; sin `z-[...]` |

**Menú móvil (`<dialog>` nativo)**

| Aspecto | Especificación |
|---|---|
| Elemento | `<dialog id="menu-movil" aria-label="Menú de navegación">` abierto con `showModal()`; foco atrapado y `Escape` nativos |
| Panel | `.mobile-menu`: `width: min(100% - 2rem, 24rem)`, `margin: 5rem auto auto`, `max-height: calc(100dvh - 6rem)`, `overflow-y: auto`, `border-radius: var(--radius-card-lg)`, `border: 1px solid var(--border-strong)`, `background: var(--bg-primary)`, `box-shadow: var(--elevation-elevated)` |
| Velo | `::backdrop { background: var(--overlay-scrim); }`; sin blur (rendimiento y contraste) |
| Contenido | Botón “Cerrar” 44×44 arriba a la derecha · enlaces `no-underline` con separadores de 1 px `--border-subtle`, alto mínimo 48 px · botón “Descargar CV en PDF” secundario `no-underline`, ancho completo |
| Foco al abrir | Primer enlace de navegación (no el panel); `Shift+Tab` llega al botón “Cerrar” |
| Cierre | `Escape`, “Cerrar” o clic en el velo; el foco vuelve al botón “Menú” |
| Scroll | Clase `.scroll-locked { overflow: hidden; }` en `<html>` o `<body>`; se retira al cerrar. **No** usar `style` inline |
| Responsive | Solo < 1024 px; a ≥ 1024 px el diálogo no se abre y no está en el árbol de accesibilidad |
| Enlace activo | `aria-current="page"` + `bg-surface text-ink font-semibold`; sin depender solo del color |

**Breakpoint:** la nav completa aparece en `lg` (1024 px), no en `md` (768 px). La implementación actual usa `md`; el cambio es necesario para que la cápsula con 5 enlaces + CV + tema no desborde y para alinear con `05` §4. Es un cambio de comportamiento declarado en §10.

### 4.2 Hero (Home)

**Wireframe (≥ 1024 px)**

```text
╭─ hero-grid ──────────────────────────────────────────────────╮
│ [texto 7 col]                         [visual 5 col]         │
│ Desarrollador web · Estudiante         ╭─────────────────╮   │
│ Sebastián Quintero                     │ ● ● ●  enfoque.ts│   │
│ [propuesta de valor]                   │ const enfoque = {│   │
│ [Ver proyectos] [Hablemos]             │   base: ...      │   │
│ Descargar CV en PDF                    │   stack: [...]   │   │
│ (• Disponible para ...)                │   salida: 'SSG'  │   │
│                                        ╰─────────────────╯   │
╰──────────────────────────────────────────────────────────────╯
```

| Aspecto | Especificación |
|---|---|
| Sección | `<section class="relative"><Container class="hero-grid py-16 sm:py-24">`; sin `border-b`; el aire separa |
| Rejilla | `grid gap-10 lg:grid-cols-12 lg:items-center`; texto `lg:col-span-7`; visual `lg:col-span-5` |
| Orden DOM | Texto primero, visual después; en móvil el visual queda debajo de los CTA y de la disponibilidad |
| Eyebrow | `font-mono text-xs uppercase tracking-widest text-ink-muted`; contenido existente `profile.role · profile.location` |
| H1 | `mt-4 text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl`; es el LCP de texto; no se cambia el texto. `leading-[1.05]` es el valor existente del H1, no un arbitrario nuevo |
| Entradilla | `mt-6 max-w-2xl text-lg leading-relaxed text-ink-muted sm:text-xl`; `profile.valueProposition` |
| CTA | `mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center`; “Ver proyectos” primario; “Hablemos” secundario; CV como enlace de texto con icono `download` |
| Disponibilidad | Píldora `mt-6 inline-flex max-w-full items-start gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs leading-relaxed text-ink-muted`; texto `profile.availability`; punto 8 px `bg-accent-text` con `.pulse-dot`; `aria-hidden` en el punto |
| Visual | `mx-auto w-full max-w-md lg:mx-0`; ventana de código; `aria-hidden="true"`; sin imágenes |
| Rejilla de puntos | `.hero-grid` con `radial-gradient` de puntos al 18 % de `--text-secondary`, `background-size: 24px` (28 px ≥ 768) y desvanecido con `linear-gradient` hacia `--bg-primary`; `z-index: -1`; `pointer-events: none` |
| Fondo | `--bg-canvas`; sin gradientes de color; el único degradado es el desvanecido de los puntos hacia el fondo canónico |

**CSS de la rejilla de puntos (exacto)**

```css
.hero-grid {
  position: relative;
  isolation: isolate;
}

.hero-grid::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image: radial-gradient(
    circle at center,
    color-mix(in srgb, var(--text-secondary) 18%, transparent) 1px,
    transparent 1.5px
  );
  background-size: 24px 24px;
}

.hero-grid::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image:
    linear-gradient(to right, var(--bg-primary) 0%, var(--bg-primary) 38%, transparent 82%),
    linear-gradient(to bottom, transparent 55%, var(--bg-primary) 100%);
}

@media (min-width: 48rem) {
  .hero-grid::before {
    background-size: 28px 28px;
  }
}
```

- Los puntos son decorativos; no hay texto alternativo ni `aria-label`.
- El desvanecido usa `--bg-primary`, no un hex; en oscuro se funde con `#0A0A0A`.
- La capa `z-index: -1` queda detrás del contenido por `isolation: isolate`; no tapa la ventana de código ni los CTA.
- En móvil, el texto puede cruzar la zona de puntos; el peor caso de contraste del texto secundario sobre un punto (#E4E4E6 claro / #242424 oscuro) sigue por encima de 5,9:1.

**Ventana de código (visual decorativo)**

| Aspecto | Especificación |
|---|---|
| Contenedor | `rounded-card-lg border border-line bg-surface shadow-elevated overflow-hidden` |
| Barra superior | `flex h-10 items-center gap-2 border-b border-line bg-canvas px-4`; tres puntos `h-2 w-2 rounded-full bg-line-strong`; archivo `font-mono text-xs text-ink-muted` “enfoque.ts” |
| Código | `<pre aria-hidden="true" class="overflow-hidden p-4 font-mono text-xs leading-6 text-ink sm:p-6">`; líneas cortas para 320 px: `const enfoque = {`, `base: 'accesibilidad',`, `stack: ['React', 'TS', 'Vite'],`, `salida: 'SSG',`, `}` |
| Color del código | `const` en `text-accent-text`; cadenas en `text-ink`; puntuación en `text-ink-muted`; todo sobre `bg-surface` (9,73:1 / 5,63:1 para el acento; 7,33:1 / 7,30:1 para el secundario) |
| Píldoras inferiores | `mt-4 flex flex-wrap gap-2`; `rounded-full border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-muted`; “React”, “TypeScript”, “Vite” |
| Accesibilidad | Todo el componente `aria-hidden="true"`; no es focusable; no es la única fuente de la información (el stack está en proyectos/habilidades) |
| Prohibiciones | Sin imágenes, sin iconos de colores, sin métricas (“Lighthouse 100”, “3 años”), sin testimonios, sin `style` inline, sin librería de resaltado |

**Responsive del hero**

| Ancho | Comportamiento |
|---|---|
| 320 | Una columna; CTA apilados a ancho completo; H1 36 px; píldora de disponibilidad multilínea con extremos redondeados; ventana de código debajo, ancho completo, sin scroll horizontal |
| 360 | Igual; los CTA pueden ir en fila si el texto cabe; el visual sigue debajo |
| 768 | Una columna; más aire (`py-24`); visual `max-w-md` centrado; el código muestra las 3 píldoras |
| 1024 | 12 columnas 7/5; visual a la derecha; el H1 puede ocupar 2 líneas; navbar completa |
| 1440 | Contenedor 1024 px centrado; misma composición; sin más columnas |

### 4.3 “Cómo trabajo” (Bento de 3 tarjetas)

- **Datos:** `profile.approach` (3 cadenas existentes). No se añade copy.
- **Marcado:** `<section aria-labelledby="enfoque">` → H2 `id="enfoque"` “Cómo trabajo” → `<ol class="mt-8 grid list-none gap-5 md:grid-cols-2 lg:grid-cols-12">` → 3 `<li>`.
- **H2:** `text-2xl font-semibold tracking-tight text-ink` (antes era un H2 de 12 px; se sube para que la sección tenga la misma jerarquía que “Proyectos” y “Servicios”).
- **Tarjetas:** `lift rounded-card border border-line bg-surface p-6 hover:border-line-strong lg:p-8`; `.lift` encapsula `transition: all 200ms`, `translateY(-2px)` y `shadow-elevated` en hover.
- **Spans Bento:** en `lg`, `5 / 4 / 3` columnas (`lg:col-span-5`, `lg:col-span-4`, `lg:col-span-3`); en `md`, las dos primeras a 1 columna y la tercera `md:col-span-2`; en base, 1 columna.
- **Número:** píldora `inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-canvas font-mono text-xs text-accent-text`; contenido `01`, `02`, `03`; `aria-hidden="true"` porque el `<ol>` ya comunica el orden.
- **Texto:** `mt-4 text-base leading-relaxed text-ink`; el número es el único acento de la tarjeta.
- **Hover:** eleva 2 px, sombra neutra y borde `--border-strong`; no cambia el color del texto ni el fondo. El foco no aplica a la tarjeta (no es interactiva); si se añade un enlace, el foco va a él.
- **Estados:** no hay vacío; `approach` tiene 3 elementos por contrato. Si faltara, la sección se omite (no se inventan tarjetas).

### 4.4 Tarjetas de proyecto y cabecera geométrica

**Wireframe**

```text
╭──────────────────────────────╮
│  [patrón geométrico CSS 5:2] │  ← decorativo, aria-hidden
├──────────────────────────────┤
│ Académico · 2025 · Destacado │
│ Título del proyecto          │  ← enlace, H2/H3 según contexto
│ Resumen ≤ 160 caracteres     │
│ [React] [TypeScript] [MySQL] │
│ Ver caso de estudio →        │
╰──────────────────────────────╯
```

| Aspecto | Especificación |
|---|---|
| Tarjeta | `<article class="lift flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface hover:border-line-strong">` |
| Cabecera | `<div aria-hidden="true" class="project-visual">` con `aspect-ratio: 5 / 2`, `bg-canvas`, rejilla de 24 px con `--border-subtle` al 70 %, línea vertical de 2 px `--accent-text` al 25 % y círculo de 1 px `--border-strong` al 60 % |
| Contenido | `flex flex-1 flex-col p-6`; el enlace “Ver caso de estudio” queda abajo con `mt-auto` |
| Meta | `font-mono text-xs text-ink-muted`; tipo y año existentes; “Destacado” como píldora `rounded-full border border-accent-text px-2 py-0.5 text-accent-text` (sin relleno) |
| Título | `mt-3 text-lg font-semibold leading-snug text-ink`; enlace con `inline-flex min-h-11 items-center text-ink no-underline hover:underline` |
| Resumen | `mt-2 flex-1 text-sm leading-relaxed text-ink-muted` |
| Tecnologías | `mt-4 flex flex-wrap gap-2`; píldoras `rounded-full border border-line bg-canvas px-3 py-1 font-mono text-xs text-ink-muted` |
| Enlace final | `mt-5 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text`; texto visible “Ver caso de estudio” + `<span class="sr-only">: {project.title}</span>` para distinguir enlaces repetidos |
| Portada | **No se usa `cover` en la tarjeta.** La cabecera geométrica es decorativa y consistente; la portada real se reserva para `/proyectos/<slug>/` |
| Accesibilidad | La cabecera es `aria-hidden`; no contiene texto; el título y el resumen son la información. El foco va al título o al enlace final, ambos con anillo visible |

**CSS de la cabecera geométrica (exacto)**

```css
.project-visual {
  position: relative;
  aspect-ratio: 5 / 2;
  overflow: hidden;
  border-radius: var(--radius-card) var(--radius-card) 0 0;
  background-color: var(--bg-primary);
  background-image:
    linear-gradient(to right, color-mix(in srgb, var(--border-subtle) 70%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in srgb, var(--border-subtle) 70%, transparent) 1px, transparent 1px);
  background-size: 24px 24px;
}

.project-visual::before {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline-start: 25%;
  width: 2px;
  background-color: var(--accent-text);
}

.project-visual::after {
  content: '';
  position: absolute;
  inset-block-start: 50%;
  inset-inline-end: 12%;
  width: 32%;
  aspect-ratio: 1;
  transform: translateY(-50%);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-full);
}
```

- El patrón es idéntico en todas las tarjetas: no hay variación por proyecto, ni `style` inline, ni `:nth-child` con colores.
- Las líneas de rejilla son decorativas (1,27:1 / 1,31:1); el círculo y la línea de acento superan 3:1 si se consideran gráficos.
- `overflow: hidden` recorta el patrón en las esquinas superiores; el foco de los enlaces vive en el contenido y no se recorta.
- En el Home, el enlace “Ver los N proyectos” del encabezado de la sección usa `inline-flex min-h-11 items-center text-sm font-semibold text-accent-text`; no es un botón y no compite con el primario del hero.

**Estados del Home**

| Estado | Comportamiento |
|---|---|
| Sin proyectos publicados | Bloque `rounded-card border border-line bg-surface p-8` con el texto existente “Portafolio en construcción: estoy publicando los primeros casos de estudio.” y un enlace a `/servicios/`; nunca tarjetas vacías ni proyectos ficticios |
| Sin disponibilidad definida | Se omite la píldora completa; no se deja un hueco |
| Sin retrato | No aplica al rediseño: el hero no usa retrato; la ventana de código se mantiene |
| Sin CV | Se omite el enlace; `STRICT_CONTENT=1` falla el release (el CV es obligatorio) |
| Carga / error | No aplican: HTML pre-renderizado; la única carga es la del formulario y las imágenes del caso de estudio |

### 4.5 `/proyectos/` — Listado

| Elemento | Especificación |
|---|---|
| Cabecera | `header.max-w-2xl` con eyebrow “Trabajo”, H1 “Proyectos” `text-3xl sm:text-4xl`, lead `text-base text-ink-muted`; sin banner ni vidrio |
| Filtros | `mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center`; `<label>` visible; `<select>` `control min-h-11 rounded-control border border-line-strong bg-surface px-4 py-2.5 text-base text-ink`; estado `role="status"` `text-sm text-ink-muted` |
| Limpiar filtro | Solo cuando hay filtro activo o no hay resultados, como hoy; `control min-h-11 rounded-control border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface`; 44 px |
| Grid | `mt-8 grid gap-5 md:grid-cols-2`; 2 columnas en `md` y `lg`; 1 en móvil; no hay 3 columnas |
| Tarjeta | La de §4.4, con cabecera geométrica y píldoras |
| Sin resultados | `rounded-card border border-line bg-surface p-8`; H2 y texto existentes; botón “Limpiar filtro” secundario; sin vidrio |
| Listado incompleto | Nota `rounded-card border border-line bg-surface p-4` con barra izquierda de 2 px `--accent-text` (no `--accent-primary`, que falla 3:1 en oscuro) y el texto existente |
| CTA primaria | Ninguna; la página no tiene acción de acento. Los enlaces de tarjeta son los recorridos |
| Accesibilidad | Filtro nativo, `role="status"`, enlaces de tarjeta con nombre distinguido; la cabecera geométrica es decorativa |

### 4.6 `/servicios/` — Grid 2×2 con iconos SVG

**Wireframe**

```text
H1 Servicios
lead existente
╭─────────────────────────╮  ╭─────────────────────────╮
│ [icono] Landing page    │  │ [icono] Sitio estático  │
│ audiencia               │  │ audiencia               │
│ Incluye / No incluye    │  │ Incluye / No incluye    │
│ Proceso · precio · CTA  │  │ Proceso · precio · CTA  │
╰─────────────────────────╯  ╰─────────────────────────╯
╭─────────────────────────╮  ╭─────────────────────────╮
│ [icono] Auditoría       │  │ [icono] Corrección bugs │
│ ...                     │  │ ...                     │
╰─────────────────────────╯  ╰─────────────────────────╯
```

| Aspecto | Especificación |
|---|---|
| Grid | `mt-10 grid gap-5 md:grid-cols-2`; 2×2 desde 768 px; 1 columna en móvil; 2 columnas en 1024/1440 |
| Tarjeta | `<article id={service.id} aria-labelledby="servicio-<id>" class="service-card lift flex h-full flex-col rounded-card border border-line bg-surface p-6 hover:border-line-strong lg:p-8">` |
| Icono | Tile 44×44 `rounded-control border border-line bg-canvas text-ink`; SVG 24×24 `stroke="currentColor" stroke-width="1.75" fill="none"`; `aria-hidden="true"`; el H2 nombra el servicio |
| Cabecera | `flex items-start gap-4`; H2 `id="servicio-{service.id}"` `text-xl font-semibold text-ink`; `timeframe` existente en `font-mono text-xs text-ink-muted` |
| Audiencia | `mt-3 text-sm leading-relaxed text-ink-muted` |
| Incluye / No incluye | `mt-6 grid gap-6 lg:grid-cols-2`; H3 `text-xs font-semibold uppercase tracking-widest text-ink-muted`; `<ul>` `mt-2 space-y-1 text-sm text-ink`; marcador `+` / `−` `aria-hidden` en `text-accent-text` / `text-ink-muted` |
| Proceso | `mt-6`; H3; `<ol>` `flex flex-wrap gap-x-4 gap-y-2 text-sm text-ink`; números `font-mono text-xs text-ink-muted` |
| Pie | `mt-auto border-t border-line pt-5`; precio `text-sm text-ink-muted`; CTA secundario “Consultar {servicio}” `lift min-h-11 rounded-control border border-line-strong px-4 text-sm font-semibold text-ink no-underline hover:border-ink`; en `lg` puede ir en fila con el precio |
| Micro-interacción | Segmento de 2 px `--accent-text` de 48 px en el borde superior izquierdo; `transform: scaleX(0)` → `scaleX(1)` en `:hover` y `:focus-within`; 200 ms; sin cambio de layout |
| CTA primaria | Ninguna en la página; los CTA de servicio son secundarios y llevan a `/contacto/?motivo=freelance&servicio=<id>` |
| Accesibilidad | `<article>` con H2; listas reales; icono decorativo; el CTA incluye el nombre del servicio en el texto visible |

**Resumen de servicios en el Home:** se reutiliza el mismo grid 2×2 con tarjetas compactas (`rounded-card border-line bg-surface p-6`): icono 44×44, H3 con el nombre, audiencia y sin CTA interno. La sección deja de ser una banda `bg-surface`; las tarjetas son `bg-surface` sobre `bg-canvas` para mantener el mismo material que proyectos y enfoque. El botón “Ver servicios y proceso” queda debajo como secundario. No se duplican las listas de incluye/no incluye en el Home.

**Nota de semántica:** si Safari/VoiceOver pierde la semántica de una lista con `list-style: none` (por ejemplo, el `<ol>` de “Cómo trabajo” o las píldoras de tecnologías), añadir `role="list"` al contenedor. No cambia el diseño y evita el defecto de `A11Y-STR-09`.

**CSS de la micro-interacción**

```css
.service-card {
  position: relative;
}

.service-card::before {
  content: '';
  position: absolute;
  inset-block-start: -1px;
  inset-inline-start: 1.5rem;
  width: 3rem;
  height: 2px;
  background-color: var(--accent-text);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--duration-slow) var(--ease-standard);
  pointer-events: none;
}

.service-card:focus-within::before {
  transform: scaleX(1);
}

@media (hover: hover) and (pointer: fine) {
  .service-card:hover::before {
    transform: scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .service-card::before {
    transition: none;
  }
}
```

**Los 4 iconos SVG (24×24, trazo 1.75, extremos redondeados)**

| Servicio | Icono | Trazos |
|---|---|---|
| Landing page | `browser` | `<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M7 6.5h.01M10 6.5h.01"/><path d="M7 13h6M7 16h4"/>` |
| Sitio estático multipágina | `layers` | `<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>` |
| Auditoría de rendimiento y accesibilidad | `gauge` | `<path d="M4.5 18a9 9 0 1 1 15 0"/><path d="m12 14 4-4"/><circle cx="12" cy="14" r="1"/>` |
| Corrección de bugs frontend | `bug` | `<rect x="8" y="8" width="8" height="10" rx="4"/><path d="M12 8V5M9 5l1.5 3M15 5l-1.5 3M8 12H4M20 12h-4M8 16H5M19 16h-3M12 18v2"/>` |

Atributos comunes: `viewBox="0 0 24 24"`, `width="24"`, `height="24"`, `fill="none"`, `stroke="currentColor"`, `strokeWidth="1.75"`, `strokeLinecap="round"`, `strokeLinejoin="round"`, `aria-hidden="true"`, `focusable="false"`. El color es `currentColor` y lo hereda del tile (`text-ink`). No se usa una librería de iconos ni un sprite.

### 4.7 CTA y banners

| Pieza | Especificación |
|---|---|
| CTA final del Home | `<section aria-labelledby="contacto-home">` → `<div class="rounded-card-lg border border-line bg-surface p-6 sm:p-8">`; segmento decorativo de 48×2 px `bg-accent-text` arriba a la izquierda; H2 `text-2xl`; párrafo `text-sm text-ink-muted`; botón “Escribirme” **secundario** (el primario del Home es “Ver proyectos” en el hero) |
| Banner de disponibilidad | La píldora del hero (§4.2); `bg-surface`, no vidrio; texto `--text-ink-muted` 7,73:1 / 7,85:1; punto `--accent-text` 9,73:1 / 5,63:1 |
| Confirmación (`/contacto/gracias/`) | Tarjeta `rounded-card border border-line bg-surface p-6 sm:p-8`; H1/H2 existentes; “Ver proyectos” primario; enlaces secundarios; sin vidrio |
| 404 | Tarjeta `rounded-card border border-line bg-surface p-8`; H1 y textos existentes; “Ver proyectos” primario; sin ilustración ni vidrio |
| Regla | Un solo botón con `bg-accent` por pantalla. En el Home: “Ver proyectos”. En `/servicios/`: ninguno. En `/contacto/`: “Enviar mensaje”. En `/sobre-mi/`: el CTA existente (ver §10, observación). En 404/gracias: “Ver proyectos” |

### 4.8 Formulario de contacto

| Control | Reposo | Hover | Foco | Error | Deshabilitado / carga |
|---|---|---|---|---|---|
| `input`, `select`, `textarea` | `control min-h-11 w-full rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink focus-visible:transition-none` | `--shadow-control` (sin desplazamiento) | Anillo global 2 px + offset 2 px; borde se mantiene | `border-2 border-accent-text`, `bg-surface`, `aria-invalid`; mensaje `text-accent-text` con icono `alert` | `readonly`/`aria-disabled`: mismo fondo y texto, sin `opacity`; el valor se conserva |
| Botón “Enviar mensaje” | `lift min-h-14 sm:min-h-11 rounded-control bg-accent px-5 text-sm font-semibold text-on-accent focus-visible:transition-none` | `bg-accent-hover` (la elevación la aporta `.lift`) | Anillo global | — | `aria-disabled="true"`, texto “Enviando…”, `min-w-44` para no mover el layout; sin `opacity`; ignora la segunda activación |
| Checkbox | 24×24, `rounded-sm`, `accent-accent`; etiqueta clicable ≥44 px | — | Anillo global sobre la casilla o la etiqueta | Borde/mensaje de error como el resto | Sin preselección; sin `opacity` |
| Resumen de errores | `rounded-card border border-line bg-surface p-4 border-l-2 border-accent-text`; `role="alert"`; H2 “Revisa estos campos” | — | Foco al primer campo inválido, no al resumen | — | — |
| Éxito | `rounded-card border border-line bg-surface p-6 border-l-2 border-accent-text`; `role="status"`; H2 con foco | — | Foco al H2 de confirmación | — | Sustituye solo el formulario; cabecera y H1 permanecen |

- **Grid:** `mt-10 grid gap-10 lg:grid-cols-12`; formulario `lg:col-span-8 max-w-2xl`; aside `lg:col-span-4 lg:max-w-xs`. En `md` y móvil, una columna y el aside debajo.
- **Aside:** `rounded-card border border-line bg-surface p-6`; H2 de 12 px en mayúsculas; texto existente; sin vidrio.
- **Contraste:** texto de campo `--text-primary` sobre `--bg-surface` 19,92:1 / 18,42:1; placeholder `--text-secondary` 7,33:1 / 7,30:1; borde `--border-strong` 3,09:1 / 3,48:1; error `--accent-text` 9,73:1 / 5,63:1.
- **Botones secundarios del formulario** (“Reintentar”, “Limpiar filtro” si aparece en contexto de contacto, enlaces de reintento): `control min-h-11 rounded-control border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-surface hover:border-ink`; mismo radio y transición que los campos.
- **Prohibiciones:** no usar `opacity` para atenuar texto ni botones; no poner errores sobre vidrio; no cambiar el microcopy de `04`; no cambiar la lógica de validación, foco, idempotencia ni anuncios.
- **Scroll lock del menú:** si se migra `document.body.style.overflow` a una clase, usar `.scroll-locked`; no añadir `style` inline.

### 4.9 Footer

| Aspecto | Especificación |
|---|---|
| Contenedor | `<footer class="mt-24 border-t border-line bg-surface">` + `<Container class="py-12">`; sin vidrio |
| Acento | Segmento decorativo de 48×2 px `bg-accent-text` al inicio del contenido; no es un borde de toda la página |
| Rejilla | `grid gap-8 md:grid-cols-3`; marca/rol/copyright · navegación · enlaces profesionales |
| Títulos | `text-xs font-semibold uppercase tracking-widest text-ink-muted`; 7,33:1 / 7,30:1 |
| Enlaces | `inline-flex min-h-11 items-center text-sm text-ink-muted hover:text-ink`; 7,33:1 → 19,92:1 (claro) y 7,30:1 → 18,42:1 (oscuro) |
| Externos | `target="_blank"`, `rel="noopener noreferrer"`, icono `external-link` 16 px `aria-hidden`; el texto existente se conserva |
| Copyright | `text-xs text-ink-muted`; año calculado como hoy |
| Responsive | 1 columna < 768; 3 columnas ≥ 768; el contenido no supera 1024 px |
| Prohibiciones | Sin glass, sin sombras de color, sin “Volver arriba” nuevo si no existe; no se añaden enlaces ni textos |

### 4.10 Rutas secundarias

| Ruta | Cambio visual | Vidrio | Notas |
|---|---|---|---|
| `/proyectos/<slug>/` | Portada `rounded-card`; badges `rounded-full`; enlaces; nav anterior/siguiente como tarjetas `rounded-card` con hover; prosa 68ch | No | No se toca el contenido ni las 5 secciones |
| `/sobre-mi/` | Placeholder de foto `rounded-card`; habilidades en columnas; “Enfoque de trabajo” puede reutilizar las 3 tarjetas Bento; botón CV `rounded-control` | No | Se conserva el texto; ver observación de CTA en §10 |
| `/contacto/gracias/` | Tarjeta de confirmación `rounded-card`; “Ver proyectos” primario | No | Sin cambios de copy |
| `/privacidad/` | Prosa; enlace de retorno; sin tarjetas ni vidrio | No | Sin cambios de copy |
| `404` | Tarjeta `rounded-card`; H1 y textos existentes; “Ver proyectos” primario | No | Conserva cabecera y pie |
| `/proyectos/` | §4.5 | No | — |
| `/servicios/` | §4.6 | No | — |
| `/contacto/` | §4.8 | No | — |
| `/` | §4.1–§4.7 | Solo navbar | — |

### 4.11 Matriz responsive global

| Ancho | Navbar | Hero | “Cómo trabajo” | Proyectos | Servicios | Formulario |
|---|---|---|---|---|---|---|
| 320 | Cápsula 56 px: marca + tema + Menú; nav en `<dialog>` | 1 columna; CTA apilados; visual debajo | 1 columna | 1 columna | 1 columna | 1 columna; aside debajo |
| 360 | Igual; CTA pueden ir en fila si caben | 1 columna | 1 columna | 1 columna | 1 columna | 1 columna |
| 768 | Cápsula 56 px; nav sigue en `<dialog>` | 1 columna; visual `max-w-md` | 2 columnas; tercera a ancho completo | 2 columnas | 2 columnas | 1 columna; formulario 640–672 px |
| 1024 | Cápsula 64 px; nav completa + CV | 12 cols 7/5 | 5/4/3 | 2 columnas | 2 columnas | 12 cols 8/4; aside ≤ 320 px |
| 1440 | Cápsula 64 px; contenedor 1024 px centrado | 7/5 | 5/4/3 | 2 columnas | 2 columnas | 8/4; contenedor 1024 px |

**Regla:** a 200 % de zoom sobre 1280 px, el viewport CSS efectivo es 640 px, por lo que la navbar usa el menú móvil y todos los grids caen a 1 columna; no debe aparecer scroll horizontal.

---

## 5. Movimiento

| Token | Valor | Uso |
|---|---|---|
| `--duration-fast` | `100 ms` | Grosor de subrayado en enlaces |
| `--duration-base` | `150 ms` | Color/fondo de enlaces de nav |
| `--duration-slow` | `200 ms` | Controles, tarjetas, segmento de servicio, hover |
| `--duration-slower` | `300 ms` | Legado; no se usa en el rediseño |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Todas las transiciones nuevas |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Salidas, si existen |

**Permitido**

- `transform: translateY(-2px)` en hover de tarjetas y botones, solo en `@media (hover: hover) and (pointer: fine)`.
- `box-shadow` de `none` a `--shadow-elevated` en hover.
- `border-color` de `--border-subtle` a `--border-strong` en hover de tarjeta.
- `transform: scaleX(0 → 1)` del segmento de 2 px en servicios.
- `transform: scale(1 → 0.82)` del punto de disponibilidad (pulso decorativo de 2 s, 0,5 Hz).
- Cambio de color de texto entre `--text-secondary` y `--text-primary` en nav: ambos extremos cumplen 4,5:1 sobre vidrio (5,32:1 / 5,92:1), y el intermedio no baja del menor.
- Cambio de fondo del botón primario entre `--accent-primary` y `--accent-hover`: blanco cumple 10,26:1 / 13,42:1 (claro) y 10,26:1 / 7,20:1 (oscuro).
- `.lift` usa `transition: all 200ms` porque solo cambian `transform`, `box-shadow`, `border-color` y, en botones, `background-color`; no cambia el tamaño. `.control` usa el subconjunto seguro (`color`, `background-color`, `border-color`, `box-shadow`) para que el error de 2 px no anime el grosor del borde ni mueva el layout.

**Prohibido**

- Animar `color` de texto hacia `--accent-text` sobre vidrio (4,57:1 sin margen en oscuro).
- Animar `background-color` del vidrio o su `backdrop-filter`.
- Animar `opacity` de texto o de botones para “atenuar” (rompe el contraste calculado).
- Animar `height`, `width`, `top`, `left`, `margin` o cualquier propiedad de layout.
- `transition: all` en elementos que cambian de tamaño (el botón de envío reserva `min-w-44` para que “Enviando…” no anime el ancho).
- Animaciones de entrada por scroll, parallax, contadores, carruseles, autoplay, “reveal on scroll”, `filter: drop-shadow`.
- Más de 300 ms por transición; el pulso es la única animación en bucle y es decorativo.

**CSS de apoyo (definir una sola vez en `base.css`)**

```css
.lift {
  transition: all 200ms var(--ease-standard);
}

.control {
  transition:
    color 200ms var(--ease-standard),
    background-color 200ms var(--ease-standard),
    border-color 200ms var(--ease-standard),
    box-shadow 200ms var(--ease-standard);
}

@media (hover: hover) and (pointer: fine) {
  .lift:hover {
    transform: translateY(-2px);
    box-shadow: var(--elevation-elevated);
  }

  .control:hover {
    box-shadow: var(--elevation-control);
  }
}

.pulse-dot {
  animation: pulse-dot 2s var(--ease-standard) infinite;
}

@keyframes pulse-dot {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(0.82);
  }
}

.elevated {
  box-shadow: var(--elevation-elevated);
}

.scroll-locked {
  overflow: hidden;
}

.mobile-menu {
  width: min(100% - 2rem, 24rem);
  max-height: calc(100dvh - 6rem);
  margin: 5rem auto auto;
  overflow-y: auto;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-card-lg);
  background-color: var(--bg-primary);
  box-shadow: var(--elevation-elevated);
  color: var(--text-primary);
}
```

**`prefers-reduced-motion: reduce`**

```css
@media (prefers-reduced-motion: reduce) {
  .lift:hover {
    transform: none;
  }

  .pulse-dot {
    animation: none;
    opacity: 1;
  }

  .service-card::before {
    transition: none;
  }
}
```

La regla global de `base.css` ya lleva las duraciones a `0.01 ms`; además se elimina el desplazamiento (no solo su duración) para que la tarjeta no “salte” 2 px. El punto de disponibilidad queda estático y visible. El menú móvil aparece sin animación (no se añade una entrada animada).

---

## 6. Accesibilidad

### 6.1 Contraste

- Los pares nuevos de vidrio están en §3.3; los pares opacos en §3.3 (N1–N10) y en `01` §3.4 (C1–C14 y O1–O14).
- Texto normal ≥ 4,5:1; texto grande ≥ 3:1; UI/foco/bordes ≥ 3:1.
- El vidrio no se evalúa con `axe` de forma fiable: `qa` debe medir el píxel compuesto con cuentagotas sobre el peor caso (contenido negro en claro, blanco en oscuro) y comparar con la tabla.
- El borde de la cápsula y de la píldora activa debe medirse sobre el vidrio y sobre la página; los valores 3,58:1 / 4,33:1 y 4,57:1 / 5,29:1 son los mínimos.

### 6.2 Foco

- Regla global: `outline: 2px solid var(--focus-ring); outline-offset: 2px;` **sin** `border-radius` en la regla de foco. El outline sigue el radio del elemento; no se fuerza un radio de 2 px que afeitaría las píldoras.
- El anillo se dibuja fuera del elemento; en la cápsula, los enlaces tienen `gap-2` y la cápsula no usa `overflow: hidden`.
- Contraste del anillo sobre vidrio: 7,06:1 (claro) / 4,57:1 (oscuro); sobre página/superficie: 10,26:1 / 6,05:1 y 9,73:1 / 5,63:1.
- El foco no se oculta con la cabecera: `scroll-padding-top: calc(var(--header-height) + 1rem)`.
- Nunca `outline: none` sin sustituto; nunca foco solo por cambio de color.

### 6.3 Objetivos táctiles y orden de tabulación

| Elemento | Medida | Verificación |
|---|---|---|
| Marca | ≥ 44 px de alto (`min-h-11`) | DevTools |
| Enlaces de nav | ≥ 44 px de alto (`min-h-11`) | DevTools |
| Toggle de tema | 44×44 | DevTools |
| Enlace CV / botón Menú | ≥ 44 px de alto | DevTools |
| Enlaces de tarjeta | El título y “Ver caso de estudio” ≥ 44 px | DevTools |
| CTA de servicio | ≥ 44 px | DevTools |
| Campos | ≥ 44 px de alto; textarea ≥ 160 px | DevTools |
| Checkbox + etiqueta | Casilla 24×24; etiqueta ≥ 44 px | DevTools |
| Botón de envío | 56 px en móvil; ≥ 44 px en desktop | DevTools |
| Enlaces del pie | ≥ 44 px de alto | DevTools |
| Píldoras/badges | No interactivas; no aplica 2.5.8 | — |

**Orden de tabulación**

```text
Skip link → marca → nav (Inicio, Proyectos, Sobre mí, Servicios, Contacto)
→ toggle de tema → CV → Menú (solo < 1024) → main#contenido → footer
```

- En móvil, la nav de escritorio está `display:none` (fuera del orden); el botón “Menú” abre el diálogo.
- En el diálogo: “Cerrar” → enlaces → “Descargar CV en PDF”; al abrir, el foco va al primer enlace de nav; `Escape` devuelve el foco al botón “Menú”.
- No se añaden trampas de foco fuera del diálogo; no se interceptan atajos de una tecla.

### 6.4 Bordes, zoom y adaptación

- Bordes funcionales: `--border-strong` en campos y hover de tarjeta (3,26:1 / 3,74:1 sobre página; 3,09:1 / 3,48:1 sobre superficie); `--glass-border` en la cápsula y la píldora activa (3,58:1 / 4,33:1 sobre vidrio); `--accent-text` en el segmento de servicio (9,73:1 / 5,63:1 sobre superficie).
- `--border-subtle` sigue siendo decorativo (1,27:1 / 1,31:1): úsalo en tarjetas no interactivas, separadores y la rejilla del proyecto, nunca como límite de un control.
- Zoom 200 % a 1280 px: la nav pasa al menú móvil (el breakpoint `lg` se evalúa en píxeles CSS), el hero y los grids colapsan a 1 columna, el código no genera scroll horizontal y los badges envuelven.
- 320 px: `scrollWidth === clientWidth`; la cápsula cabe con marca + tema + menú; la píldora de disponibilidad puede ocupar 2–3 líneas sin desbordar.
- `html { scrollbar-gutter: stable; }` evita el salto de ancho al abrir el diálogo y bloquear el scroll.
- `prefers-contrast: more` y `prefers-reduced-transparency`: el vidrio se vuelve opaco con borde `--border-strong`; no hay blur.
- `forced-colors: active`: la cápsula usa `Canvas`/`CanvasText`, sin blur ni sombra; el foco usa el color de sistema.
- No se depende del blur para transmitir información: la navbar tiene texto, borde y sombra; la disponibilidad tiene texto; el error tiene texto + icono + borde; el estado activo tiene `aria-current` + peso + fondo.

### 6.5 Estados que no dependen del color

| Estado | Señal no cromática |
|---|---|
| Nav activo | `aria-current="page"` + `font-semibold` + píldora `bg-surface` |
| Disponibilidad | Texto “Disponible…” + punto decorativo |
| Error de campo | Borde 2 px + icono `alert` + mensaje + `aria-invalid` |
| Éxito | Barra izquierda 2 px + icono `check` + título + `role="status"` |
| Hover de tarjeta | Elevación 2 px + sombra + borde `--border-strong` |
| Servicio en hover/foco | Segmento de 2 px + borde + sombra (decorativo; el CTA tiene su propio foco) |
| Código/visual | `aria-hidden`; no transmite información |

---

## 7. Handoff a `frontend`

### 7.1 Clases utilitarias permitidas

| Clase / utilidad | Dónde se define | Uso | Equivalente / nota |
|---|---|---|---|
| `rounded-control` | `@theme` | Controles | `rounded-xl` (12 px) |
| `rounded-card` | `@theme` | Tarjetas | `rounded-2xl` (16 px) |
| `rounded-card-lg` | `@theme` | Ventana de código, banner, diálogo | 20 px |
| `rounded-full` | Tailwind | Cápsula, píldoras, puntos | — |
| `shadow-control` | `@theme inline` | Hover de campos | Si no se genera, `.control` |
| `shadow-elevated` | `@theme inline` | Tarjetas, navbar, diálogo, código | Si no se genera, `.elevated` |
| `.glass-surface` | `base.css` | Navbar | Fondo + borde + blur + fallback |
| `.glass-pill` | `base.css` | Chip de estado ≤ 24 caracteres | Reservado; no se usa en el MVP |
| `.hero-grid` | `base.css` | Contenedor del hero | Puntos + desvanecido |
| `.project-visual` | `base.css` | Cabecera de tarjeta de proyecto | Patrón 5:2 |
| `.pulse-dot` | `base.css` | Punto de disponibilidad | Pulso decorativo |
| `.service-card` | `base.css` | Tarjeta de servicio | Segmento de borde |
| `.lift` | `base.css` | Tarjetas y botones | `transition: all 200ms` + hover `translateY(-2px)` + sombra |
| `.control` | `base.css` | Campos | Transición segura de 200 ms (color, fondo, borde, sombra) + hover `--shadow-control` |
| `.mobile-menu` | `base.css` | Panel del diálogo | Ancho, margen, radio, sombra |
| `.elevated` | `base.css` | Fallback de sombra | `box-shadow: var(--elevation-elevated)` |
| `.scroll-locked` | `base.css` | Bloqueo de scroll del diálogo | `overflow: hidden` |
| `border-glassline` | `@theme inline` | Borde de nav activo / controles sobre vidrio | `--glass-border` |

**Prohibido:** valores arbitrarios nuevos (`rounded-[10px]`, `p-[18px]`, `text-[15px]`, `bg-[#...]`, `z-[...]`, `duration-[...]`), `dark:`, `!important` en color, `style={{}}` con color, `opacity-*` sobre texto y `filter`/`backdrop-blur` en cualquier elemento que no sea `.glass-surface` / `.glass-pill`.

**Ubicación:** las clases propias (`.glass-*`, `.hero-grid`, `.project-visual`, `.pulse-dot`, `.service-card`, `.lift`, `.control`, `.elevated`, `.mobile-menu`, `.scroll-locked`) se declaran una sola vez en `base.css` dentro de `@layer components`, después de las reglas base. Los fallbacks y media queries de §3.2 viven en el mismo archivo.

### 7.2 Archivos a modificar

| Archivo | Cambio |
|---|---|
| `src/styles/tokens.css` | Añadir radios/sombras/glass de §2.5; cambiar `--radius-card` de 0.25rem a 1rem; mapear `@theme inline`; no tocar los 14 hex |
| `src/styles/base.css` | `.glass-surface`, `.glass-pill`, `.hero-grid`, `.project-visual`, `.pulse-dot`, `.service-card`, `.lift`, `.control`, `.mobile-menu`, `.elevated`, `.scroll-locked`; fallbacks de §3.2; quitar `border-radius: 2px` de `:focus-visible` |
| `src/components/layout/Header.tsx` | Cápsula sticky, `glass-surface`, breakpoint `lg`, nav activa, toggle/CV/menú con `rounded-control` y `border-glassline`; diálogo `.mobile-menu`; foco al primer enlace; scroll lock por clase |
| `src/components/layout/ThemeToggle.tsx` | 44×44, `rounded-control`, `border-glassline`, hover `bg-surface`, icono 20 px |
| `src/components/layout/Footer.tsx` | `Container`, rejilla 3, segmento de acento, enlaces 44 px; sin vidrio |
| `src/components/ui/ButtonLink.tsx` | `rounded-control`, `no-underline`, `.lift`, primario hover `bg-accent-hover`, secundario hover `bg-surface` + `border-ink`, `focus-visible:transition-none`; sin `opacity` |
| `src/components/ui/ProjectCard.tsx` | Tarjeta `rounded-card bg-surface p-6`, `.project-visual`, badges `rounded-full`, título/enlace 44 px, nombre accesible del enlace final |
| `src/pages/home/HomePage.tsx` | Hero 12 cols + `.hero-grid` + píldora + ventana de código; “Cómo trabajo” Bento 5/4/3; proyectos 2 cols; servicios 2×2; CTA final secundario |
| `src/pages/projects/ProjectsPage.tsx` | Filtros `rounded-control`, grid 2 cols, empty state y nota de construcción con tarjetas/`--accent-text` |
| `src/pages/services/ServicesPage.tsx` | Grid 2×2, 4 iconos, `.service-card`, cabecera/pie de tarjeta, CTAs secundarios |
| `src/pages/contact/ContactPage.tsx` | Inputs/select/textarea `control rounded-control`, `focus-visible:transition-none`, error 2 px, botón `lift rounded-control` con `min-w-44`, aside `rounded-card`; sin `opacity` en estados |
| `src/pages/about/AboutPage.tsx` | Radios/tarjetas consistentes; placeholder de foto `rounded-card`; botón CV `rounded-control no-underline`; sin vidrio |
| `src/pages/project-detail/ProjectDetailPage.tsx` | Badges `rounded-full`, portada `rounded-card`, prev/next `rounded-card`, botones `rounded-control` |
| `src/pages/contact-thanks/ThanksPage.tsx` | Tarjeta `rounded-card`; “Ver proyectos” primario |
| `src/pages/not-found/NotFoundPage.tsx` | Tarjeta `rounded-card`; “Ver proyectos” primario |
| `src/pages/privacy/PrivacyPage.tsx` | Prosa; sin tarjetas ni vidrio |
| `src/components/ui/ServiceIcon.tsx` *(nuevo, opcional)* | Los 4 SVG de §4.6; ~1,2 KB; sin dependencias. Si se prefiere, definir los 4 iconos localmente y no crear archivo |

### 7.3 Qué no tocar

- Los **14 hex canónicos** y los 4 derivados de `tokens.json` / `tokens.css`.
- Textos, microcopy, rutas, `title`/`description`, JSON-LD, sitemap, SSG, CSP, `theme-init.js`.
- Lógica del formulario: validación, `Idempotency-Key`, `formElapsedMs`, honeypot, mapeo de errores, anuncios, foco al primer error.
- Accesibilidad existente: skip link, `main#contenido`, `aria-current`, `aria-expanded`, foco atrapado del `<dialog>`, `role="status"`/`alert`.
- Presupuesto JS ≤ 110 KB gzip, CSS total ≤ 20 KB gzip, fuente única de 47 KB, sin librerías nuevas.
- Contenedor `max-w-5xl` (1024 px), escala tipográfica, escala de espaciado, z-index y breakpoints existentes.
- No añadir `style` inline, `style={{}}`, `@import`, fuentes, imágenes ni dependencias.

### 7.4 Checklist visual por pantalla

| Pantalla | Qué comprobar |
|---|---|
| `/` | Cápsula de vidrio; hero 7/5 en `lg`; puntos con desvanecido; píldora de disponibilidad con pulso; ventana de código decorativa; 3 tarjetas Bento 5/4/3; proyectos 2 cols con cabecera 5:2; servicios 2×2; CTA final secundario; un solo `bg-accent` (“Ver proyectos”) |
| `/proyectos/` | Cápsula; filtros `rounded-control`; grid 2 cols; cabecera geométrica uniforme; badges `rounded-full`; empty state `rounded-card`; nota de construcción con `--accent-text`; sin CTA primaria |
| `/proyectos/<slug>/` | Portada `rounded-card`; badges; enlaces; prev/next como tarjetas; prosa 68ch; sin vidrio |
| `/sobre-mi/` | Foto/placeholder `rounded-card`; habilidades; enfoque (3 tarjetas si se reutiliza); CV `rounded-control`; sin vidrio |
| `/servicios/` | Grid 2×2; 4 iconos SVG; segmento de borde en hover/focus-within; CTA secundario; sin CTA primaria |
| `/contacto/` | Inputs/select/textarea 12 px con `.control`; error 2 px + icono + texto; botón 56/44 px sin `opacity`; aside `rounded-card`; sin vidrio |
| `/contacto/gracias/` | Tarjeta de confirmación; “Ver proyectos” primario; sin vidrio |
| `/privacidad/` | Prosa; sin tarjetas ni vidrio; enlace de retorno |
| `404` | Tarjeta; “Ver proyectos” primario; cabecera/pie; sin vidrio |

**Verificación en cada ruta:** 320, 360, 768, 1024 y 1440 px; tema claro y oscuro; teclado; zoom 200 %; `prefers-reduced-motion`; `prefers-contrast: more`; `forced-colors: active`; sin scroll horizontal; sin `[PENDIENTE]` nuevos.

---

## 8. Presupuesto

| Recurso | Límite | Estimación / regla |
|---|---|---|
| CSS nuevo | ≤ 4 KB gzip | ~2,8 KB sin comprimir, ~1 KB gzip; se suma al CSS existente (≤ 20 KB gzip) |
| JS nuevo | 0 KB | Sin librerías, sin observers, sin animaciones JS; solo cambios de clases existentes |
| Fuentes | 0 nuevas | Se mantiene `inter-latin.woff2` (47 KB) y la mono del sistema |
| Imágenes | 0 nuevas | Puntos, rejilla, geometría y terminal son CSS/HTML; los 4 iconos son SVG inline |
| Dependencias | 0 nuevas | Sin iconos, animación, glass ni utilidades externas |
| DOM | +4 SVG (~1,2 KB) + ventana de código (~1,5 KB) | Sin impacto en LCP; el LCP sigue siendo el H1 |
| Lighthouse | 100 en `/` y `/servicios/` | Performance, accesibilidad, buenas prácticas y SEO; LCP texto; CLS 0; TBT 0 |
| Blur | 1 elemento | Solo `.glass-surface`; no se anima; si el rendimiento cae, se usa el fallback opaco |

**Nota de rendimiento:** `backdrop-filter` es la única propiedad nueva con coste de pintura. La cápsula es pequeña (56–64 px de alto) y no se anima. Si Lighthouse móvil o una prueba en un dispositivo de gama baja muestran caída, la degradación aprobada es el fallback opaco de §1.3, no reducir el contraste.

---

## 9. Verificación y criterios de rechazo

Un PR de este rediseño se rechaza si:

1. Aparece un hex fuera de `tokens.css` o se cambia cualquiera de los 14 colores canónicos.
2. Se usa vidrio en una tarjeta, formulario, prosa, footer o bloque de texto largo.
3. La opacidad del vidrio baja de 84 % (claro) / 88 % (oscuro) o el borde de 80 %.
4. Se usa `--accent-text` como texto sobre vidrio.
5. Se usa `opacity` para atenuar texto, botones o estados deshabilitados.
6. Hay `style` inline, `style={{}}` con color o un `background-image` con un color fuera de tokens.
7. Se añade una librería, una fuente, una imagen o un archivo JS nuevo.
8. Un radio nuevo no es 12/16/20/`full` o el checkbox no conserva 4 px.
9. Una tarjeta no tiene borde o un control no tiene foco visible.
10. El hover cambia el tamaño/layout o anima color de texto/fondo a un par que baja de 4,5:1.
11. El foco se recorta en la cápsula o el diálogo; el anillo no sigue el radio del elemento.
12. La nav a 320 px desborda o el menú móvil no usa `<dialog>` / no devuelve el foco.
13. Hay scroll horizontal a 320 px o a 200 % de zoom.
14. Lighthouse accesibilidad < 100 o rendimiento < 100 en `/` o `/servicios/`.
15. Se inventa una métrica, un testimonio, un cliente o un texto de negocio.
16. Se cambia el microcopy del formulario o la lógica de validación.
17. La cabecera geométrica del proyecto contiene texto o varía por tarjeta.
18. El punto de disponibilidad es la única señal de disponibilidad o sigue animándose con `prefers-reduced-motion`.

**Verificación mínima de `qa`/`revisor`:**

- Medir G1–G16 y N1–N10 con el render real, en ambos temas.
- Probar la cápsula sobre el H1 negro (claro) y sobre una tarjeta blanca (oscuro) para forzar el peor caso.
- Desactivar `backdrop-filter` en DevTools y comprobar el fallback opaco.
- Activar `prefers-reduced-motion`, `prefers-contrast: more` y `forced-colors`.
- Recorrer el teclado completo en las 9 rutas; comprobar el foco en la cápsula y el diálogo.
- Lighthouse móvil en `/` y `/servicios/`; revisar LCP/CLS/TBT.
- `grep` de hex, `style=`, `rounded-[`, `backdrop-blur` fuera de `.glass-*`, `opacity-` sobre texto.

---

## 10. Decisiones y supuestos

1. **Contenedor:** se mantiene `max-w-5xl` (1024 px) de la implementación, no los 1200 px de `01`. El hero 7/5 y los grids se calculan sobre 1024. Si el `lead` quiere 1200, es un cambio de `Container` y hay que revalidar el hero y las tarjetas.
2. **Breakpoint de nav:** la nav completa pasa a `lg` (1024 px) y el menú `<dialog>` cubre < 1024. La implementación actual usa `md` (768); con la cápsula, 5 enlaces + CV + tema no caben con holgura a 768. Es un cambio de comportamiento declarado.
3. **Vidrio:** la única superficie de vidrio del MVP es la navbar. Las píldoras, badges y la disponibilidad son opacas (`bg-surface`/`bg-canvas`). `.glass-pill` queda reservada para un chip de estado ≤ 24 caracteres; no se usa para texto largo.
4. **Cabecera de proyecto:** no se usa `cover` en la tarjeta; la cabecera geométrica CSS es decorativa y consistente. La portada real se conserva en `/proyectos/<slug>/`.
5. **Ventana de código:** es decorativa (`aria-hidden`), sin métricas ni testimonios; muestra el stack real (React, TypeScript, Vite, SSG). No es la única fuente de esa información.
6. **Foco global:** se elimina `border-radius: 2px` de `:focus-visible`; el outline sigue el radio del elemento. Es una corrección necesaria para píldoras y cápsula, no un cambio de marca.
7. **Radios:** `--radius-card` cambia de 0.25rem a 1rem en `tokens.css`; no hay usos actuales de `rounded-card`, así que no hay regresión.
8. **Hover:** las tarjetas y botones se elevan 2 px; los campos solo cambian sombra, para no desalinear etiquetas. En `prefers-reduced-motion` se elimina el desplazamiento, no solo su duración.
9. **Roles secundarios:** no se cambian textos, rutas, metadatos, validación ni la jerarquía de encabezados existente. En `/sobre-mi/` el botón de CV sigue siendo la acción existente; el sistema `03`/`05` preferiría “Hablemos” como primaria y el CV como secundario. **Observación para `lead`/`producto`:** si se corrige, es un cambio de CTA, no de este rediseño visual.
10. **Home con una sola CTA primaria:** “Ver proyectos” en el hero; “Hablemos” y “Escribirme” pasan a secundarios. Esto corrige la doble CTA primaria actual sin cambiar textos.
11. **Niveles de encabezado:** no se cambia el nivel de `ProjectCard` ni la jerarquía actual. El outline no salta niveles; si `producto`/`qa` quiere que las tarjetas del Home sean `h3` (como sugiere `03`), se añade un prop `headingLevel` y se usa `h3` solo en el Home. No es bloqueante para este rediseño visual.
12. **Servicios:** se conserva la estructura de contenido (incluye/no incluye/proceso/precio/CTA) y no se añade un bloque final nuevo; si `producto` quiere el CTA final “¿No sabes cuál necesitas?”, se implementará con el copy existente/`[PENDIENTE]` de `03`, no inventado aquí.
13. **CSP:** todo el CSS nuevo vive en `tokens.css`/`base.css`; no hay `<style>` inline ni `style` attributes. El scroll lock del diálogo se resuelve con `.scroll-locked`, no con `document.body.style`.
