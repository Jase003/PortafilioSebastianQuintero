# 05 · Revisión independiente del rediseño visual (Bento Grid + Glass sutil)

**Revisor:** `revisor` · **Fecha:** 2026-12-13 · **Rama:** `feat/bento-glass-redesign` (base `feat/portfolio-mvp`)
**Alcance revisado:** 9 commits (`366ebbf..585cfcc`), 17 archivos, +2 930 / −271 líneas, más el artefacto compilado `dist/assets/style-BS_OqveP.css` y `ci.log`.
**Documentos usados como contrato:** `docs/requirements/06-rediseno-visual.md` (en adelante **06**), `docs/design/07-bento-glass.md` (**07**), `docs/design/01-sistema-visual.md` (**01**), `docs/design/03-paginas-y-componentes.md` (**03**), `docs/design/tokens.json`, `docs/architecture/01-stack.md`.

## Veredicto: **CAMBIOS REQUERIDOS**

El rediseño es de calidad alta: la restricción de color se cumple sin excepciones, los tokens nuevos están bien derivados, Tailwind genera correctamente `rounded-control/card/card-lg`, `shadow-elevated` y `border-glassline` con valores por tema, no hay una sola sombra de color, ni degradado de color, ni `style` en línea, y la CSP sigue intacta. Los 235 tests pasan sin `skip`, `npm run ci` está en verde y `verify:build` verifica 9 páginas.

Pero hay **6 hallazgos mayores** que impiden aprobar: uno cambia lógica de producto (el filtro `featured` del inicio se eliminó), uno es un mecanismo de accesibilidad que *parece* implementado y no funciona por orden de capas CSS, uno usa un token prohibido en oscuro (O13), uno deja el sistema visual documentado en contradicción con el código, uno puede dejar la página sin scroll al cambiar de tamaño con el menú abierto, y el presupuesto de JS dispara el umbral blando de `AC-RV-29`.

| Severidad | Nº | IDs |
|---|---|---|
| Blocker | 0 | — |
| Major | 6 | REV-RV-01 … REV-RV-06 |
| Minor | 9 | REV-RV-07 … REV-RV-15 |
| Nit | 4 | REV-RV-16 … REV-RV-19 |

---

## Resumen ejecutivo

**Lo que sostiene la aprobación técnica del enfoque**

- Paleta intacta: el diff de `tokens.css` es **puramente aditivo** en `:root` y `[data-theme='dark']`; los 14 hex y los 4 derivados no cambian ni un carácter. `grep` de hex en `src/**/*.tsx` = 0. Único color fuera de tokens en CSS: los `#333333/#CCCCCC/#000000` del bloque `@media print`, ya existentes antes del rediseño.
- Los tokens nuevos son derivaciones reales: `--glass-bg`/`--glass-border` son `color-mix()` de `--bg-primary`/`--text-secondary`; las sombras son negro puro con alfa (claro) y `#0A0A0A` + blanco (oscuro). No hay sombras de color, ni `text-shadow`, ni `filter: drop-shadow` en `.glass-*`, `.lift` ni `.control`.
- `backdrop-filter` aparece **una sola vez** (`.glass-surface`, navbar). Cero imágenes, fuentes o dependencias nuevas (`package.json` no está en el diff).
- La verificación de contraste de 07 §3.3 es aritméticamente correcta. Recalculé con WCAG 2.2 y coinciden G1 (14,45), G2 (5,32), G5 (3,55 vs 3,58 declarado), G8 (4,57), G13 (4,57) y N7 (10,26 / 7,20). Las opacidades 84/88 % y el borde al 80 % tienen margen real sobre los umbrales de 07 §3.4.
- El artefacto demuestra que Tailwind resolvió bien el mapeo: `.rounded-card{border-radius:1rem}`, `.shadow-elevated{--tw-shadow:var(--elevation-elevated)}`, `.border-glassline{border-color:var(--glass-border)}` y `[data-theme=dark]` redefine `--elevation-elevated`, así que la sombra **no** es estática.
- `prefers-reduced-motion` sí neutraliza el pulso (por la regla global `*{animation-duration:.01ms!important}`) y el `border-radius: 2px` del foco global se retiró correctamente, con lo que los anillos siguen el radio de píldoras y cápsula.
- Proceso: 9 commits atómicos y Conventional (`docs(req)`, `docs(design)`, `feat(ui)`, `fix(ui)`), `src/content/**` **sin cambios comiteados** y `src/content/profile.ts` **sin comitear** (`git status` → ` M`), exactamente como debía quedar.

**Lo que bloquea**

1. El inicio ya no respeta `featured`: hoy muestra 2 proyectos en lugar de 1 y el segundo está marcado `featured: false` (REV-RV-01).
2. El reset de `transform` en `prefers-reduced-motion` está en `@layer base` y las reglas que neutraliza están en `@layer components`, que gana siempre. El CSS *parece* correcto y no lo es (REV-RV-02).
3. `AboutPage` usa `--accent-primary` como borde en oscuro (1,93:1), uso explícitamente prohibido por O13 (REV-RV-03).
4. `01` y `03` no se versionaron: el sistema visual sigue prohibiendo el glass y limitando los radios a 8 px (REV-RV-04).
5. Menú abierto + cruce a `lg` = página sin scroll y sin control visible (REV-RV-05).
6. JS inicial 109,36 KB gzip: dentro del límite duro de 110, pero por encima del umbral de justificación de 105,58 de `AC-RV-29`, con 0,64 KB de margen (REV-RV-06).

---

## Hallazgos

### Major

#### REV-RV-01 · Se eliminó el filtro `featured` del inicio: cambio de contenido, no de presentación

- **Archivo:línea:** `src/pages/home/HomePage.tsx:32`
- **Qué está mal:** el diff sustituye
  `const featured = sortedProjects().filter((p) => p.featured).slice(0, 2); const list = featured.length > 0 ? featured : sortedProjects().slice(0, 2)`
  por `const list = sortedProjects().slice(0, 2)`.
