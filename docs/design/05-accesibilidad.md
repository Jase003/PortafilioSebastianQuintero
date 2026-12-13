# 05 · Accesibilidad (WCAG 2.2 AA)

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.2 · **Fecha:** 2026-12-13
**Autor:** `diseno` · **Estado:** vigente
**Requisito que implementa:** NFR-02 (WCAG 2.2 AA en todas las páginas: contraste 4,5:1, foco visible, teclado completo, objetivos táctiles ≥ 24×24 px, landmarks, jerarquía de encabezados, `prefers-reduced-motion`, zoom 200 % sin pérdida de contenido).
**Vinculante también por:** ADR-009 (patrones obligatorios), US-02, US-07, US-09, US-11, US-12, `03-contratos-api.md` (formulario).

> **Revisión 1.1 (2026-12-13).** Sincronización con la implementación: al navegar entre rutas en cliente el foco va a `main#contenido` (no al `<h1>`) y se anuncia la página con `role="status"` ("Página cargada: {h1}"). Se actualiza A11Y-KBD-10 y el guion de §13.1. El resto de criterios no cambia.
>
> **Revisión 1.2 (2026-12-13).** Corrección puntual tras el rediseño Bento + glass: A11Y-KBD-02 ya no exige `--shadow-sm` en el skip link (ni existe ni es necesaria: el borde de foco de 2 px basta y la escala de sombras vigente es `--shadow-control` / `--shadow-elevated`, ver `01` §7 y `07` §2.2). No cambia ningún criterio WCAG, ni radios, ni objetivos táctiles. Los pares de contraste del vidrio se verifican en `07` §3.3 (G1–G16) y §6.1.

> Este documento no es una recomendación: cada fila es un criterio de aceptación que `qa` puede verificar sin interpretar. Si un criterio no se puede verificar, es un defecto de esta especificación: se devuelve a `diseno`.

---

## 1. Alcance

| Concepto | Decisión |
|---|---|
| Estándar | WCAG 2.2, nivel AA, en todas las rutas: `/`, `/proyectos/`, `/proyectos/<slug>/`, `/sobre-mi/`, `/servicios/`, `/contacto/`, `/contacto/gracias/`, `/privacidad/`, `404.html` |
| Navegadores de referencia para pruebas manuales | Chrome/Edge (últimas 2), Firefox (última), Safari/iOS 16+ |
| Lectores de pantalla | NVDA + Firefox/Chrome en Windows; VoiceOver en iOS/macOS; Narrator como comprobación rápida en Windows High Contrast |
| Lo que **no** aplica | Contenido de audio/vídeo (no existe), subtítulos (1.2.x), autenticación (3.3.8), límites de tiempo (2.2.1), arrastrar y soltar (2.5.7), tablas de datos (no hay en el MVP), gestos multipunto (2.5.1) |
| Lo que se verifica por automatización | axe-core (componentes en Vitest + páginas en Lighthouse CI), Lighthouse accesibilidad = 100 |
| Lo que **solo** se verifica a mano | Orden y visibilidad del foco, trampa de foco del menú, anuncios de estado, contraste real del tema oscuro renderizado, zoom 200 %, High Contrast, reduced motion |

---

## 2. Estructura y landmarks

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-STR-01 | Cada página tiene exactamente un `<main id="contenido">`, un `<header>`, un `<footer>` y `<nav aria-label="Principal">` + `<nav aria-label="Navegación del pie">` | 1.3.1 | axe `landmark-one-main`, `region`; inspección del DOM |
| A11Y-STR-02 | El `<main>` es enfocable por programa: `tabindex="-1"`. No aparece en el orden de tabulación normal | 2.4.1 | `Tab` no lo enfoca; el skip link sí deja el foco en él |
| A11Y-STR-03 | Un único `<h1>` por página; la jerarquía no salta niveles (H1→H2→H3) | 1.3.1, 2.4.6 | axe `heading-order`; recorrido del outline por página |
| A11Y-STR-04 | Los `<section>` con encabezado usan `aria-labelledby` al `id` del encabezado; los bloques sin encabezado son `<div>` | 1.3.1 | Inspección |
| A11Y-STR-05 | `lang="es-CO"` en `<html>`; `title` único y descriptivo por página | 3.1.1, 2.4.2 | `verify:build` + inspección |
| A11Y-STR-06 | El menú móvil es un `<dialog>` con `aria-label`; la nav de escritorio está en el DOM pero oculta con `display:none` a <1024 px (fuera del árbol de accesibilidad) | 1.3.1, 4.1.2 | Inspección + árbol de accesibilidad del navegador |
| A11Y-STR-07 | El documento no depende del orden visual: el DOM sigue el orden de lectura (cabecera → skip → main → pie) | 1.3.2 | Desactivar CSS y comprobar el orden |
| A11Y-STR-08 | Las listas son `<ul>`/`<ol>`/`<dl>` reales; no hay "listas" hechas con `div` y viñetas de imagen | 1.3.1 | Inspección |
| A11Y-STR-09 | `role="list"` **no** se añade a `ul` con `list-style: none` salvo que el lector lo requiera (si se quita el estilo en Safari, añadirlo) | 1.3.1 | Prueba en Safari/VoiceOver |

---

## 3. Teclado y foco

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-KBD-01 | El primer elemento enfocable es "Saltar al contenido"; al activarlo, el foco va a `<main>` y el siguiente `Tab` entra en el contenido | 2.4.1, 2.4.3 | `Tab` desde la barra de direcciones; observar el foco |
| A11Y-KBD-02 | El skip link es visible al enfocarlo (no solo para lectores): aparece arriba a la izquierda, fondo `--bg-primary`, borde 2 px `--focus-ring`, sin sombra | 2.4.7 | Captura con foco + sin foco |
| A11Y-KBD-03 | Todo elemento interactivo es alcanzable y operable con teclado (enlaces, botones, radios, select, checkbox, textarea) | 2.1.1 | Recorrido completo con `Tab`/`Shift+Tab` en las 9 rutas |
| A11Y-KBD-04 | El foco visible usa `outline: 2px solid var(--focus-ring); outline-offset: 2px` en todos los enfocables, en ambos temas; nunca `outline: none` sin sustituto | 2.4.7, 1.4.11 | Inspección CSS + captura de cada control enfocado |
| A11Y-KBD-05 | El foco nunca queda oculto por la cabecera fija: `html { scroll-padding-top: calc(var(--header-height) + var(--space-4)) }` | 2.4.11 | Tabulación con scroll; el elemento enfocado siempre es visible completo |
| A11Y-KBD-06 | No hay trampas de foco fuera del diálogo modal; el diálogo las tiene y se sale con `Escape` | 2.1.2 | 20 `Tab` seguidos: el foco no se queda atrapado fuera del menú |
| A11Y-KBD-07 | El grupo de radios del motivo se recorre con flechas (comportamiento nativo); `Space` marca, sin selección inicial | 2.1.1 | Prueba de teclado |
| A11Y-KBD-08 | Los enlaces abren en la misma pestaña salvo los externos y la política de privacidad (pestaña nueva, siempre con aviso accesible) | 3.2.5 | Inspección de `target`/`rel` y del texto oculto |
| A11Y-KBD-09 | No se interceptan atajos de una sola tecla ni se reasignan teclas del navegador | 2.1.4, 3.2.1 | Búsqueda de `keydown` globales |
| A11Y-KBD-10 | Tras navegar a otra ruta (cliente), el foco va a `<main id="contenido">` (`tabindex="-1"`) y un `role="status"` del layout anuncia "Página cargada: {h1}"; el `document.title` cambia y no se resetea el scroll sin motivo | 2.4.3, 2.4.2, 4.1.3 | Navegación interna con teclado y lector |
| A11Y-KBD-11 | El orden de tabulación coincide con el orden visual en 320, 768, 1024 y 1440 px | 2.4.3 | Recorrido visual con foco resaltado |
| A11Y-KBD-12 | Nunca se aplica `disabled` a un botón que tiene el foco (ni en envío ni en espera): se usa `aria-disabled="true"` y se ignoran las activaciones, para no perder el foco ni el contexto | 2.4.3, 3.2.2 | Prueba de envío y de 429 con teclado: el foco sigue en el botón |