- **Por qué importa:** con los datos actuales el resultado **cambia hoy**, no en teoría. `src/content/projects/proyecto-academico-1.ts:8` es `featured: true` (2026) y `proyecto-academico-2.ts:8` es `featured: false` (2026); `sortedProjects()` (`src/content/projects/index.ts:12-17`) ordena `featured` primero. Antes: 1 tarjeta en `/` (solo la destacada). Ahora: 2 tarjetas, y la segunda es un proyecto **no destacado** que se presenta en el inicio como si fuera curado. Contradice `D-RV-01` (06:52), N2 (06:34) y 06:89 ("No se toca: … orden y datos"), y deja el campo `featured` reducido a un badge decorativo. Es el único cambio de comportamiento del PR y pasó desapercibido porque ningún test cubre la selección del inicio (los tests de `ProjectCard` prueban el componente, no la página).
- **Dirección de solución:** restaurar la selección por `featured` con el fallback original. Si producto quiere 2 tarjetas siempre, es una decisión de `producto` que se documenta en 06, no un atajo de `frontend`.
  ```ts
  const featured = sortedProjects().filter((p) => p.featured).slice(0, 2)
  const list = featured.length > 0 ? featured : sortedProjects().slice(0, 2)
  ```
- **Cómo verificarlo:** `npm run build` y contar `<article>` en `dist/index.html` (debe haber 1 con los datos actuales); o añadir un test de `HomePage` que fije el número de tarjetas y que ninguna tenga `featured: false`.

#### REV-RV-02 · `prefers-reduced-motion` no elimina el desplazamiento: las reglas están en la capa que pierde

- **Archivo:línea:** `src/styles/base.css:41-47` (resets) frente a `src/styles/base.css:194-203` (reglas que neutralizan) y `src/styles/base.css:205-207`.
- **Qué está mal:** los resets se añadieron **dentro de `@layer base`** (el bloque `@media (prefers-reduced-motion: reduce)` de la línea 28), mientras que `transform: translateY(-2px)` y `animation: pulse-dot … infinite` viven en `@layer components`. En el CSS emitido el orden de capas queda fijado por la primera declaración (`@layer properties/theme/base/components/utilities`) y `components` gana a `base` con igual especificidad, **sin importar el orden de las reglas ni la media query**.
  Verificación en el artefacto `dist/assets/style-BS_OqveP.css`: `@layer base{…@media(prefers-reduced-motion:reduce){… .lift:hover{transform:none} .pulse-dot{animation:none}}}` aparece **antes** de `@layer components{…@media(hover:hover)and (pointer:fine){.lift:hover{transform:translateY(-2px);box-shadow:…}}}`. Resultado: con `reduce`, `.lift:hover` sigue aplicando el desplazamiento.
- **Por qué importa:** `AC-RV-23` (06:374) y 07 §5/§10.8 exigen eliminar el desplazamiento, no solo su duración ("para que la tarjeta no 'salte' 2 px"). Hoy el único efecto del reset es que el salto es instantáneo (`transition-duration: .01ms !important`), que es exactamente lo que el documento prohíbe. Peor: `qa` que revise el CSS verá el reset y lo dará por bueno. El pulso sí queda neutralizado, pero por la regla global `!important` de `base.css:36-38`, no por el reset (que también es código muerto).
- **Dirección de solución:** mover los dos resets a `@layer components`, junto a las reglas que neutralizan (o duplicar el `@media` ahí). No usar `!important` salvo para el reset de `transform`, si se prefiere blindarlo. Aprovechar para añadir el `.service-card::before{transition:none}` que pide 07 §5 y que hoy solo cubre la regla global.
  ```css
  @layer components {
    @media (prefers-reduced-motion: reduce) {
      .lift:hover { transform: none; box-shadow: var(--elevation-elevated); }
      .pulse-dot { animation: none; }
      .service-card::before { transition: none; }
    }
  }
  ```
- **Cómo verificarlo:** compilar y buscar en `dist/assets/*.css` que `.lift:hover{transform:none}` aparece **después** del bloque de `components`; en navegador, emular `prefers-reduced-motion` y comprobar con DevTools que el `transform` computado de una tarjeta en hover es `none`.

#### REV-RV-03 · `--accent-primary` como borde en tema oscuro (uso prohibido, O13)

- **Archivo:línea:** `src/pages/about/AboutPage.tsx:83` → `className="border-l-2 border-accent pl-4"` (`border-accent` = `--accent-primary` `#880000`).
- **Qué está mal:** `01:136` (O13) da `--accent-primary` sobre `--bg-primary` oscuro **1,93:1** y lo declara "Prohibido como borde, texto o icono en oscuro". `AC-RV-03` (06:167) mantiene O13 como prohibición, y 07 §4.5 lo dice con nombre propio al describir exactamente esta barra: "2 px `--accent-text` (no `--accent-primary`, que falla 3:1 en oscuro)". El rediseño aplicó la corrección en `ProjectsPage.tsx:88`, `ContactPage.tsx:245/286/325` y `HomePage.tsx:211` (todas `border-l-accent-text`/`bg-accent-text`) y **la olvidó en `AboutPage`**, que en realidad tocó (líneas 94 y 102 del diff), así que no es código heredado intocado.
  Cálculo: `L(#880000)=0,0524`; `L(#0A0A0A)=0,0030`; ratio `(0,1024)/(0,0530)=1,93:1`.
- **Por qué importa:** en oscuro la barra desaparece y el ojo pierde el marcador de lista; además incumple una regla dura del sistema (no es "decorativo, por tanto da igual": el sistema prohíbe el uso antes de discutir su función).
- **Dirección de solución:** `border-l-2 border-accent-text` (9,73:1 claro / 5,63:1 oscuro, N6 de 07).
- **Cómo verificarlo:** `grep -n "border-accent[^-]" src/**/*.tsx` → 0 resultados; en oscuro, medir el borde contra `#0A0A0A` (debe dar ≥ 6:1).