---

## 4. Menú móvil (patrón obligatorio)

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-MENU-01 | Se abre con un `<button>` con `aria-expanded` y `aria-controls="menu-principal"`; el estado cambia al abrir/cerrar | 4.1.2 | Inspección + lector |
| A11Y-MENU-02 | Al abrir, el foco va al primer enlace del menú (no al contenedor) | 2.4.3 | Teclado |
| A11Y-MENU-03 | `Tab`/`Shift+Tab` ciclan solo dentro del diálogo mientras está abierto | 2.1.2 | 15 `Tab` seguidos |
| A11Y-MENU-04 | `Escape` cierra el menú y devuelve el foco al botón "Menú" | 2.1.2, 2.4.3 | Teclado |
| A11Y-MENU-05 | El contenido de la página queda inerte (nativo de `showModal()`); el scroll del documento se bloquea y se restaura al cerrar | 2.1.2, 1.4.10 | Rueda del ratón y teclado con el menú abierto |
| A11Y-MENU-06 | El botón "Cerrar" existe, mide 44×44 y está antes que los enlaces en el orden de foco | 2.5.8, 2.4.3 | Inspección |
| A11Y-MENU-07 | A ≥1024 px el diálogo no se abre y su contenido no aparece en el árbol de accesibilidad | 1.3.1 | Inspección del árbol |
| A11Y-MENU-08 | Sin JavaScript, la navegación sigue disponible desde el pie de página (todos los enlaces principales) | 2.1.1 | Navegador con JS desactivado |

---

## 5. Contraste

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-CON-01 | Todo texto normal cumple ≥ 4,5:1 y todo texto grande ≥ 3:1, en ambos temas, según la tabla §3.4 de `01-sistema-visual.md` | 1.4.3 | axe `color-contrast` + medición manual de los 14 pares |
| A11Y-CON-02 | Componentes de interfaz y límites funcionales ≥ 3:1 contra el fondo adyacente (bordes de campo con `--border-strong`) | 1.4.11 | Medición con color picker sobre el render real |
| A11Y-CON-03 | El anillo de foco ≥ 3:1 contra el fondo de la página y contra `--bg-surface` en ambos temas | 2.4.11, 1.4.11 | Medición |
| A11Y-CON-04 | Los enlaces del cuerpo están subrayados en reposo (no solo en hover) y su color de texto cumple 4,5:1 | 1.4.1 | Inspección + medición |
| A11Y-CON-05 | Ningún estado (error, activo, seleccionado, éxito, disponibilidad) se comunica solo por color: hay texto y, en campos, icono + borde | 1.4.1 | Revisión en escala de grises (captura desaturada) |
| A11Y-CON-06 | El tema oscuro se verifica sobre el render real, no sobre los hex: `--accent-primary` nunca se usa como texto ni borde | 1.4.3, 1.4.11 | Inspección + tabla de restricciones de `tokens.json` |
| A11Y-CON-07 | En Windows High Contrast / `forced-colors: active` los controles y el foco siguen siendo perceptibles (bordes con `currentColor`, sin iconos como imagen de fondo) | 1.4.11 | Prueba en modo de contraste alto |

**Ratios de referencia (calculados, ver §3.4 de `01-sistema-visual.md`):** texto principal 21,00:1 (claro) / 19,80:1 (oscuro); texto secundario 7,73:1 / 7,85:1; enlaces 10,26:1 / 6,05:1; blanco sobre acento 10,26:1; foco 10,26:1 / 6,05:1; borde de campo 3,26:1 / 3,74:1. Los pares que **no** cumplen (C13, C14, O12, O13, O14) tienen uso restringido documentado y su aparición es un defecto.