#### REV-RV-04 · `docs/design/01` y `03` no se versionaron: el sistema visual documentado contradice lo implementado

- **Archivo:línea:** `docs/design/01-sistema-visual.md:320-326` ("Máximo 8 px salvo `full`"), `:348` y `:473` (glassmorphism prohibido), `:425` (hover sin desplazamiento); `docs/design/03-paginas-y-componentes.md:113` (cabecera con borde inferior y `--shadow-xs`), `:655` (`Button` con radio `--radius-sm`), `:659` (`Card` con radio `--radius-lg`).
- **Qué está mal:** `06` §0 (06:13) y `P-RV-01` (06:570) exigen que `diseno` versione `01` y `03` **antes** de implementar; `R-RV-06` (06:499) y `M-RV-12` (06:482) exigen "0 contradicciones". El diff solo añade `07` y versiona `tokens.json` (1.1.0). `01` y `03` siguen vigentes con reglas que el código viola a propósito: radios de 8 px, glass prohibido, hover "sin desplazamiento" y `--shadow-xs` en la cabecera.
- **Por qué importa:** cualquiera que audite contra `01` (que es el documento vinculante por defecto) concluirá que el código está mal. `07` §8 declara sustituir **solo cuatro** reglas (radio máximo, glass, `backdrop-blur` y `transition-all`); no declara sustituir `D-RV-09` (06:60), `D-RV-11` (06:62) ni `AC-RV-05` (06:189), que el propio código incumple hoy (ver "Divergencias de contrato"). La deriva es real y es de governance, no cosmética: impide que `qa` sepa qué tabla aplicar.
- **Dirección de solución:** publicar una revisión de `01` §7 (radios/sombras/elevación), §10 (movimiento) y §14.5 (glass) con marca de "sustituido por 07 §2/§5/§3", y en `03` actualizar `Button`/`Card`/`Header`. Alternativa mínima aceptable: un índice de precedencia al principio de `01` y `03` que remita a `07` y liste las reglas derogadas. Corregir además en `06` las divergencias de la tabla de abajo.
- **Cómo verificarlo:** `grep -n "Máximo 8 px\|glassmorphism\|radius-sm\|radius-lg" docs/design/01-sistema-visual.md docs/design/03-paginas-y-componentes.md` → debe devolver 0 (o cada coincidencia debe estar marcada como derogada).

#### REV-RV-05 · Menú móvil abierto + cruce a `lg`: página sin scroll y sin control visible

- **Archivo:línea:** `src/components/layout/Header.tsx:11-25` (efecto que añade `scroll-locked` a `<html>`), `:79` (botón `lg:hidden`), `:97` (`dialog` `lg:hidden`).
- **Qué está mal:** el bloqueo de scroll se deriva del estado React `open`. Si el usuario abre el menú a <1024 px y la ventana pasa a ≥1024 px (rotación de tablet, redimensionado, zoom 200 % sobre 1280 px —caso explícito de 07 §4.11 y `AC-RV-25`—), el `<dialog>` y el botón pasan a `display:none`, pero `open` sigue `true` y `scroll-locked` sigue en `<html>`: la página queda inmóvil sin ningún control visible para desbloquearla. No hay `matchMedia` ni cierre por cambio de breakpoint en ningún punto del componente.
- **Por qué importa:** el usuario solo sale recargando. No es una regresión del PR (la versión anterior tenía el mismo patrón con `md:hidden` + `document.body.style.overflow`, ver `git diff` de `Header.tsx`), pero el rediseño **amplía la ventana de 768 a 1024 px** y traslada el bloqueo de `body` a `html`, y es el momento natural de cerrarlo: el componente se ha reescrito casi entero en `01cef2a`.
- **Dirección de solución:** derivar el bloqueo de la fuente de verdad nativa y cerrar al cruzar el breakpoint.
  ```ts
  useEffect(() => {
    const mq = matchMedia('(min-width: 64rem)')
    const onChange = () => { if (mq.matches && open) setOpen(false) }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [open])
  ```
  (y, si se quiere blindar, aplicar/quitar `scroll-locked` dentro de un efecto que dependa de `open && !mq.matches`).
- **Cómo verificarlo:** a 900 px, abrir el menú y arrastrar el borde hasta 1100 px: la página debe seguir desplazándose y el `class` de `<html>` no debe contener `scroll-locked`. Repetir con zoom 200 % sobre 1280 px.

#### REV-RV-06 · El presupuesto de JS supera el umbral blando de `AC-RV-29` con 0,64 KB de margen

- **Archivo:línea:** evidencia en `ci.log:84-85`; contrato en `docs/requirements/06-rediseno-visual.md:427-428` (`AC-RV-29`) y `docs/architecture/01-stack.md:10` y `:415`.
- **Qué está mal:** el artefacto mide `vendor-react` **97,83 KB** gzip + `app` **11,53 KB** gzip = **109,36 KB** de JS inicial en `/` (no hay chunk propio de Home, así que `app` es el entry). `AC-RV-29` admite ≤110 KB, pero exige justificación escrita y medida si el inicio pasa de **105,58 KB**; y `01-stack.md:415` afirma "4,5 KB de margen" cuando quedan **0,64 KB**. `07` §0 y §8 declaran "JS +0 KB", lo que es cierto como "cero código nuevo de librerías" y falso como medición.
- **Por qué importa:** el gate de release no se puede firmar como está, y cualquier microcambio futuro (un icono más, un texto más) rompe el límite duro. Dato que conviene explicar antes de aceptar la cifra: `vendor-react` creció **+2,33 KB con cero dependencias nuevas**, lo que no lo explica el markup; o la línea base de `01-stack.md` está desactualizada, o la medición anterior se hizo con otra versión de Vite/Tailwind. Nadie debe "cuadrar" el número sin saberlo.
- **Dirección de solución:** que `devops`/`qa` re-midan la línea base de `main` con este mismo build y archiven el número; si la base real es ~105,5 KB, añadir al PR la justificación medida de +3,9 KB (markup del hero, ventana de código y `ServiceIcon`) y actualizar `01-stack.md:415` y `07` §8. Si no se acepta la subida, recortar DOM decorativo (la ventana de código es lo más caro: ~1,5 KB de HTML).
- **Cómo verificarlo:** `npx gzip-size` o el reporte del build sobre `dist/assets/app-*.js` + `dist/assets/vendor-react-*.js`; comparar con la medición del mismo comando en `feat/portfolio-mvp`.

---

### Minor

#### REV-RV-07 · Solo 1 de los 4 fallbacks que exige 07 §3.2 está implementado

- **Archivo:línea:** `src/styles/base.css:173-180` (único fallback presente). Faltan `prefers-reduced-transparency`, `prefers-contrast: more` y `forced-colors: active` (07:311-331, y `AC-RV-08`/07 §6.4).
- **Qué está mal:** no hay bloque para preferencias de transparencia/contraste ni para alto contraste forzado. El fallback de `color-mix` **sí está cubierto**, pero no por `base.css`: Lightning CSS (Vite) emite automáticamente `:root{--glass-bg:var(--bg-primary)}` y `:root{--glass-border:var(--text-secondary)}` antes del `@supports (color: color-mix(in lab,red,red))`, es decir, degrada a **opaco + borde sólido**, que es exactamente la "regla de oro" de 07 §3.2. Conviene documentarlo para que nadie lo "arregle" dos veces.
- **Por qué importa:** un usuario con "Reducir transparencia" (Safari/macOS) o `prefers-contrast: more` sigue recibiendo una navbar translúcida con blur, que es el escenario que el documento quería eliminar. En `forced-colors` el impacto real es bajo porque el UA fuerza `Canvas/CanvasText`, pero la regla sigue siendo un requisito escrito.
- **Dirección de solución:** copiar tal cual los bloques 3 y 4 de 07 §3.2 (opaco + `border--border-strong` + `backdrop-filter:none`, y `Canvas/CanvasText` sin sombra).
- **Cómo verificarlo:** DevTools → Rendering → emular `prefers-contrast: more` y `forced-colors: active`; el `backdrop-filter` computado de `.glass-surface` debe ser `none`.

#### REV-RV-08 · La impresión no neutraliza el vidrio, la sombra ni la cabecera (AC-RV-26)

- **Archivo:línea:** `src/styles/base.css:342-380` (`@media print`).
- **Qué está mal:** el bloque solo fuerza tema claro y oculta `header nav, footer nav, .skip-link, button`. La cápsula (marca + enlace "CV") se imprime con `--glass-bg` translúcido, `border-radius: full`, `backdrop-filter` y `box-shadow: var(--elevation-elevated)`; `.mobile-menu`, `.project-visual` y `.hero-grid::before/after` tampoco se neutralizan.
- **Por qué importa:** `AC-RV-26` (06:399-401) exige ocultar cabecera y CTAs y "no aparecen sombras, superficies translúcidas ni radios". En la práctica muchos navegadores no imprimen `box-shadow` por defecto, así que el impacto visual es menor, pero el criterio está escrito y hoy es falso.
- **Dirección de solución:** en `@media print`: `header, footer { display:none !important }`, `*{ box-shadow:none !important }`, `.glass-surface{ background: #FFF; backdrop-filter:none; border-color:#000 }`, `.rounded-*{border-radius:0}` y ocultar `.hero-grid::before/::after` y `.project-visual`.
- **Cómo verificarlo:** vista previa de impresión de `/`, `/sobre-mi/` y un caso de estudio con "gráficos de fondo" activado.

#### REV-RV-09 · Copy nuevo en el estado vacío del inicio, fuera de `src/content/**`

- **Archivo:línea:** `src/pages/home/HomePage.tsx:164-173` (nuevo en el diff).
- **Qué está mal:** el estado vacío introduce dos textos nuevos — "Portafolio en construcción: estoy publicando los primeros casos de estudio." y el enlace "Ver servicios" — que no existen en `src/content/**`. No coinciden con el aviso ya existente de `ProjectsPage.tsx:88-91` ("Portafolio en construcción: los casos disponibles se publican a medida que el material esté verificado."), así que no son reutilización: es microcopy nuevo. 07 §4.4 lo presenta como "el texto existente", lo cual es incorrecto, y `AC-RV-15`/N2 (06:34) prohíben cambios de textos y microcopy. `content:check` no lo detecta porque valida `src/content/**`, no literales de página.
- **Por qué importa:** es contenido nuevo aprobado de facto por `frontend` sin pasar por `producto`, y crea dos avisos distintos para el mismo estado del producto. Hoy es inalcanzable (hay 2 proyectos), pero quedará en el código y se publicará en cuanto el catálogo se vacíe.
- **Dirección de solución:** reutilizar la constante del aviso de `ProjectsPage` (extraerla a `src/content/site.ts` o a un módulo compartido) o retirar el bloque hasta que `producto` defina el copy.
- **Cómo verificarlo:** `grep -rn "en construcción" src/` → debe haber una sola redacción, y el diff de textos frente a `feat/portfolio-mvp` debe ser vacío.

#### REV-RV-10 · `aria-disabled:opacity-60` sobrevive en "Reintentar" y se retiró del botón de envío

- **Archivo:línea:** `src/pages/contact/ContactPage.tsx:304` (se conserva) frente a `:552` (se eliminó en este mismo PR).
- **Qué está mal:** 07 §4.8 ("`aria-disabled="true"` … sin `opacity`") y el criterio de rechazo 5 de 07 §9 ("Se usa `opacity` para atenuar texto, botones o estados deshabilitados") lo prohíben. El PR lo corrigió en el submit y lo dejó en el botón de reintento, que además conserva `hover:bg-surface` sobre un control `aria-disabled`.
  Impacto medido: `opacity:.6` sobre `--text-primary #000000` y `--bg-surface #F8F9FA` da `#636363`, ratio **5,66:1** (claro); en oscuro `#A1A1A1` sobre `#141414` ≈ **6,6:1**. Cumple AA, por eso es Minor y no Major, pero rompe el principio explícito de 07 de no usar opacidad para estados.