---

## 6. Objetivos táctiles y espaciado

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-TGT-01 | Todo control interactivo mide al menos 24×24 px de área efectiva (incluido el padding), con 44×44 px como objetivo de diseño | 2.5.8 | Medición en DevTools a 320 px |
| A11Y-TGT-02 | Enlaces dentro de una frase están exentos (SC 2.5.8), pero los enlaces sueltos (pie, tarjetas) tienen ≥ 44 px de alto | 2.5.8 | Medición |
| A11Y-TGT-03 | Los controles contiguos dejan ≥ 8 px de separación para evitar pulsaciones erróneas | 2.5.8 | Inspección a 320 px |
| A11Y-TGT-04 | El botón de tema, los iconos de la cabecera y el botón "Menú" son de 44×44 px | 2.5.8 | Medición |
| A11Y-TGT-05 | El checkbox de consentimiento tiene etiqueta clicable de ≥ 44 px de alto y 24×24 px de casilla real (nunca más pequeña) | 2.5.8 | Medición + clic en la etiqueta |

---

## 7. Formularios

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-FRM-01 | Cada campo tiene `<label for>` visible; el placeholder no sustituye a la etiqueta | 1.3.1, 3.3.2 | axe `label`; inspección |
| A11Y-FRM-02 | Los obligatorios se marcan con `required`, `aria-required="true"` y leyenda previa | 3.3.2 | axe + lector |
| A11Y-FRM-03 | Cada error está asociado con `aria-describedby` y el campo lleva `aria-invalid="true"` solo cuando hay error | 3.3.1 | axe + inspección |
| A11Y-FRM-04 | Tras un error de validación el foco va al primer campo inválido y los valores se conservan | 3.3.1, 2.4.3 | Prueba manual |
| A11Y-FRM-05 | El resumen de errores se anuncia con `role="alert"` y enlaza a cada campo | 3.3.1, 4.1.3 | Lector |
| A11Y-FRM-06 | El campo trampa (`website`) nunca recibe foco ni se anuncia | 2.1.1, 4.1.2 | Teclado + lector |
| A11Y-FRM-07 | El consentimiento no está preseleccionado y su enlace a la política está junto a la casilla, antes de enviar | 3.3.2, US-12 | Inspección |
| A11Y-FRM-08 | Los mensajes de error explican cómo corregir, no solo que algo falló | 3.3.3 | Revisión del microcopy de `04-formulario-y-estados.md` |
| A11Y-FRM-09 | El envío no exige reintroducir datos ya aportados; ante error no se vacía nada | 3.3.7 | Prueba manual |
| A11Y-FRM-10 | El propósito de los campos se declara con `autocomplete` (`name`, `email`) | 1.3.5 | axe `autocomplete-valid` |
| A11Y-FRM-11 | Los estados de envío se anuncian: `role="status"` al enviar y al terminar, `role="alert"` en error | 4.1.3 | Lector |
| A11Y-FRM-12 | El botón de envío mide 56 px de alto en móvil y el texto del botón cambia a "Enviando…" (no solo un icono) | 2.5.8, 2.4.4 | Medición + lector |
| A11Y-FRM-13 | Sin JS el formulario envía y responde (303/422/429/503 con HTML accesible) | 2.1.1 | Navegador sin JS |

---