- **Por qué importa:** inconsistencia interna del propio rediseño (dos botones del mismo componente, dos criterios) y pérdida del contraste calculado en uno de ellos.
- **Dirección de solución:** quitar `aria-disabled:opacity-60` y expresar el estado deshabilitado como el resto de la vista: `aria-disabled:cursor-not-allowed` + `aria-disabled:border-line` + texto sin atenuar (o `text-ink-muted`, que sigue cumpliendo 7,33:1).
- **Cómo verificarlo:** `grep -n "opacity" src/**/*.tsx` → 0 fuera de decorativos; en el navegador, con rate limit activo, el ratio del texto del botón ≥ 4,5:1.

#### REV-RV-11 · Falta `--color-scrim` y se usa un valor arbitrario que 07 §7.1 prohíbe

- **Archivo:línea:** `src/components/layout/Header.tsx:97` (`backdrop:bg-[var(--overlay-scrim)]`) y `src/styles/tokens.css:76-101` (sin `--color-scrim`).
- **Qué está mal:** 07 §2.5 pide mapear `--color-scrim: var(--overlay-scrim)` en `@theme inline`; no se hizo. En su lugar se usa un valor arbitrario `bg-[var(--overlay-scrim)]`, que 07 §7.1 lista como prohibido ("valores arbitrarios nuevos … `bg-[#...]`"). Compila correctamente (`.backdrop\:bg-\[var\(--overlay-scrim\)\]::backdrop{background-color:var(--overlay-scrim)}`), así que es deuda de consistencia, no un fallo funcional.
- **Por qué importa:** el proyecto venía de eliminar `rounded-[2px]`/`rounded-[10px]` de todos los componentes; dejar un arbitrario nuevo reabre el patrón que el rediseño quería cerrar, y el token falta en un `@theme` que se documenta como completo.
- **Dirección de solución:** añadir `--color-scrim: var(--overlay-scrim)` a `@theme inline` y usar `backdrop:bg-scrim`.
- **Cómo verificarlo:** `grep -n "bg-\[" src/**/*.tsx` → 0; `grep -n "bg-scrim" dist/assets/*.css` → presente.

#### REV-RV-12 · El CSS de producción incorpora clases generadas desde `docs/design/07`

- **Archivo:línea:** artefacto `dist/assets/style-BS_OqveP.css`; origen en `docs/design/07-bento-glass.md:83`, `:1036` y `:1138`.
- **Qué está mal:** el CSS compilado contiene `.rounded-\[2px\]`, `.rounded-\[10px\]`, `.p-\[18px\]`, `.text-\[15px\]`, `.z-\[\.\.\.\]`, `.duration-\[\.\.\.\]`, `.bg-\[\#\.\.\.\]{background-color:#...}` y `.p-\[\.\.\]{padding:..}`. Ninguna sale de `src/` (grep de `rounded-[`/`text-[15px]`/`p-[18px]` en `src/**/*.tsx` = 0); salen de los ejemplos *de la documentación*, porque Tailwind v4 detecta automáticamente el contenido del proyecto y `docs/` no está excluido. Dos de ellas (`background-color:#...`, `padding:..`) son CSS inválido que el navegador descarta.
- **Por qué importa:** peso y ruido en el artefacto (parte del delta de +1,85 KB gzip de CSS), y fragilidad: cualquier ejemplo de token que alguien escriba en `docs/` acabará en producción. No hay riesgo visual (las clases no se aplican), pero ensucia el `grep` de auditoría y hace creer que el código usa radios prohibidos.
- **Dirección de solución:** declarar el contenido explícito en `tokens.css` (`@source "../../src"; @source "../../index.html";`) o excluir documentación con `@source not "../../docs";`.
- **Cómo verificarlo:** rebuild y `grep -c "rounded-\\\\\[" dist/assets/*.css` → 0; el tamaño del CSS debe bajar unas décimas de KB.

#### REV-RV-13 · `Footer` no recibió el rediseño que 07 §4.9 especifica

- **Archivo:línea:** `src/components/layout/Footer.tsx:24`, `:30`, `:43`, `:53` (enlaces del pie).
- **Qué está mal:** 07 §7.2 incluye `Footer.tsx` en la lista de archivos a modificar y §4.9 pide "segmento decorativo de 48×2 px `bg-accent-text`" y enlaces `inline-flex min-h-11 items-center`. El archivo no aparece en el diff: los enlaces del pie quedan con la altura del texto (~17 px) y sin el acento.
- **Por qué importa:** el pie es la única superficie del sitio fuera del lenguaje visual nuevo (el resto ya usa `border-line`/`bg-surface`, así que no desentona de color, pero sí de geometría y de tamaño de objetivo). `AC-RV-24` pide ≥24×24 px para objetivos y ≥44 px para los principales; con `space-y-2` (8 px) y texto de 14 px, los enlaces del pie están en el límite de 2.5.8 y por debajo de la especificación del propio documento.
- **Dirección de solución:** aplicar §4.9: `inline-flex min-h-11 items-center` en los tres bloques de enlaces y el segmento `h-0.5 w-12 bg-accent-text`.
- **Cómo verificarlo:** DevTools sobre cada `<a>` del pie → caja ≥ 44 px de alto; y `grep -n "min-h-11" src/components/layout/Footer.tsx` → ≥ 1.

#### REV-RV-14 · Listas con `list-style:none` sin `role="list"` (pérdida de semántica en Safari/VoiceOver)