## 8. Imágenes, iconos y contenido

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-IMG-01 | Toda imagen informativa tiene `alt` descriptivo y único (no el nombre del archivo, no "imagen") | 1.1.1 | axe `image-alt` + revisión |
| A11Y-IMG-02 | Las decorativas usan `alt=""` y no aportan información | 1.1.1 | Inspección |
| A11Y-IMG-03 | Los iconos decorativos van con `aria-hidden="true"` y `focusable="false"`; si son la única etiqueta, tienen nombre accesible | 1.1.1, 2.4.4 | axe + lector |
| A11Y-IMG-04 | Los enlaces de tarjeta con texto repetido ("Ver caso de estudio") se distinguen con texto oculto: "Ver caso de estudio: {título}" | 2.4.4 | Lista de enlaces del lector |
| A11Y-IMG-05 | Todo enlace externo anuncia "(se abre en una nueva pestaña)" | 3.2.5 | Lector |
| A11Y-IMG-06 | Los placeholders `[PENDIENTE]` son texto real (no una imagen con texto), legibles por lector | 1.1.1 | Inspección |
| A11Y-IMG-07 | No hay texto dentro de imágenes de contenido; las capturas llevan pie de foto con la explicación | 1.4.5 | Revisión de contenido |

---

## 9. Adaptación: zoom, reflow, espaciado de texto, orientación

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-ADP-01 | Zoom 200 % en 1280 px: sin scroll horizontal, sin texto recortado, sin solapamientos | 1.4.4 | Navegador a 200 % |
| A11Y-ADP-02 | Reflow a 320 px de ancho (equivalente a 400 % de zoom): una columna, sin scroll horizontal en ninguna ruta | 1.4.10 | DevTools 320 px |
| A11Y-ADP-03 | Con espaciado de texto forzado (`line-height: 1.5`, `letter-spacing: 0.12em`, `word-spacing: 0.16em`, párrafos a 2em) no se pierde contenido | 1.4.12 | Bookmarklet de text-spacing |
| A11Y-ADP-04 | La orientación vertical y horizontal funcionan sin pérdida (no se bloquea la rotación) | 1.3.4 | Dispositivo móvil |
| A11Y-ADP-05 | La única zona con scroll horizontal permitido es un contenedor de código o tabla con `overflow-x:auto`, `tabindex="0"` y `role="region"` etiquetado; nunca el `body` | 1.4.10 | `document.documentElement.scrollWidth` == `clientWidth` en cada ruta |
| A11Y-ADP-06 | El texto se mantiene legible con `prefers-contrast: more` (sin transparencias que degraden el contraste) | 1.4.3 (soporte) | Prueba con la preferencia activada |

---

## 10. Movimiento

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-MOT-01 | Con `prefers-reduced-motion: reduce` no hay desplazamientos, fundidos ni rotaciones: las duraciones pasan a 0,01 ms y `animation: none` | 2.3.3 | Emulación en DevTools + captura |
| A11Y-MOT-02 | No hay contenido que parpadee más de 3 veces por segundo | 2.3.1 | Inspección (no hay animaciones en bucle) |
| A11Y-MOT-03 | No hay movimiento automático que dure más de 5 s ni carruseles | 2.2.2 | Inspección |
| A11Y-MOT-04 | El cambio de tema es instantáneo, sin transición de color global | 2.3.3 (preferencia) | Inspección |
| A11Y-MOT-05 | Ninguna información depende del movimiento | 1.3.3 | Inspección |

---

## 11. Tema, idioma y consistencia

| ID | Criterio de aceptación | SC | Verificación |
|---|---|---|---|
| A11Y-THM-01 | El control de tema tiene nombre accesible constante ("Tema oscuro") y `aria-pressed` que refleja el estado | 4.1.2 | Lector |
| A11Y-THM-02 | Cambiar de tema no mueve el foco, no recarga y no pierde el estado del formulario | 3.2.2 | Prueba con el formulario a medio llenar |
| A11Y-THM-03 | Sin preferencia guardada se respeta `prefers-color-scheme`; la elección del usuario persiste entre rutas y recargas | US-09 | Prueba manual |
| A11Y-THM-04 | La navegación, la identificación y la ayuda (correo, CV, privacidad) están en el mismo lugar relativo en todas las páginas | 3.2.3, 3.2.4, 3.2.6 | Comparación entre rutas |
| A11Y-THM-05 | Los cambios de contexto no ocurren por el simple foco ni por escribir: solo al activar un control | 3.2.1, 3.2.2 | Prueba de teclado |
| A11Y-THM-06 | El idioma de la página es `es-CO`; los extranjerismos técnicos no llevan `lang` (son nombres propios de tecnología) | 3.1.1, 3.1.2 | Inspección |

---

## 12. Mapa de criterios WCAG 2.2 AA aplicables

| SC | Nivel | Aplica | Cómo se cumple | ID relacionado |
|---|---|---|---|---|
| 1.1.1 Contenido no textual | A | Sí | `alt` en retrato, portadas y capturas; iconos decorativos ocultos | A11Y-IMG-01…04 |
| 1.2.x Multimedia | A/AA | No | No hay audio ni vídeo | — |
| 1.3.1 Información y relaciones | A | Sí | Landmarks, encabezados, listas, `fieldset`/`legend`, `dl` | STR-01…08 |
| 1.3.2 Secuencia significativa | A | Sí | DOM en orden de lectura | STR-07 |
| 1.3.3 Características sensoriales | A | Sí | Ninguna instrucción del tipo "el botón rojo de la derecha" | MOT-05 |
| 1.3.4 Orientación | AA | Sí | Sin bloqueo de rotación | ADP-04 |
| 1.3.5 Identificar el propósito | AA | Sí | `autocomplete` en nombre y correo | FRM-10 |
| 1.4.1 Uso del color | A | Sí | Texto e iconos acompañan a todo estado | CON-05 |
| 1.4.3 Contraste (mínimo) | AA | Sí | 14 pares medidos en ambos temas | CON-01 |
| 1.4.4 Cambio de tamaño del texto | AA | Sí | 200 % sin pérdida | ADP-01 |
| 1.4.5 Imágenes de texto | AA | Sí | No se usa texto en imagen | IMG-07 |
| 1.4.10 Reflow | AA | Sí | 320 px sin scroll horizontal | ADP-02, ADP-05 |
| 1.4.11 Contraste no textual | AA | Sí | Bordes, foco y controles ≥ 3:1 | CON-02, CON-03 |
| 1.4.12 Espaciado del texto | AA | Sí | Sin pérdida con espaciado forzado | ADP-03 |
| 1.4.13 Contenido al pasar el puntero | AA | No | No hay tooltips ni popovers de hover | — |
| 2.1.1 Teclado | A | Sí | Todo operable con teclado | KBD-03 |
| 2.1.2 Sin trampas de teclado | A | Sí | Diálogo con salida por `Escape` | KBD-06, MENU-03/04 |
| 2.1.4 Atajos de una tecla | A | No | No hay atajos | KBD-09 |
| 2.2.1 Tiempo ajustable | A | No | No hay límites de tiempo (la cuenta atrás no bloquea contenido) | — |
| 2.2.2 Pausar, detener, ocultar | A | Sí | No hay movimiento automático | MOT-03 |
| 2.3.1 Umbral de tres destellos | A | Sí | Sin destellos | MOT-02 |
| 2.4.1 Evitar bloques | A | Sí | Skip link | STR-02, KBD-01 |
| 2.4.2 Título de página | A | Sí | `title` único | STR-05 |
| 2.4.3 Orden del foco | A | Sí | Orden lógico y foco gestionado en ruta y diálogo | KBD-03/10/11 |
| 2.4.4 Propósito de los enlaces | A | Sí | Texto de enlace explícito y distinguido por contexto | IMG-04 |
| 2.4.5 Múltiples vías | AA | Sí | Cabecera, pie y navegación entre casos | §1 de `03-paginas-y-componentes.md` |
| 2.4.6 Encabezados y etiquetas | AA | Sí | H1 único, jerarquía sin saltos, etiquetas descriptivas | STR-03 |
| 2.4.7 Foco visible | AA | Sí | Anillo de 2 px y offset 2 px, ambos temas | KBD-04, CON-03 |
| 2.4.11 Foco no oculto (mínimo) | AA | Sí | `scroll-padding-top` con la altura de la cabecera | KBD-05 |
| 2.5.1 Gestos del puntero | A | No | No hay gestos multipunto | — |
| 2.5.2 Cancelación del puntero | A | Sí | Botones activan en `click`, no en `pointerdown` | Prueba manual |
| 2.5.3 Etiqueta en el nombre | A | Sí | El texto visible forma parte del nombre accesible | axe `label-content-name-mismatch` |
| 2.5.4 Acciones por movimiento | A | No | No hay `devicemotion` | — |
| 2.5.7 Movimientos de arrastre | AA | No | No hay arrastre | — |
| 2.5.8 Tamaño mínimo del objetivo | AA | Sí | ≥ 24×24, diseño a 44×44 | TGT-01…05 |
| 3.1.1 Idioma de la página | A | Sí | `lang="es-CO"` | STR-05 |
| 3.1.2 Idioma de las partes | AA | Sí | Sin cambios de idioma relevantes | THM-06 |
| 3.2.1 Al recibir el foco | A | Sí | No hay cambios de contexto al enfocar | THM-05 |
| 3.2.2 Al recibir datos | A | Sí | Sin envíos ni navegaciones automáticas al escribir | THM-02/05 |
| 3.2.3 Navegación coherente | AA | Sí | Mismo orden de navegación en todas las rutas | THM-04 |
| 3.2.4 Identificación coherente | AA | Sí | Mismos componentes con la misma función | THM-04 |
| 3.2.6 Ayuda coherente | A | Sí | Correo, CV y privacidad siempre en el pie y en el contacto | THM-04 |
| 3.3.1 Identificación de errores | A | Sí | Mensaje por campo + resumen + `aria-invalid` | FRM-03/05 |
| 3.3.2 Etiquetas o instrucciones | A | Sí | Etiquetas visibles, leyenda de obligatorios, ayudas | FRM-01/02 |
| 3.3.3 Sugerencia de corrección | AA | Sí | Microcopy que indica cómo corregir | FRM-08 |
| 3.3.4 Prevención de errores | AA | Sí | Consentimiento explícito, confirmación, idempotencia | FRM-09 |
| 3.3.7 Entrada redundante | A | Sí | Sin reintroducción de datos | FRM-09 |
| 3.3.8 Autenticación accesible | AA | No | Sin autenticación | — |
| 4.1.2 Nombre, función, valor | A | Sí | Botones/radios/checkbox nativos; `aria-pressed` y `aria-expanded` correctos | THM-01, MENU-01 |
| 4.1.3 Mensajes de estado | AA | Sí | `role="status"` / `role="alert"` en formulario y filtros | FRM-11 |