- **Archivo:línea:** `src/pages/home/HomePage.tsx:117` (`<ol>` de "Cómo trabajo"), `:185` (`<ul>` de servicios), `src/components/ui/ProjectCard.tsx:39` (`<ul aria-label="Tecnologías">`), `src/pages/services/ServicesPage.tsx:54`/`:69`/`:84`.
- **Qué está mal:** el preflight de Tailwind emite `ol,ul,menu{list-style:none}` (visible en el CSS compilado) y 07 §4.6 documenta el defecto con nombre (`A11Y-STR-09`) pidiendo `role="list"` cuando se pierde la semántica. No se añadió en ningún sitio. En el rediseño además se convirtieron listas en píldoras/grids donde el contenedor deja de verse como lista.
- **Por qué importa:** VoiceOver en Safari deja de anunciar "lista de 3 elementos" y el usuario pierde la pista de estructura, justo en la sección que el rediseño recompone ("Cómo trabajo", tecnologías, incluye/no incluye).
- **Dirección de solución:** añadir `role="list"` a los contenedores con `list-none` (no cambia el diseño ni la semántica en el resto de navegadores).
- **Cómo verificarlo:** VoiceOver/Safari en `/` y `/servicios/`: debe anunciar la lista y el número de elementos; `grep -c 'role="list"' src/**/*.tsx` coincide con el número de listas con `list-none`.

#### REV-RV-15 · El icono de reserva contradice `AC-RV-18` (debe mostrarse el índice)

- **Archivo:línea:** `src/components/ui/ServiceIcon.tsx:34-39` y `:55` (`{paths[id] ?? fallback}`).
- **Qué está mal:** `AC-RV-18` (06:326): "Y si un servicio no tiene glifo asignado se muestra su índice, sin inventar iconografía". La implementación dibuja un glifo genérico (rectángulo con líneas) en vez del índice, es decir, inventa iconografía. `D-RV-07` (06:58) dice lo mismo.
- **Por qué importa:** hoy los 4 `id` de `services.ts` tienen glifo, así que no se ve; el día que se añada un servicio, aparecerá un icono que no significa nada y el criterio de aceptación fallará silenciosamente.
- **Dirección de solución:** devolver el índice (`index + 1` o el texto del servicio) cuando no haya glifo, o eliminar el fallback y dejar que `producto`/`diseno` asignen glifo obligatorio (con test que lo garantice).
- **Cómo verificarlo:** test unitario de `ServiceIcon` con un `id` inexistente que espere el índice y no un `<svg>`.

---

### Nit

#### REV-RV-16 · Dos manejadores idénticos para el clic en el velo del diálogo

- **Archivo:línea:** `src/components/layout/Header.tsx:27-37` (listener nativo añadido en `585cfcc`) y `:94-96` (`onClick` de React, ya existente).
- **Qué está mal:** ambos ejecutan `if (event.target === event.currentTarget) closeMenu()` sobre el mismo `<dialog>`, así que un clic en el velo llama dos veces a `closeMenu()` (doble `setOpen`/`focus`). Inofensivo, pero es la definición de código muerto duplicado.
- **Dirección de solución:** quedarse con el `onClick` de React y borrar el efecto (o al revés, y documentar por qué el `onClick` no bastaba).
- **Cómo verificarlo:** un `console.count` temporal o un test con `userEvent.click` sobre el backdrop.

#### REV-RV-17 · Ruido de clases y de tokens

- **Archivo:línea:** `src/pages/contact/ContactPage.tsx:363`, `:395`, `:419`, `:449`, `:485` (`w-full` duplicado en la misma cadena); `src/styles/tokens.css:102` (sin salto de línea final); `src/styles/tokens.css:38-42` (`--duration-fast/base/slow` declarados) frente a `src/styles/base.css:183`/`:187-191` (transiciones con `200ms` literal); `docs/design/tokens.json` (601/−85 líneas por reformateo masivo de objetos de una línea a multilínea, mezclado con ~25 líneas de cambio semántico).
- **Qué está mal / por qué importa:** el `w-full` repetido delata un reemplazo en bloque sin releer; los tokens de duración quedan declarados y sin usar (o usados a medias: solo `.service-card::before` los usa); el reformateo de `tokens.json` mete 600 líneas de ruido en el commit `docs(design)` y degrada `git blame` para futuros cambios de token.
- **Dirección de solución:** limpiar el `w-full` duplicado, usar `var(--duration-slow)` en `.lift`/`.control`, nuevo salto de línea final en `tokens.css` y, si se acepta, dejar el reformateo de `tokens.json` en un commit `style(docs)` separado.
- **Cómo verificarlo:** `grep -c "w-full w-full" src/pages/contact/ContactPage.tsx` → 0; `tail -c1 src/styles/tokens.css` → `0x0A`.

#### REV-RV-18 · Detalles de la cápsula que no siguen 07 §4.1

- **Archivo:línea:** `src/components/layout/ThemeToggle.tsx:18-19` (`width="18" height="18"`; 07:442 pide icono de 20 px) y `src/components/layout/Header.tsx:47` (`gap-1` = 4 px entre enlaces).
- **Qué está mal:** el anillo de foco es 2 px + offset 2 px = 4 px por lado; con `gap-1` los anillos de dos enlaces consecutivos se tocan exactamente. 07 §4.1 pide `gap-2` (8 px) "para que el anillo no toque al vecino" y `AC-RV-09` exige que el anillo se vea completo.
- **Por qué importa:** cosmético y solo perceptible al tabular, pero es el único punto donde el foco de la cápsula puede leerse como una línea continua.
- **Dirección de solución:** `gap-2` en el `<nav>` de escritorio; icono a 20 px si se quiere fidelidad estricta.
- **Cómo verificarlo:** tabular por la navbar y comprobar que los anillos consecutivos no se tocan (a 1024 y 1440 px).

#### REV-RV-19 · Archivos sin seguimiento en la raíz y en `docs/qa/`