**Fuera de alcance declarado (AAA):** 2.4.12, 2.4.13 y 1.4.6. No son requisito; si se cumplen por construcción, mejor.

---

## 13. Procedimientos de verificación manual

### 13.1 Teclado (todas las rutas, 320 y 1440 px)

1. Recargar con las manos fuera del ratón.
2. `Tab` una vez → aparece "Saltar al contenido"; `Enter` → foco en el `main`.
3. `Tab` por toda la página: cada parada tiene anillo visible y nombre comprensible; el orden coincide con el visual.
4. `Shift+Tab` hasta el principio: se vuelve a la barra del navegador sin quedarse encerrado.
5. En `/proyectos/`: recorrer los radios con flechas; comprobar que el contador se anuncia.
6. En `/contacto/`: enviar vacío; verificar el foco en el primer campo inválido y el resumen.
7. A 320 px: abrir el menú, recorrer sus enlaces, cerrar con `Escape` y confirmar que el foco vuelve al botón.
8. Desde una ruta, activar un enlace interno: el foco queda en `main#contenido` y el lector anuncia "Página cargada: {h1}"; el scroll queda al inicio del contenido.
9. Evidencia: vídeo o captura por ruta con la ruta del foco visible.

### 13.2 Lector de pantalla (NVDA en Chrome; VoiceOver en Safari/iOS)