- **Archivo:línea:** `resumen.md` (documento de trabajo del autor) y `docs/qa/.audit-result.json`, `docs/qa/.audit2.json`, `docs/qa/.audit3.json`, `docs/qa/.tmp/` (artefactos de una auditoría en curso; no son míos: yo solo he escrito `docs/review/05-revision-rediseno.md`).
- **Qué está mal:** son archivos de trabajo, no entregables. Igual que los cambios sin comitear de `src/content/profile.ts`, no deben entrar en el commit del PR.
- **Dirección de solución:** dejarlos sin seguimiento o moverlos fuera del repo; añadir a `.gitignore` solo si es un patrón recurrente (`docs/qa/.*.json`, `docs/qa/.tmp/`).
- **Cómo verificarlo:** `git status --porcelain` antes del commit final debe mostrar únicamente ` M src/content/profile.ts` (ajeno al encargo) y `docs/review/**`. `git diff --cached --name-only` no debe listar ninguno de estos archivos.

---

## Verificación del punto 4 del encargo (tokens y generación de Tailwind)

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `tokens.json` ↔ `tokens.css` (radios, sombras, glass) | **Coinciden** carácter a carácter en los 3 radios, los 4 valores de sombra y los 5 tokens de glass; `tokens.json` añade el bloque `resolved` que pide 07 §2.4 | `docs/design/tokens.json:545-580` y `:947-970` vs `src/styles/tokens.css:27-42` y `:69-99` |
| `rounded-control/card/card-lg` generados | **Sí**, con valor por token | `.rounded-card{border-radius:1rem}`, `.rounded-control{border-radius:.75rem}`, `.rounded-card-lg{border-radius:1.25rem}` |
| `shadow-elevated` no estático | **Sí**: la utilidad emite `var(--elevation-elevated)` y `[data-theme=dark]` redefine el token, así que la sombra oscura (con `inset`) se aplica de verdad | `.shadow-elevated{--tw-shadow:var(--elevation-elevated);box-shadow:…}` + `[data-theme=dark]{--elevation-elevated:0 16px 40px …}` |
| `border-glassline` | **Sí**: `border-color:var(--glass-border)`, que sigue a `--text-secondary` por tema | `.border-glassline{border-color:var(--glass-border)}` |
| Fallback sin `color-mix` | **Cubierto automáticamente** por Lightning CSS (`--glass-bg:var(--bg-primary)` y `--glass-border:var(--text-secondary)` fuera del `@supports`), que es justo el fallback opaco de 07 §3.2 | CSS compilado, bloque `:root` |
| 14 hex intactos | **Sí**: el diff de `tokens.css` es solo aditivo; 601/−85 en `tokens.json` son reformateo, ningún hex de `color`/`colorDerived` cambia | `git diff -U0 … -- docs/design/tokens.json` |
| Sin `style` en línea | **Sí** (CSP-safe). Además el PR **retira** `document.body.style.overflow` a favor de la clase `.scroll-locked` | `grep "style=" src/**/*.tsx` → solo `JsonLd` (`dangerouslySetInnerHTML`, preexistente) |
| Sin dependencias nuevas | **Sí**: `package.json` y lockfile no aparecen en el diff; `ServiceIcon` no importa nada | `git diff --name-status` |

---

## Divergencias de contrato (documentación ↔ código)

Estas son las que un `qa`/`revisor` futuro encontrará y no debe tener que re-descubrir. Todas están vivas hoy.

| # | Contrato | Dice | Implementación | Veredicto |
|---|---|---|---|---|
| 1 | `D-RV-09` (06:60) | Hover de tarjeta con borde y subrayado, **sin** `transform` ni desplazamientos | `translateY(-2px)` en `.lift` (`base.css:195`) | 07 §8 no deroga D-RV-09 → **contradicción abierta** |
| 2 | `D-RV-11` + `AC-RV-05` (06:62, 06:189) | La única sombra nueva es `--shadow-sm` en la cápsula; `--shadow-md` sigue reservada al diálogo | `--shadow-elevated` en navbar, diálogo, ventana de código y hover de tarjetas/botones | **no cumple** (se implementó 07 §2.2) |
| 3 | `D-RV-02` + 06 §3.1 (06:53, 06:76) | Glass autorizado en la cápsula **y** en el panel del menú móvil | Menú opaco (`bg-primary`, `base.css:325-335`) | Se eligió la opción más segura, pero **06 debe actualizarse** (07 §10.3 lo reconoce; `M-RV-12` no) |
| 4 | 06 §3.3 (06:97) | Rejilla de proyectos 2–3 columnas en `xl` | 2 columnas fijas (`07:664`, `ProjectsPage.tsx:66`) | **06 debe corregirse** |
| 5 | `01` y `03` | Radios ≤ 8 px, glass prohibido, cabecera con borde y `--shadow-xs` | Sistema Bento con 12/16/20, glass y cápsula flotante | **REV-RV-04** |
| 6 | 06 §9 (06:585) | `lead` consolida `D-RV-01…12` como `D-34…D-45` en `05-preguntas.md` | Solo se añadió una nota remitiendo a `06` (`05-preguntas.md:110-112`) | Pendiente declarado; aceptable si no se cierra el PR sin él |
| 7 | `tokens.json` `shadow.allowedUsage` | Documentaba `--shadow-xs` (cabecera), `--shadow-sm` (skip link) y `--shadow-md` (diálogo, único uso) | Se **sustituyeron** esas tres entradas por `--shadow-control`/`--shadow-elevated` (`tokens.json:578-580`) | Pierde la traza de `--shadow-md`, que `AC-RV-05` sigue reservando al diálogo |

---

## Lo que está bien (breve)