1. Navegación por landmarks: `D`/rotor → "Principal", "Contenido principal", "Pie".
2. Navegación por encabezados: el outline coincide con el de `03-paginas-y-componentes.md`.
3. Formulario: cada campo se anuncia con etiqueta, obligatoriedad y ayuda; el error se lee al enfocar el campo; el resumen se anuncia una vez.
4. Envío: se anuncia "Enviando mensaje…" y, al terminar, el bloque de éxito; no hay anuncios duplicados en bucle.
5. Filtros: al cambiar el filtro se anuncia el nuevo conteo, sin leer toda la lista.
6. Menú móvil: al abrir se anuncia el diálogo y no se escapa el foco.
7. Evidencia: transcripción breve de los anuncios por pantalla.

### 13.3 Visual y adaptación

1. Zoom 200 % a 1280 px en las 9 rutas: sin scroll horizontal, sin solapamientos, sin texto cortado.
2. 320 px: `scrollWidth == clientWidth` en el `<html>`.
3. Text-spacing bookmarklet (1.4.12): nada se pierde.
4. Escala de grises: ningún estado depende solo del color.
5. `prefers-reduced-motion: reduce`: sin animaciones; el menú aparece sin desplazamiento.
6. Tema oscuro y claro: medir con el cuentagotas los 14 pares y el anillo de foco.
7. Windows High Contrast: bordes y foco siguen visibles.

---

## 14. Verificación automatizada (mínimos)

| Herramienta | Dónde | Umbral |
|---|---|---|
| `axe-core` en Vitest + jsdom | Componentes: Button, Field, ErrorSummary, MobileMenu, ProjectFilters, ThemeToggle, Alert | 0 violaciones `serious` o `critical` |
| Lighthouse CI (accesibilidad) | 9 rutas, móvil | 100 |
| `verify:build` | HTML estático | `lang`, un `h1`, `title`, `main`, skip link, `alt` presentes |
| Revisión de CSS | Repositorio | 0 `outline: none`, 0 hex fuera de `tokens.css`, 0 `!important` en color |

Automatización **no** cubre: orden de foco, anuncios dinámicos, trampa de foco, contraste real tras el render, zoom, High Contrast. Esos son los procedimientos de §13.

---

## 15. Registro de evidencias (formato para `docs/qa/`)

| Campo | Contenido exigido |
|---|---|
| Ruta | `/`, `/proyectos/`, … |
| Tema | claro / oscuro |
| Viewport | 320, 768, 1024, 1440 |
| Navegador y lector | Chrome + NVDA 2025.x, Safari + VoiceOver 17, etc. |
| Resultado por ID | `A11Y-STR-01: OK`, `A11Y-CON-06: OK`… |
| Capturas | Foco visible, menú abierto, error de formulario, estado de éxito |
| Hallazgos | ID, severidad (bloqueante/major/minor), descripción y captura |
| Conclusión | `APROBADO` solo con 0 bloqueantes y 0 majors |

---

## 16. Criterios de aceptación globales (gate de QA)

1. **0 violaciones** `critical` o `serious` de axe en las 9 rutas y en ambos temas.
2. **Lighthouse accesibilidad 100** en las 9 rutas (móvil).
3. **0 fallos** en los recorridos de teclado de §13.1 en las 9 rutas.
4. **0 fallos** en el guion de lector de pantalla de §13.2 en `/`, `/proyectos/`, `/contacto/`.
5. **0 fallos** de reflow a 320 px y zoom 200 %.
6. Todos los pares de contraste de §5 medidos y conformes; los pares restringidos (C13, C14, O12, O13, O14) no aparecen en el render.
7. Todo el microcopy de error coincide literalmente con `04-formulario-y-estados.md`.
8. `prefers-reduced-motion` verificado con captura antes/después.
9. El formulario funciona sin JS en los cinco casos del contrato (§8 de `03-contratos-api.md`).

Si cualquiera falla, la pantalla **no** está lista, aunque el diseño sea aprobado: el defecto vuelve a `frontend` y, si el problema es de especificación, a `diseno`.