- **Color y CSP:** cero hex nuevos, cero sombras de color, cero degradados de color, cero `style` en línea, `backdrop-filter` en un solo elemento y sobre una superficie que solo contiene etiquetas cortas. La restricción más difícil del encargo se cumple sin fisuras.
- **Contraste:** la tabla de 07 §3.3 es correcta y el peor caso está bien elegido (vidrio sobre negro en claro, sobre blanco en oscuro). **No hay texto de acento sobre vidrio** en ningún componente: la marca, los enlaces, el CV, el toggle y el botón de menú usan `text-ink`/`text-ink-muted`; `--accent-text` sobre vidrio solo aparece en la tabla como "prohibido". El estado activo se distingue por `aria-current` + `font-semibold` + `bg-surface`, no solo por color.
- **Foco:** se eliminó `border-radius: 2px` del foco global (necesario para píldoras y cápsula), el anillo es 2 px + offset 2 px, no hay `outline: none` en ningún componente, y la cápsula no usa `overflow:hidden`. Contraste del anillo sobre vidrio 7,06:1 / 4,57:1 (verificado).
- **Diálogo:** `<dialog>` nativo con `showModal()`, foco inicial al primer enlace, `Escape` nativo con retorno de foco, `aria-expanded`/`aria-controls` correctos y bloqueo de scroll por clase en vez de `style` inline. Mejor que el estado anterior.
- **Semántica:** `<ul>` → `<ol>` en "Cómo trabajo", `aria-hidden` en la cabecera geométrica de las tarjetas, `aria-hidden` en el visual del hero y en el punto de disponibilidad, `aria-labelledby` añadido a las tarjetas de servicio, y enlaces repetidos distinguidos con `<span class="sr-only">: {título}</span>`. Jerarquía de encabezados sin cambios (un `H1` por ruta, `H2` por tarjeta de servicio).
- **Objetivos:** todos los controles del rediseño cumplen `min-h-11` (44 px) o `h-11 w-11`; el checkbox conserva 24×24 con `rounded-sm` (4 px).
- **Rendimiento:** CSS total 8,15 KB gzip (delta ≈ +1,85 KB sobre los 6,3 KB de referencia, dentro del ≤ 4 KB de 07 §8 y del ≤ 20 KB de `01-stack.md`), JS de lógica +0, sin animaciones de layout, sin `will-change`, sin observers.
- **Regresión funcional:** `npm run ci` verde de punta a punta, **235/235 tests**, 0 `skip`/`only`, `verify:build` OK con 9 páginas, y ninguna aserción de test relajada (`ProjectCard.test` y `ThemeToggle.test` siguen comprobando roles y `aria-pressed`, no clases).

---

## Riesgos no verificados (no los doy por buenos)

1. **Contraste real sobre la cápsula con contenido debajo.** Las cifras de 07 §3.3 son composites calculados, no píxeles medidos. No he podido ejecutar navegador ni axe: la medición con cuentagotas sobre el H1 negro (claro) y sobre una tarjeta blanca (oscuro), con scroll, sigue pendiente (`R-RV-01`, `AC-RV-07`).
2. **Lighthouse / axe / Core Web Vitals.** Sin ejecución. `R-RV-11` sigue abierto: `M-RV-01…07` y `AC-RV-32` no están firmados con evidencia archivada. Mi valoración de rendimiento es estática (pesos del log, sin animaciones de layout, un solo blur), no medida.
3. **Matriz de navegadores de `backdrop-filter`** y comportamiento real de `prefers-reduced-transparency`/`forced-colors`. No verificado en dispositivo.
4. **La línea base de JS (105,58 KB) puede estar obsoleta**, porque `vendor-react` creció 2,33 KB sin dependencias nuevas. Si se confirma, `REV-RV-06` cambia de "exceso" a "documentación desactualizada" y habría que corregir `01-stack.md:10/:415` y 07 §8.
5. **`npm run smoke`** no aparece en `ci.log` (que cubre typecheck → lint → content:check → test → build → sitemap → verify:build). No puedo confirmar `AC-RV-30` en su segunda mitad.
6. **Contraste del checkbox nativo en oscuro.** `accent-color: #880000` sobre `#141414` daría 1,93:1, pero el proyecto no declara `color-scheme: dark`, así que el control se pinta con estilo claro del UA y el problema no se materializa. Conviene decidirlo explícitamente antes de añadir `color-scheme`.
7. **`resumen.md` y `profile.ts`**: confirmado que `profile.ts` está sin comitear y que `src/content/**` no tiene cambios comiteados. No he podido comprobar el *contenido* de los cambios sin comitear del autor (no son objeto de esta revisión y no los cuento como defecto).

---

## Recomendación al `lead`

**Antes de cerrar la rama, en este orden:**

1. **REV-RV-01** — restaurar el filtro `featured` en `/` (una línea) y añadir el test de la página; es lo único que cambia producto.
2. **REV-RV-02** — mover los resets de `prefers-reduced-motion` a `@layer components` y añadir `role="list"` (REV-RV-14) y `border-accent-text` en `AboutPage` (REV-RV-03) en el mismo commit de accesibilidad; son tres cambios de una línea más un bloque.
3. **REV-RV-04** — reasignar a `diseno` la revisión de `01` §7/§10/§14.5 y de `03` (`Button`, `Card`, `Header`), y corregir en `06` las filas 1-4 de "Divergencias de contrato". Sin esto el PR se apoya en dos verdades documentales.
4. **REV-RV-05** — cerrar el menú al cruzar `lg` (efecto de 6 líneas) y probar con redimensionado y zoom 200 %.
5. **REV-RV-06** — pedir a `devops`/`qa` la re-medición de la línea base con el mismo build y archivar la cifra; o justificar por escrito el +3,9 KB.
6. **REV-RV-07…REV-RV-15** — pueden ir en el ciclo de corrección: fallbacks de 07 §3.2, impresión, copy del estado vacío (devolver a `producto`), `opacity` del reintento, `--color-scrim`, `@source` acotado, `Footer` §4.9 y el fallback de `ServiceIcon`.

Tras los pasos 1-5, re-ejecutar `npm run ci` y `npm run smoke` y volver a pedir revisión: con esos cambios el veredicto pasa a **APROBADO CON OBSERVACIONES** (quedarían solo REV-RV-16…19 y los riesgos no verificados de Lighthouse).

**No hay bloqueantes.** Ningún hallazgo compromete datos, seguridad, CSP ni la corrección del formulario: la lógica de validación, idempotencia, honeypot, anuncios y foco al primer error está intacta en el diff de `ContactPage` (solo cambiaron cadenas de clase).
