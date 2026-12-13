# 07 · Revisión del refactor Presentational/Container y optimización de estilos

**Revisor:** `revisor` · **Fecha:** 2026-12-13 · **Rama:** `feat/presentational-container` sobre `feat/bento-glass-redesign`
**Rango revisado:** `feat/bento-glass-redesign..HEAD` = `647dd39` → `30b5c7b` → `c858447` → `68b5eb1` → `c43b1a8` (HEAD `c43b1a8`). Sin cambios en archivos versionados; en la raíz hay archivos **no versionados** (`resumen.md`, `ci.log`, `build.log`, `dist/`) y uno de ellos altera la medición de CSS (REV-RF-05).
**Contratos aplicados:** ADR-016 (`04-adrs.md:392-489`), `01-stack.md` §5/§5.1 (`:138-283`), `05-plan-implementacion.md` H10 (`:138-151`), `07-arquitectura-componentes.md` (§3-§5), `08-optimizacion-estilos.md` (§3-§6).
**Evidencia de artefacto:** `dist/` del árbol de trabajo (`dist/index.html`, `dist/assets/style-DENEpZ4I.css`, `dist/assets/*.js`), `ci.log`, `build.log`.
**Límites de esta revisión:** no ejecuté tests, builds ni el linter (mandato del rol). Las cifras de presupuesto salen de `ci.log`/`build.log` y del `dist/` presente; cuando no he podido atribuir una cifra lo digo explícitamente.

---

## Veredicto: **CAMBIOS REQUERIDOS**

El refactor **cumple el núcleo conceptual del patrón** en 6 de las 7 rutas con datos —los contenedores ya no importan `@/content` para presentar, los presentacionales no usan hooks ni leen contenido, y el markup/textos de las secciones extraídas son fieles al original— pero **no cumple el contrato verificable del hito**:

1. **La regla ESLint no bloquea lo que el ADR y `01-stack` §5.1 dicen que bloquea** (`use*`, `import.meta.env`, `@/content/**`, `@/pages/**`, `@/components/seo/**`), y además **pierde** la restricción `api/**`/`db/**` que ya existía (`eslint.config.js:60-96`). Es el hallazgo más grave porque es la garantía mecánica del patrón.
2. **`ContactPage.tsx` (614 líneas) no se refactorizó** y no hay enmienda de ADR que lo declare: es 1 de los 7 contenedores con ~60 `className` (`src/pages/contact/ContactPage.tsx:228-590`), justo donde `07` §3.4 y `08` §5.2 ponen el corte de mayor valor.
3. **Ninguna primitiva de `ui/` se creó** (0 de 6: `Button`/`Card`/`Pill`/`Section`/`SectionHeader`/`Field`), así que la duplicación del inventario `07` §3.5 sigue intacta y **AC-ARQ-04/13 y M-ARQ-01/04 no se pueden firmar**.
4. **Los presupuestos del hito están en rojo en el artefacto**: CSS **7,19 KB gzip** (gate 6,6) y JS inicial **108,40 KB gzip** = `app` 10,57 + `vendor-react` 97,83 (objetivo 106,92, blando 107). El commit de CSS *reduce* bytes, así que la causa no es el refactor: la identifico abajo (escaneo de markdown no excluido) y exige re-medición y `@source` correcto.
5. **No hay evidencia de paridad** (AC-ARQ-05/09): cero capturas registradas en `docs/qa/` para H10 y ningún test cubre el inicio, así que el único gate que protege "sin cambio visual" está sin firmar.

Nada de lo anterior es una regresión funcional ni de seguridad **introducida por el refactor**: el código movido es fiel. Lo que falla es el *alcance* entregado frente al contrato y el *refuerzo* que lo hace sostenible.

---

## 1. Adherencia a ADR-016 — verificación punto por punto

| # | Contrato (ADR-016) | Resultado | Evidencia |
|---|---|---|---|
| 1 | 7 contenedores con nombre `src/pages/<ruta>/<Ruta>PageContainer.tsx` (`:411`) | ❌ **0 de 7** con ese nombre | `src/pages/home/HomePage.tsx:15`, `projects/ProjectsPage.tsx:16`, `project-detail/ProjectDetailPage.tsx:8`, `services/ServicesPage.tsx:8`, `about/AboutPage.tsx:9`, `privacy/PrivacyPage.tsx:8`, `contact/ContactPage.tsx:55` |
| 2 | Contenedores **sin un solo `className`** (`:417`, AC-ARQ-03) | ❌ 6 de 7 ✅ / `ContactPage` ❌ | `grep className` en `src/pages`: 0 en 6 archivos; 60 en `ContactPage.tsx:228-590` |
| 3 | Contenedores son lo que importa `routes.tsx` (AC-ARQ-01) | ✅ | `src/routes.tsx` sin cambios; sigue importando esos `default export` |
| 4 | Presentacionales no importan `@/content/**` como valor (`:419`) | ✅ | 0 coincidencias de `@/content/(profile\|projects\|services\|site\|route-meta\|privacy)` en `src/components/sections` y `ui`; solo `import type` de `@/content/types` |
| 5 | Presentacionales no importan API, tema, SEO, páginas, layouts (`:419`) | ✅ | Misma búsqueda: 0 coincidencias |
| 6 | Presentacionales sin hooks ni `import.meta.env` (`:419`, AC-ARQ-02) | ✅ en código / ❌ en gate | 0 `useState/useEffect/useRef/useMemo` y 0 `import.meta.env` en `sections`/`ui`; pero el lint **no lo impide** (REV-RF-02) |
| 7 | Dirección única contenedor → `sections` → `ui` (`:420`) | ✅ | `Container`/`ButtonLink`/`ServiceIcon`/`ProjectCard` solo se importan desde arriba |
| 8 | Sin estado de UI en presentacionales; filtro controlado (`:419`) | ✅ | `ProjectsView.tsx:7-20` recibe `filter`/`onFilterChange`; el estado vive en `ProjectsPage.tsx:17` |
| 9 | Primitivas `ui/` con variantes cerradas (`:428-439`) | ❌ **ninguna creada** | `src/components/ui/` solo tiene `Container`, `ButtonLink`, `ProjectCard`, `ServiceIcon` (sin cambios salvo `ProjectCard.tsx:14`) |
| 10 | `ProjectCard` compone `Card`+`Pill`+`ButtonLink` y recibe `Pick<Project,…>` (`:439`) | ❌ | `ProjectCard.tsx:12` sigue recibiendo `project: Project` y sigue con cadenas inline (`:14`, `:23`, `:44`) |
| 11 | Cortes presentacionales con el nombre del requisito, uno por corte (`:441`) | ❌ | Se entrega uno por **página**: `AboutView`, `ProjectsView`, `ProjectDetailView`, `ServicesView`, `PrivacyView`; el inicio sí acierta (4 secciones) |
| 12 | `className` en primitivas **solo layout** (`:439`) | ✅ | `Container.tsx:3-4`; los `className` que recibe son de layout y llegan desde `sections/**` (y desde `ContactPage` mientras siga sin refactorizar) |
| 13 | Sin dependencias nuevas ni estado global (`:425`) | ✅ | `package.json` y `package-lock.json` fuera del diff |
| 14 | `routes.tsx` intacto, inicio eager (`:423`) | ✅ | `src/routes.tsx` no aparece en el diff |
| 15 | Shell/layout fuera de alcance (`:424`) | ✅ | `src/components/layout/**` sin cambios |
| 16 | WIP del autor resuelto antes del primer cambio (`:426`, `:487`) | ⚠️ **resuelto como commit del propio autor dentro de la rama** | `647dd39` es el primer commit del rango y precede al refactor: el riesgo de pérdida se evitó, pero el WIP entra en el diff del hito (ver §7) |

**Conclusión §1:** el patrón está *aplicado donde se aplicó* (higiene real de imports/hooks) y *no aplicado* en 2 de sus 3 patas (nombres/cortes y primitivas), más la excepción no declarada de contacto.

---

## 2. Hallazgos

### REV-RF-01 · Major · `ContactPage` queda fuera del refactor sin enmienda que lo declare

**Archivo:línea:** `src/pages/contact/ContactPage.tsx:55` (`export default function ContactPage`), `:228` (`<Container className="py-14">`), `:266-561` (formulario completo), `:564-590` (aside), `:363,395,419,449,485` (`w-full` duplicado dentro de la misma cadena). Contratos incumplidos: `04-adrs.md:411` (lista `ContactPageContainer` entre los 7), `:417` (0 `className`), `07-arquitectura-componentes.md:152` (**Must** con 7 presentacionales), `:245-250` (AC-ARQ-03), `08-optimizacion-estilos.md:568` ("la única página que justifica un corte real").

**Qué está mal y por qué importa:** el archivo no aparece en el diff (`git diff --stat feat/bento-glass-redesign..HEAD` no lo lista) y conserva 614 líneas con máquina de estados, 4 `useEffect`, 11 `useRef`, `import.meta.env` en módulo (`:23`), validación, envío **y** todo el JSX del formulario. Consecuencias concretas:
- **AC-ARQ-03 falla** y con él el criterio de "listo" nº4 de ADR-016 (`:484`) y `05-plan-implementacion.md:148` ("7 contenedores con 0 `className`").
- **La regla deja de ser una regla:** si el contenedor más grande puede llevar 60 clases, cualquier contenedor futuro puede alegar lo mismo. El patrón pasa de "límite verificable" a "estilo preferido".
- **El valor esperado no llega:** el formulario sigue sin poder probarse por partes; `ContactPage.a11y.test.tsx` sigue montando la página entera (P5 de `07` §1.1 intacto).
- La duplicación medida sigue viva: `mt-2 w-full control min-h-11 w-full rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink` aparece 5 veces byte a byte (`:363,395,419,449,485`), que es exactamente el "campo ×5" del inventario `07` §3.5.

**¿Es aceptable como excepción declarada?** **No tal como está.** Matices:
- Es *razonable* como **alcance diferido**: el formulario es lo más frágil en accesibilidad (`08` §6.1 paso 5 lo pone al final a propósito) y partirlo mal rompe `aria-describedby`/foco (R-ARQ-10, `07:426`). Diferirlo es una decisión defendible.
- Pero ADR-016 **no lo contempla**: su tabla de excepciones declaradas (`:418`) solo cubre `/contacto/gracias/` y `404`. Un `Must` diferido sin registro deja el ADR mintiendo sobre el estado del árbol.
- Además, hoy `ContactPage` **sí** cumple la definición semántica de contenedor (resuelve datos, metadatos, estado y decide qué se renderiza), así que no es un "contenedor falso": es un contenedor **sin la parte presentacional extraída**.

**Dirección de solución (una de las dos, no ambas):**
- **(A) Cumplir:** extraer `sections/contact/{ContactHeader,ContactForm,ContactValidationSummary,ContactErrorAlert,ContactSuccess,ContactAside}.tsx` recibiendo el modelo por props (`draft`, `errors`, `status`, `serverCode`, `retrySeconds`, `onChange`, `onSubmit`, `onRetry`, `refs`) y dejar en el contenedor solo la máquina de estados — exactamente el contrato de `08` §5.2:562-563 y `07` §3.4:152.
- **(B) Diferir con papel:** enmienda fechada en `04-adrs.md` (y `05-plan-implementacion.md` H10 + `07` §3.4) que (i) declare `ContactPage` excepción temporal, (ii) fije el criterio de excepción —"contenedor con JSX propio solo si el formulario no está extraído"—, (iii) liste el hito en que se cierra y (iv) deje escrito que AC-ARQ-03 **no** se cumple. Añadir además el test de sección que hoy no existe.

**Cómo verificarlo:** `grep -c "className" src/pages/contact/ContactPage.tsx` = 60 → debe ser 0 (A) o la excepción debe estar citada en el ADR (B). `wc -l` del contenedor frente a `sections/contact/*`.

---

### REV-RF-02 · Major · La regla ESLint no bloquea lo que el contrato dice, y pierde la restricción previa de `api/**`/`db/**`

**Archivo:línea:** `eslint.config.js:60-96` (bloque nuevo). Referencias de contrato: `01-stack.md:254-257` (tabla vinculante) y `:261-281` (config literal esperada), `04-adrs.md:419`, `:485`.

**Qué está mal y por qué importa** — cuatro defectos concretos, cada uno con su bypass:

1. **No hay `no-restricted-syntax`.** ADR-016 `:485` y `01-stack.md:255` exigen `MetaProperty[meta.name='import']` y `CallExpression[callee.name=/^use[A-Z]/]`. Ausentes en `eslint.config.js:60-96`. Consecuencia: un presentacional puede llamar `useState`/`useEffect` o leer `import.meta.env` y `npm run lint` pasa. `react-hooks/rules-of-hooks` (`eslint.config.js:21`) **no** detecta esto: un `useState` en el cuerpo de un componente es legal, y en SSR produce desajuste de hidratación (R-ARQ-08/`08` R-10). Es exactamente la garantía que el ADR llama "mecánica" (`:461`).
2. **`api/*`/`db/*` desaparecen para esos archivos.** En flat config la última coincidencia **sustituye** la regla (no fusiona opciones): el bloque de `:24-34` aplica a `src/**` y el de `:60-96` lo reemplaza con solo dos `patterns`. `01-stack.md:262-263` lo advierte literalmente ("*debe repetir los patrones de `api/**` y `db/**` para no perder esa restricción*"). Es una regresión de configuración introducida por este commit.
3. **`@/pages/*` no matchea las rutas reales.** `no-restricted-imports` usa `minimatch` y `*` no cruza `/`: `@/pages/*` casa `@/pages/home` pero **no** `@/pages/home/HomePage` (`eslint.config.js:85`). Con `@/pages/**` (como en `01-stack.md:271`) sí. La restricción de "presentacional no importa páginas" es hoy inerte.
4. **La enumeración de contenido deja huecos.** `eslint.config.js:67-78` lista 6 módulos en vez de `['@/content', '@/content/**']` (`01-stack.md:269`). Quedan fuera, entre otros, `@/content/types` —que **no** es solo tipos: exporta el valor `PENDING` en `src/content/types.ts:1`—, `@/content/projects/index`, `@/content/projects/<slug>` y `@/content/schema`. Un `import { PENDING } from '@/content/types'` en `sections/**` pasa el lint.

**Sobre `allowTypeImports`: no deja pasar datos.** Con `verbatimModuleSyntax: true` (`tsconfig.json:18`), `import type` se borra por completo, así que un tipo importado no puede arrastrar el módulo ni sus efectos al bundle: `allowTypeImports: true` es correcto y no debilita nada. El riesgo real es el inverso (punto 4): módulos de contenido con valor de runtime fuera de la lista.

**Falsos negativos que además no cubre ninguna regla:** `@/components/seo/**` (se puede importar `Seo`/`JsonLd` desde una sección y el lint no dice nada — ADR-016 `:419` lo prohíbe), y `ui` importando `sections` (`01-stack.md:256`; el propio doc deja el bloque como comentario en `:279-280`).

**Dirección de solución:** un solo bloque con **todos** los patrones del contrato, alineado literalmente con `01-stack.md:264-277`:

```js
// debe repetir api/db porque sustituye la regla del bloque src/**
patterns: [
  { group: ['api/*','api/**','db/*','db/**'], message: '…' },
  { group: ['@/content','@/content/**'], allowTypeImports: true, message: '…' },
  { group: ['@/lib/contact-client','@/lib/contact-validation','@/lib/theme','@/lib/seo'], allowTypeImports: true, message: '…' },
  { group: ['@/pages/**','@/layouts/**','@/components/seo/**'], message: '…' },
]
// + bloque solo para ui: { group: ['@/components/sections/**'] }
// + 'no-restricted-syntax' con los dos selectores de 01-stack.md:273-276
```

**Cómo verificarlo** (sonda, sin fixtures nuevos): en `src/components/sections/home/HeroSection.tsx`, añadir temporalmente y **consumiendo** los valores para no disparar `no-unused-vars`: `const [dummy] = useState(0); void dummy`, `const env = import.meta.env.MODE; void env`, `import { HomePage as Dummy } from '@/pages/home/HomePage'`, `import { sortedProjects as S } from '@/content/projects/index'` e `import 'api/contact'` (con `Dummy`/`S` referenciados en el JSX). Con el bloque corregido, `npm run lint` debe reportar **5** errores; hoy reporta **0** porque ninguna de las cinco formas está cubierta. Revertir las líneas al terminar. Para `@/content/types` decidir explícitamente si el valor `PENDING` se mueve a un módulo aparte o se excluye de la restricción.

---

### REV-RF-03 · Major · No se implementó ninguna primitiva: la duplicación del inventario sigue intacta

**Archivo:línea:** `src/components/ui/` contiene solo `Container.tsx`, `ButtonLink.tsx`, `ProjectCard.tsx`, `ServiceIcon.tsx`; contratos incumplidos en `04-adrs.md:428-439` (tabla vinculante de 6 archivos), `07-arquitectura-componentes.md:158-175` (§3.5, inventario y regla de oro), `08-optimizacion-estilos.md:250-441` (§3, contratos de `ButtonLink`/`Button`, `Card`, `Pill`, `Section`, `SectionHeader`, `Field`).

**Qué está mal y por qué importa:** el hito se llama "presentacional **y** optimización de estilos", y la mitad de estilos del código no existe. Efectos verificables:
- **H1 de página repetido 9 veces**, 7 de ellas byte a byte (`ProjectsView.tsx:26`, `ServicesView.tsx:11`, `AboutView.tsx:18`, `PrivacyView.tsx:11`, `ContactPage.tsx:231`, `ThanksPage.tsx:17`, `NotFoundPage.tsx:17`) y 2 con variante (`HeroSection.tsx:37-40`, `ProjectDetailView.tsx:46`). Tocar el H1 sigue siendo N ediciones (M-ARQ-01, `07:397`).
- La deriva que el hito venía a cerrar sigue viva: badges `px-2 py-0.5` (`ProjectCard.tsx:23`) vs `px-3 py-1` (`ProjectCard.tsx:44`) vs `px-2 py-1 text-[11px]` (`ProjectDetailView.tsx:55`).
- `Field`/`FieldError` no existen: los 6 mensajes de error siguen duplicados (`ContactPage.tsx:369-373,397-402,428-433,458-463,491-496,540-545`).
- AC-ARQ-04 (literales en primitivas), AC-ARQ-13 (una aparición por literal) y M-ARQ-01/M-ARQ-04 quedan sin cumplir; **el refactor no reduce la deuda que justificaba el ADR**, solo mejora la capa de datos.
- Efecto positivo real, para ser justos: la extracción sí evita que futuros cambios de copy vuelvan a tocar lógica, y `HeroSection`/`ContactSection` ya son reutilizables.

**Dirección de solución:** ejecutar los pasos 3–5 de `08` §6.1 en commits separados y en el orden prescrito (primitivas primero, cortes después — `08:566` prohíbe mezclarlos). Empezar por `SectionHeader` (colapsa los 7 H1 + 10 eyebrows) y `Button`/`Card` (colapsa los 3 botones secundarios inline y las 7 superficies), que son los de mayor retorno y menor riesgo.

**Cómo verificarlo:** `grep -rn "mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl" src` → debe dar **1** (la primitiva). Hoy da 7. `ls src/components/ui` debe listar `Card.tsx`, `Pill.tsx`, `Section.tsx`, `SectionHeader.tsx`, `Field.tsx`.

---

### REV-RF-04 · Major · Nombres y granularidad no son los del contrato: `*Page.tsx` + un `<X>View` por página

**Archivo:línea:** `src/pages/*/​*Page.tsx` (7 archivos) y `src/components/sections/{about/AboutView.tsx:4,projects/ProjectsView.tsx:7,projects/ProjectDetailView.tsx:12,services/ServicesView.tsx:6,privacy/PrivacyView.tsx:5}`. Contrato: `04-adrs.md:411` y `:441`, `01-stack.md:166-192` (árbol literal) y `:257`, `07:451`.

**Qué está mal y por qué importa:** hay dos desviaciones distintas con la misma causa (se entregó "mover JSX" en vez de "aplicar el contrato"):
1. **Nombre:** el ADR fija `*PageContainer.tsx` y `05-plan-implementacion.md:148` cuenta "7 contenedores `*PageContainer.tsx`". Resultado: **0 de 7**. Coste de corregirlo ahora: renombrar 7 archivos + 7 imports en `routes.tsx` (mecánico, cubierto por `npm run typecheck`). Coste de no corregirlo: el criterio de "listo" del hito no es verificable con un `grep` y el patrón vuelve a ser invisible en el árbol (`07` §3.3:139 ya avisó de que mantener el nombre "esconde el patrón", y P-ARQ-01 recomendó renombrar).
2. **Granularidad:** `AboutView`, `ServicesView`, `ProjectsView`, `ProjectDetailView` y `PrivacyView` son la **página entera** en otro archivo. Eso cumple el "0 `className` en el contenedor" de forma trivial (el contenedor es un `return` de una llamada) pero no entrega lo que el patrón promete: **una sección no se puede probar ni reutilizar por separado**, y cambiar el *aside* de privacidad sigue obligando a abrir un archivo de 55 líneas que también renderiza el resto. En el inicio sí se hizo bien (4 secciones), lo que demuestra que el criterio se conocía; la inconsistencia es el problema.
3. Falta por completo `src/components/sections/contact/**` (ver REV-RF-01).

**Dirección de solución:** renombrar los 7 contenedores (paso mecánico) y, en las 4 páginas convertidas en "vista monolítica", aplicar los cortes de `07` §3.4:148-153 / `08` §5.2:553-564 solo donde superan ~40 líneas de JSX (`ProjectsHeader`+`ProjectsFilterBar`+`ProjectsGrid`+`ProjectsEmptyState`, `ProjectDetailHeader`+`ProjectCaseStudy`+`ProjectPager`, `ServicesHeader`+`ServiceCard`, `PrivacyContent`). Si el equipo prefiere `*View` como forma canónica, **enmendar ADR-016 y `01-stack` §5** en el mismo cambio: hoy los dos documentos describen otra cosa y el siguiente que lea el contrato hará trabajo doble.

**Cómo verificarlo:** `ls src/pages/*/*PageContainer.tsx` → 7. `grep -c "className" src/pages/*/*PageContainer.tsx` → 0 en todos. `wc -l` de cada `*View` frente al umbral de `08` §3.0.

---

### REV-RF-05 · Major · Presupuestos del hito en rojo en el artefacto (CSS 7,19 KB y JS 108,40 KB gzip)

**Archivo:línea:** `ci.log:74` (`style-DENEpZ4I.css … gzip: 7.19 kB`), `build.log:20` (idéntico), `ci.log:85` (`app-CXCvpN_9.js … 10.57 kB`), `ci.log:86` (`vendor-react-BAaUiNXp.js … 97.83 kB`), `dist/index.html:12-13` (los dos scripts que carga `/`). Umbrales: `04-adrs.md:482` (CSS ≤ 6,6; JS ≤ 106,92 con techo 110), `07:323-340` (AC-ARQ-11/12), `08:513` y `:692`, `05-plan-implementacion.md:148`.

**Qué está mal y por qué importa:** el artefacto que se desplegaría incumple el gate que el propio ADR fija como "listo":
- **CSS 7,19 KB gzip** (31,47 kB sin comprimir) frente a 6,6 KB de techo. Supera incluso la aspiración inversa: `docs/review/06-cierre-rediseno.md:14,35` midió **6,83 KB gzip / 28,75 kB** en `694ba3f`. Es decir, en este rango el CSS creció ~2,7 kB sin comprimir **a pesar de** que `c43b1a8` elimina ~1,5 kB de reglas muertas.
- **JS inicial 108,40 KB gzip** (suma de `app` 10,57 + `vendor-react` 97,83, que son los dos únicos scripts de `dist/index.html:12-13`) frente a 106,92 de objetivo y 107 blando. El techo duro de 110 KB (ADR-015) **no** se rompe, pero el criterio de no-regresión sí.

**Atribución honesta (esto es lo que importa para decidir):** el refactor **no** puede ser la causa del crecimiento.
- El commit de CSS solo borra (`git show c43b1a8 -- src/styles/base.css`: 1 inserción, 67 borrados).
- No hay dependencias nuevas ni clases nuevas de utilidad: las cadenas de los `*View` se copiaron literales del origen.
- **Causa identificada para el CSS:** el CSS emitido contiene utilidades que **ningún** `className` de `src/` usa, lo que delata texto escaneado que no se excluye. `dist/assets/style-DENEpZ4I.css` contiene `.contents{display:contents}`, `.table{display:table}` y `.inline{display:inline}`, mientras en `src/` nadie usa `contents` ni `table` (`inline` solo como `sm:inline` en `Header.tsx:61`). El candidato está en la raíz del repo y **no está versionado**: `resumen.md:255` contiene `unsafe-inline` (→ `inline`) y `:16` contiene "portables" (→ `.table`). `@source not "../../docs"` (`tokens.css:2`) solo excluye `docs/`, no los markdown de la raíz.
- **Riesgo asociado y más serio que la cifra:** al depender de archivos no versionados, **el tamaño del CSS no es reproducible desde un checkout limpio de CI**. Un gate de presupuesto que cambia según lo que el autor tenga en su carpeta no es un gate. Coincide con R-07/R-09 de `08:734,736` materializados.

**Dirección de solución:**
1. Excluir explícitamente el ruido en `tokens.css`: `@source not "../../docs";` **+** `@source not "../../*.md";` (o, más limpio, sustituir la autodetección por inclusiones explícitas `@source "../../src"; @source "../../index.html";`). Con eso el CSS debería volver por debajo de 6,6 y el gate se vuelve reproducible.
2. Ejecutar y **archivar** las 3 sondas de `08` §4.3:497-507 (negativa: no aparecen `.text-2xs|.max-w-page|.ui-transition` —hoy ✅ confirmado por mí en el artefacto—; positiva; y de tamaño, con y sin `@source`) apuntando también a los `.md` de la raíz.
3. Re-medir en `c43b1a8` **después** del punto 1 y anotar commit, comando y cifra; si tras excluir el ruido sigue por encima de 106,92 KB de JS, entonces sí hay que revertir el cambio que lo provocó (`04-adrs.md:482`: "se revierte ese cambio, no se sube el número").

**Cómo verificarlo:** `Get-ChildItem dist/assets/*.css | % { Get-GzipKB $_.FullName }` (script de `08:518-528`) sobre un `git clone` limpio. Aceptación: CSS ≤ 6,6 y `app+vendor-react` ≤ 106,92 con `dist/index.html` como fuente de la lista de scripts.

---

### REV-RF-06 · Major · Sin evidencia de paridad: AC-ARQ-05/09 no se pueden firmar

**Archivo:línea:** `docs/qa/` (último informe: `05-defectos-rediseno.md`; **no existe** registro para H10); `docs/requirements/07-arquitectura-componentes.md:263-311` (AC-ARQ-05/09); `04-adrs.md:486` (90 capturas + 4 PDF + registro en `docs/qa/`); `05-plan-implementacion.md:148`.

**Qué está mal y por qué importa:** el único gate que demuestra "mismo producto" es la comparación de DOM normalizado + 90 capturas. No hay registro de ninguna de las dos, y la suite **no cubre el riesgo**: los 235 tests son los mismos de antes (`ci.log:51`), no hay ningún test nuevo de secciones, y ningún test referencia los anclajes del inicio (grep de `inicio-titulo|experiencia-titulo|proyectos-titulo|contacto-titulo` en `src`: solo las 4 secciones, cero tests). Por tanto, "no regresión" hoy es una afirmación del autor, no evidencia.

Lo que **sí** he podido verificar por lectura (ver §3): el texto y la estructura semántica de las secciones extraídas coinciden con el original carácter por carácter, y `npm run ci` está en verde (`ci.log:2-140`, incluido `verify:build` con 9 páginas).

**Dirección de solución:** `qa` ejecuta la matriz de `08` §2.2 (90 capturas + 4 PDF con `prefers-reduced-motion: reduce`) y archiva en `docs/qa/` el **registro** (commit base, commit revisado, fecha, método, resultado), no binarios. Añadir además 2 tests de sección con props literales (p. ej. `HeroSection` y `ProjectsView`) como red de seguridad barata: es el beneficio que el ADR promete (`04-adrs.md:460`) y hoy no se ejerce.

**Cómo verificarlo:** existencia de `docs/qa/06-*.md` con la tabla de 90 rutas×tema×ancho y del resultado "0 píxeles". `npm run test` con ≥ 237 tests si se añaden las dos pruebas de sección.

---

### REV-RF-07 · Minor · Limpieza de CSS incompleta respecto de `08` §4.2 / ADR-016 RT-16

**Archivo:línea:** lo hecho y bien, según `git show c43b1a8 -- src/styles/base.css` (1 inserción, 67 borrados): `.glass-surface` con sus 4 bloques `@supports`/media y su override de impresión, la regla `input[aria-invalid]` duplicada del `@layer base` y el `padding: auto` de `.item-menu`. Queda una sola regla de error, sin capa y con su comentario (`base.css:384-391`). Lo que falta, cada uno con su referencia:

| Pendiente | Evidencia | Contrato |
|---|---|---|
| `.item-menu` sin renombrar a `.nav-item-active` y conserva `border: var(--accent-primary) 4px solid` | `base.css:148-150`; uso en `Header.tsx:77` | `08:464`, `04-adrs.md:462` y `:474` |
| `--glass-bg` sigue declarado sin consumidor | `tokens.css:34` y `:76` | `08:471` (C-02) y S-03 `:749` |
| `200ms` literales en `.lift`/`.control` y `--duration-fast`/`--duration-base` sin retirar | `base.css:152-154`, `:156-162`; `tokens.css:41-42` | `08:470` (C-07) |
| Declaraciones sobrescritas de `.mobile-menu` (`border`, `border-radius`, `background-color`, `color`, `margin`, `width`) | `base.css:295-305` vs `Header.tsx:117` | `08:468` (C-06) |
| `@media print` no se movió a `src/styles/print.css` | `base.css:326-382` | `08:453,461` (S-10) |
| `header nav` redundante en la lista de `display:none` de impresión | `base.css:343-348` | `08:467` (C-10) |
| Sin `.nav-bar` → el header sigue con `bg-[var(--nav-bg)]` y sin fallbacks de accesibilidad (hueco O-3) | `Header.tsx:52`; `base.css` ya no tiene ningún fallback | `08:463` y `:718`, ADR-016 `:462` |

**Por qué importa:** no hay riesgo funcional (todas las acciones son de 0 píxeles según `08`), pero el commit `c43b1a8` dice "remove dead glass styles and duplicate error rule" y deja **dos** consumidores de tokens muertos que él mismo pudo dejar limpios, y deja pendiente lo único que **añade** valor de accesibilidad aprobado (O-3: `prefers-reduced-transparency`/`forced-colors` en la navbar). Además, mientras `.glass-surface` existía había 4 fallbacks; ahora el vidrio real (la navbar) no tiene **ninguno**, que es justo lo que `08:495` aprobó como O-3.
**Dirección:** un commit `refactor(css)` por acción de la tabla (o uno agrupado si el lead prefiere), sin tocar píxeles en condiciones por defecto.
**Cómo verificarlo:** `grep -n "glass-bg\|duration-fast\|duration-base" src/styles` → solo definiciones fuera de uso; `grep -c "item-menu" src` → 0; `ls src/styles/print.css`.

---

### REV-RF-08 · Minor · El copy de las secciones vive en el contenedor, no en el presentacional (M-ARQ-05 no se demuestra)

**Archivo:línea:** `src/pages/home/HomePage.tsx:36-55` (títulos, entradillas, `totalLabel`, `emptyText` pasados como literales).

**Qué está mal y por qué importa:** `07` §2.2:68 y M-ARQ-05 (`07:401`) prometen que cambiar el copy de un bloque toca **1 archivo presentacional y 0 líneas de lógica**. Hoy el copy del CTA y del bloque de proyectos está en el contenedor: cambiar "¿Buscas a alguien para tu equipo o un proyecto?" obliga a abrir `HomePage.tsx`, que también resuelve `featured`, `list` y el JSON-LD. La métrica que el hito usa para demostrar valor (prueba práctica registrada en el PR) no se puede pasar.
Matiz: como contrapartida, el copy queda en un solo sitio y no duplicado en el presentacional; el problema no es "dónde está" sino que la promesa del documento no se cumple.
**Dirección:** mover los literales de presentación a valores por defecto del propio presentacional (el contenedor solo los sobrescribe si necesita variar) o, si se decide lo contrario, corregir `07` §2.2/M-ARQ-05 para reflejar la convención real ("el copy vive en el contenedor").
**Cómo verificarlo:** elegir una cadena del bloque de contacto y comprobar en qué archivo se edita; debe ser exactamente uno de `src/components/sections/**`.

---

### REV-RF-09 · Minor · Rejilla y estado vacío duplicados entre inicio y proyectos

**Archivo:línea:** `src/components/sections/home/ProjectsSection.tsx:37-50` (grid `mt-8 grid gap-5 md:grid-cols-2` + estado vacío con enlace "Ver servicios") frente a `src/components/sections/projects/ProjectsView.tsx:58-78` (misma rejilla + estado vacío con `onReset` y "Limpiar filtro").

**Qué está mal y por qué importa:** el refactor movió la duplicación a la capa nueva en lugar de resolverla; `08` §5.2:559 pedía un `EmptyState` compartido (`title`, `body`, `action`) y `07` §3.4:148 pedía `ProjectsGrid`/`ProjectsEmptyState`. Impacto: dos estados vacíos con textos y acciones distintos que habrá que mantener en paralelo, y ninguna prueba que garantice que siguen siendo distintos **a propósito**.
Matiz importante: **no** son idénticos (los textos y la acción difieren legítimamente), así que unificarlos exige props, no un copia-pega; y el umbral de extracción de `08` §3.0.1 (≥3 apariciones) no se cumple con 2. Por eso es Minor y no Major: la acción correcta puede ser *documentar la divergencia* en lugar de extraer.
**Dirección:** extraer `EmptyState` con `action` como `ReactNode` si `qa`/`diseno` confirman que las dos variantes se mantienen; en caso contrario, dejar constancia en `07` §3.5 de que son dos estados distintos por diseño.
**Cómo verificarlo:** `grep -rn "mt-8 grid gap-5 md:grid-cols-2" src` → 2 hoy, 1 si se extrae.

---

### REV-RF-10 · Minor · Props de dominio completas vs props explícitas: dos contratos con autoridad simultánea

**Archivo:línea:** `src/components/sections/home/HeroSection.tsx:21-29` (`profile: Profile`), `src/components/sections/about/AboutView.tsx:4-12` (`profile: Profile`), `src/components/sections/projects/ProjectDetailView.tsx:12-20` (`project: Project`).

**Qué está mal y por qué importa:** `08` §5.2:555 fija para el héroe una lista de props explícitas (`name`, `role`, `location`, `valueProposition`, `availability`, `cv`, `primary`, `secondary`); ADR-016 R-ARQ-02 (`:472`) recomienda lo contrario ("pasar el objeto de dominio ya resuelto"). Ambas frases son normativas hoy. La implementación eligió el objeto de dominio (defendible: menos pasamanos), pero eso deja a `HeroSection` acoplada a todo el modelo `Profile` (incluido `links`, que no usa) y a `08` desactualizado. El riesgo real es que el siguiente cambio se resuelva discutiendo en vez de leyendo.
**Dirección:** registrar la decisión en ADR-016 (una frase: "se pasa el objeto de dominio resuelto; `08` §5.2 se alinea en su revisión 1.1") o estrechar las props de `HeroSection` a lo que consume. No ambas.
**Cómo verificarlo:** coherencia entre `04-adrs.md:439/472` y `08:555`; hoy se contradicen.

---

### REV-RF-11 · Minor · `ProjectCard` conserva la API ancha y no compone las primitivas

**Archivo:línea:** `src/components/ui/ProjectCard.tsx:12` (`{ project }: { project: Project }`), `:14`, `:23`, `:44` (cadenas inline).

**Qué está mal y por qué importa:** ADR-016 `:439` exige `Pick<Project, 'slug'|'title'|'summary'|'year'|'type'|'featured'|'technologies'>` y composición `Card`+`Pill`+`ButtonLink`. Nada de eso ocurrió (el único cambio del rango es `h-full → h-fit` en `:14`, que además viene del WIP). Efecto práctico: la tarjeta sigue acoplada a `sections: ProjectSections` y `cover`, que no renderiza; y es el **único** componente presentacional con test (`ProjectCard.test.tsx`), así que la red de seguridad sigue midiendo la misma pieza.
**Dirección:** estrechar la prop al `Pick` (tipos, no comportamiento: 0 píxeles) y dejar la composición con primitivas para el paso 3 de `08` §6.1.
**Cómo verificarlo:** `grep -n "Pick<Project" src/components/ui/ProjectCard.tsx`; el DOM de la tarjeta no cambia (`dist/index.html`: `article` con `project-visual`, `h2`, `ul` y enlace "Ver caso de estudio").

---

### REV-RF-12 · Minor · Trazabilidad documental del hito sin actualizar (AC-ARQ-17)

**Archivo:línea:** `docs/requirements/04-trazabilidad.md` y `docs/requirements/05-preguntas.md` no contienen ninguna referencia a `AC-ARQ` (grep sobre `docs/`: solo aparecen en `07`, `04-adrs`, `05-plan` y `01-stack`).

**Qué está mal y por qué importa:** `07:380-387` (AC-ARQ-17) exige que `04-trazabilidad.md` refleje AC-ARQ-01…17 y que las decisiones de nomenclatura (P-ARQ-01…07) queden registradas en `05-preguntas.md`. Sin eso, el estado del hito solo se puede reconstruir leyendo el código, que es de donde veníamos.
**Dirección:** `producto`/`lead` añaden la fila de H10 con los 17 criterios y su estado real (varios en ❌ hoy), y registran la decisión de nombres (`*Page` vs `*PageContainer`) y la excepción de contacto.
**Cómo verificarlo:** `grep -c "AC-ARQ" docs/requirements/04-trazabilidad.md` > 0.

---

### REV-RF-13 · Nit · Higiene de commits y propiedad de carpetas

**Archivo:línea:** `647dd39` (`feat(content)`) y `30b5c7b` (`docs(arch)`).

**Qué está mal:** (i) `647dd39` se anuncia como "content … navigation refinements" pero además **cambia layout y semántica**: elimina `id="inicio|experiencia|proyectos|contacto"` y las clases `relative flex min-h-[calc(100dvh-var(--header-height))] flex-col items-center` de las 4 secciones del inicio (`git show 647dd39 -- src/pages/home/HomePage.tsx`) y `h-full → h-fit` en `ProjectCard`. Un `git revert` del contenido revertiría también el layout, y un `git log --stat` no lo delata. (ii) `30b5c7b` es `docs(arch)` pero introduce `docs/requirements/07` y `docs/design/08`, carpetas cuyo dueño es `producto` y `diseno` (AGENTS.md).
**Por qué importa:** trazabilidad y atribución; si mañana hay que aislar el cambio visual, el mensaje no ayuda. No hay impacto en el producto.
**Dirección:** en el siguiente ciclo, separar contenido de layout en dos commits (`feat(content)` / `refactor(ui)`) y usar `docs(arch)` solo para `docs/architecture/`.

---

### REV-RF-14 · Nit · Dos detalles de forma

- `src/components/sections/projects/ProjectsView.tsx:7-20` recibe `projects` **y** `visible`, cuando `projects` solo alimenta el aviso de `:80` (`projects.length < 2`). Basta un `totalCount: number` o el booleano `showConstructionNotice`; menos props, misma interfaz.
- **`src/components/sections/projects/ProjectDetailView.tsx:21-27`** construye el array `sections` (ids + títulos de presentación) dentro del presentacional, mientras `07` §3.4:149 lo asigna al contenedor. Es coherente con "los títulos son presentación", pero conviene fijarlo por escrito porque hoy los dos documentos no coinciden.

---

## 3. No regresión: comparación de markup, textos y clases

Método: `git show feat/bento-glass-redesign:<archivo>` frente al árbol actual, comparando texto visible, estructura semántica, `aria-*`, `id` y cadenas de clases (normalizando orden/indentación).

| Ruta | Contenedor | Textos | Estructura / `aria` | Clases | Nota |
|---|---|---|---|---|---|
| `/` | `HomePage.tsx` | ✅ idénticos (incluye `Ver los 2 proyectos →` y el estado vacío) | ✅ salvo `id` de sección (ver §7) | ✅ literales | `role="list"` y su `eslint-disable` migraron con el `<ol>` a `ExperienceSection.tsx:1,20` |
| `/proyectos/` | `ProjectsPage.tsx` | ✅ | ✅ (`role="status"`, `aria-label` del select) | ✅ | `ProjectFilter` exportado desde la vista y consumido por el contenedor: dirección correcta |
| `/proyectos/<slug>/` | `ProjectDetailPage.tsx` | ✅ "Proyecto académico" preservado (`ProjectDetailView.tsx:6-10`) | ✅ (`aria-current`, `aria-labelledby` por sección) | ✅ | `formatYear` sigue en el presentacional, permitido (`@/lib/format`) |
| `/servicios/` | `ServicesPage.tsx` | ✅ "Consultar {nombre}" intacto | ✅ (`article` + `aria-labelledby` por servicio) | ✅ | 0 cambios semánticos |
| `/sobre-mi/` | `AboutPage.tsx` | ✅ (texto de `profile` interpolado igual) | ✅ (`dl` de formación, `aside` retrato) | ✅ | solo cambia indentación del grid |
| `/privacidad/` | `PrivacyPage.tsx` | ✅ | ✅ (`.prose`, `h2` por sección) | ✅ | — |
| `/contacto/` | `ContactPage.tsx` | — | — | — | archivo intacto: 0 riesgo de regresión y 0 beneficio (REV-RF-01) |

**Mapeos que `07` §3.5:175 y ADR-016 `:443` prohíben unificar:** verificados preservados. `typeLabel` sigue con **dos** mapas y dos textos distintos ("Académico" en `ProjectCard.tsx:6-10`, "Proyecto académico" en `ProjectDetailView.tsx:6-10`), y "Correo" (resumen) vs "Correo electrónico" (campo) sigue en `ContactPage.tsx:601` y `:378`. **No hay pérdida de microcopy.**

**Clases dinámicas (R-ARQ-04):** el único `template string` de clase del refactor es `` `lift rounded-card … ${index === 0 ? 'lg:col-span-5' : …}` `` (`ExperienceSection.tsx:24-26`), copiado del original: los tres literales existen en el CSS emitido (`lg:col-span-5`, `lg:col-span-4`, `md:col-span-2 lg:col-span-3`). No hay concatenación de nombres de utilidad en ninguna parte. ✅

**Metadatos y SEO:** los 6 contenedores conservan exactamente el mismo `Seo` con los mismos valores; `ProjectDetailPage.tsx:23-28` mantiene `ogType="article"`; `HomePage.tsx:19-32` mantiene el `Person` JSON-LD; `src/routes.tsx`, `src/content/**` (salvo WIP) y `deploy/` intactos. `dist/index.html` conserva `title`, `description`, canonical, OG/Twitter y `lang="es-CO"`. `verify:build OK — 9 páginas` (`ci.log:140`). ✅

**Suite:** 235 tests / 19 archivos en verde (`ci.log:29-51`); 0 `skip`/`only` (no aparece ninguno en los logs y no se tocaron tests). No se eliminó ninguna prueba. ✅ **Pero:** 0 pruebas nuevas, y ninguna cubre los anclajes del inicio.

---

## 4. Estilos: ¿limpieza real?

**Lo que es real y verificable (bien):**
- `.glass-surface` y sus 4 bloques `@supports`/media + su override de impresión: **eliminados** (`git show c43b1a8`), 0 usos previos en TSX → riesgo 0, ganancia real (C-01).
- Regla `input[aria-invalid]` del `@layer base`: **eliminada**; sobrevive una sola, sin capa (`base.css:384-391`), que es la que gana (C-04, R-04 de `08:731`).
- `padding: auto` de `.item-menu`: eliminado (C-03, la parte de 0 píxeles).

**Lo que no está hecho:** ver REV-RF-07 (tabla con 7 pendientes y su contrato).

**Clases nuevas sin uso:** el refactor **no** añade ninguna clase propia. Las utilidades no usadas que aparecen en el CSS emitido (`.table`, `.contents`, `.inline` sin variante) **no vienen de `src/`** sino de markdown escaneado (§REV-RF-05). `.h-fit` (`ProjectCard.tsx:14`) sí se usa.

**`@source`:** la directiva existe (`tokens.css:2`) y funciona **para `docs/`** (verificado: no hay `.text-2xs|.max-w-page|.ui-transition|container-page|link-hover|z-sticky` en `dist/assets/style-DENEpZ4I.css`). **No** cubre los markdown de la raíz, que es la fuga real. Las 3 sondas de `08` §4.3 no están registradas en ningún documento.

**Sobre el "7,01 KB" del encargo:** en la evidencia del repositorio la cifra es **7,19 KB gzip** (`ci.log:74` y `build.log:20`, ambos sobre `style-DENEpZ4I.css`, el mismo archivo que referencia `dist/index.html:14`). Si el autor midió 7,01 en otro árbol, la diferencia (~0,18 KB) es coherente con ruido de candidatos de markdown; en cualquier caso **ambas** superan el techo de 6,6. Atribución: no es el refactor; es (a) ruido de escaneo no versionado y (b) un CSS de partida ya más alto (6,83 según `06:35`) que la cifra de 6,6 del ADR.

---

## 5. La regla ESLint: ¿bloquea de verdad?

| Comprobación | ¿Bloquea? | Detalle |
|---|---|---|
| `import { profile } from '@/content/profile'` en `sections/**` | ✅ Sí | `eslint.config.js:67-78` |
| `import { projects } from '@/content/projects/index'` | ❌ **No** | La enumeración no cubre subrutas; `01-stack.md:269` pedía `@/content/**` |
| `import { PENDING } from '@/content/types'` (valor real, `types.ts:1`) | ❌ **No** | `@/content/types` no está en la lista |
| `import { Seo } from '@/components/seo/Seo'` | ❌ **No** | Falta `@/components/seo/**` (ADR-016 `:419`) |
| `import HomePage from '@/pages/home/HomePage'` | ❌ **No** | `@/pages/*` no cruza `/`; hace falta `@/pages/**` |
| `import x from 'api/contact'` / `'db/x'` en `sections/**` | ❌ **No** | El bloque nuevo **sustituye** la regla global de `:24-34` que sí los restringía |
| `useState`/`useEffect`/`useRef` en `sections/**` | ❌ **No** | No se añadió `no-restricted-syntax` (`01-stack.md:255`, ADR-016 `:485`); `react-hooks` no lo detecta |
| `import.meta.env` en `sections/**` | ❌ **No** | Misma causa |
| `import type { Project } from '@/content/types'` | ✅ Permitido a propósito | Correcto: `verbatimModuleSyntax: true` (`tsconfig.json:18`) borra el import; **no** puede transportar datos al bundle |
| Import dinámico `await import('@/content/profile')` | ✅ Sí (solo si el módulo está en la lista) | `no-restricted-imports` también inspecciona `ImportExpression`; el hueco vuelve a ser la lista incompleta: `await import('@/content/projects/index')` pasa |

**Conclusión:** la regla solo bloquea los imports —estáticos o dinámicos— de los **6 módulos enumerados**. Para el resto de formas del contrato (`use*`, `import.meta.env`, subrutas de contenido, `components/seo`, `pages/**`) no existe, y en `api/**`/`db/**` es una **regresión** frente a lo que ya estaba configurado. El estado actual del código es limpio (lo verifiqué con grep), pero el refuerzo que el ADR vende como "mecánico" (`:461`) no existe todavía → REV-RF-02.

---

## 6. Riesgos del refactor (más allá de los hallazgos)

| Riesgo | Estado real | Comentario |
|---|---|---|
| **Sobre-abstracción** (R-ARQ-01) | **No se materializó** | 8 archivos de sección + 6 contenedores; ninguno trivial por fragmentación excesiva |
| **Props pasamanos** (R-ARQ-02) | **Aceptable** | Máximo 2 niveles; `HomePage` pasa 2–5 props por sección; única redundancia en REV-RF-14 |
| **Duplicación de vistas** | **Sí, parcial** | 4 páginas convertidas en "una vista = una página" (REV-RF-04) + rejilla/estado vacío duplicados (REV-RF-09) |
| **Pérdida de variantes** (R-02 de `08`) | **No** | `bg-surface` (héroe) vs `bg-canvas` (CTA) preservados (`HeroSection.tsx:61` / `ContactSection.tsx:31`); `px-2.5` y `text-[11px]` intactos |
| **Tamaño de chunks** | **Sin cambio atribuible al refactor** | `app` 10,57 y `vendor-react` 97,83; el inicio sigue eager y `routes.tsx` no cambió. La suma incumple el objetivo (§REV-RF-05) pero no hay import dinámico nuevo ni dependencia nueva |
| **Accesibilidad** | **Sin regresión detectada** | `aria-labelledby`/`id`/`role="list"`/`aria-current` conservados; el `eslint-disable` de `no-redundant-roles` migró al archivo correcto (`ExperienceSection.tsx:1`) |
| **Contact no refactorizado** | **Riesgo abierto** | REV-RF-01: es donde viven el foco al primer error, los anuncios y los ids; moverlo mal es el único sitio donde este patrón puede romper accesibilidad (R-ARQ-10) |

---

## 7. Observaciones sobre el WIP del autor (no computan como defectos del refactor)

Se registran porque **viajan en la misma rama y se desplegarían juntos**, no porque sean responsabilidad del refactor. `647dd39` es un commit propio y separado del refactor (correcto), pero dentro del rango revisado.

| # | Observación | Evidencia | Efecto |
|---|---|---|---|
| W-1 | `proyecto-academico-2.featured: false → true` **reabre REV-RV-01** (hallazgo que `docs/review/06-cierre-rediseno.md:24` cerró como RESUELTO) | `src/content/projects/proyecto-academico-2.ts:8`; `dist/index.html:17` renderiza **2** tarjetas | El inicio vuelve a mostrar una tarjeta con título `[PENDIENTE]` |
| W-2 | Se eliminaron los `id` de sección del inicio (`inicio`, `experiencia`, `proyectos`, `contacto`) y las clases `min-h-[calc(100dvh-var(--header-height))]` | `647dd39` sobre `HomePage.tsx`; `HeroSection.tsx:31` | Contra AC-ARQ-05 (`07:269`, "id de anclaje idénticos"). Sin `id`, los enlaces `/#experiencia` dejan de existir (hoy ninguno los usa) y `my-auto` (`HeroSection.tsx:32`) queda sin efecto porque ya no hay contenedor flex de altura completa → **cambio de layout probable** en `/` |
| W-3 | `location: '[Bogotá, Colombia]'` con corchetes visibles en el héroe | `src/content/profile.ts:12`; `dist/index.html:17` | Texto literal con corchetes en producción; `content:check` no lo detecta (solo busca `[PENDIENTE]`) |
| W-4 | `scroll-padding-top: 66px` en duro reemplaza `calc(var(--header-height) + 1rem)` | `base.css:24` | Deja `--header-height` (`tokens.css:29,50`) sin consumidor; ya estaba documentado como F-09 en `08:191`, ahora es definitivo |

**Recomendación:** el `lead` confirma con el autor si W-1 y W-2 son intencionados. Si lo son, deben entrar como decisión de producto/diseño **fuera** de este hito (y `qa` re-basar las capturas); si no, revertirlos antes de cerrar, porque el gate de 0 píxeles se mide contra la rama base y hoy no cuadraría.

---

## 8. Preguntas abiertas y supuestos

1. **¿`*PageContainer.tsx` o `*Page.tsx`?** El contrato dice lo primero (`04-adrs.md:411`, `01-stack.md:167-173`); el código hace lo segundo. Supongo que fue una omisión, no una decisión: no hay enmienda ni nota en `05-preguntas.md`. La corrección es mecánica.
2. **¿`*View` canónico o cortes por sección?** Supongo que `*View` fue una simplificación de alcance. Si se acepta como forma canónica, hay que enmendar ADR-016 y `01-stack` §5, no solo dejarlo.
3. **¿La excepción de `ContactPage` está aprobada por el `lead`?** No encontré registro en `docs/`. Mi supuesto: **no** está aprobada y debe formalizarse (REV-RF-01).
4. **¿La medición de CSS de referencia es 6,6 o 6,83?** `06:35` documenta 6,83 para `694ba3f`; ADR/`08` usan 6,6. Supongo que 6,6 viene de una medición anterior a `@source not`. Cualquiera de las dos está por debajo de 7,19, así que la conclusión no cambia, pero el número oficial debe fijarse.
5. **¿Se ejecutó `npm run smoke`?** `ci.log` termina en `verify:build` (`:137-140`). AC-ARQ-08 exige smoke o su declaración de no verificable (`07:443`, S-ARQ-10). No lo doy por bueno.
6. **No pude atribuir con certeza el +1,8 KB de `vendor-react`** (97,83 vs 95,5 documentado) sin ejecutar builds. No añado dependencias, así que lo más probable es que la cifra documentada sea de otro estado del árbol; queda como riesgo no verificado.
7. **`dist/` no es reproducible desde el repo** mientras `@source` dependa de archivos no versionados (REV-RF-05). Supuesto: CI parte de un checkout limpio, por lo que su CSS será menor que el medido aquí.

---

## 9. Lo que está bien (breve)

- **El límite se respetó de verdad en la capa nueva:** 0 imports de contenido como valor, 0 hooks y 0 `import.meta.env` en `src/components/sections/**` y `ui/**`. No es trivial y es la parte que más fácil se rompe.
- **Fidelidad del movimiento:** textos carácter por carácter, `aria-*`, `id` de campos y encabezados, y cadenas de clases copiadas literales. La prohibición de unificar `typeLabel` y "Correo"/"Correo electrónico" se cumplió (`ProjectDetailView.tsx:6-10` vs `ProjectCard.tsx:6-10`).
- **La dirección de dependencias es limpia:** nadie importa "hacia arriba"; `ProjectFilter` viaja de la vista al contenedor, que es el sentido correcto.
- **El estado de UI quedó en el contenedor:** `ProjectsView` es controlado (`:7-20`) y `ProjectsPage.tsx:17` conserva `useState`/`useMemo`.
- **Un commit por asunto** con Conventional Commits (`refactor(ui)`, `chore(lint)`, `refactor(css)`, `docs(arch)`) y el WIP del autor separado en su propio commit.
- **La limpieza de CSS que se hizo es de riesgo 0** y está justificada con evidencia (0 usos, regla duplicada).

---

## 10. Recomendación de siguiente paso para el `lead`

**Orden de trabajo sugerido (3 ciclos máximo, sin mezclar):**

1. **Ciclo 1 — refuerzo y presupuesto (barato, desbloquea todo lo demás):**
   - `eslint.config.js`: un bloque con todos los patrones de `01-stack.md:264-277` + `no-restricted-syntax` (REV-RF-02). Verificación con la sonda de 5 errores.
   - `tokens.css`: excluir markdown de la raíz / inclusiones explícitas y re-medir CSS (REV-RF-05).
   - Decidir y ejecutar: renombrar a `*PageContainer.tsx` (REV-RF-04.1) y cerrar la tabla de CSS pendiente de `08` §4.2 (REV-RF-07).
2. **Ciclo 2 — alcance del patrón:** primitivas `SectionHeader`, `Section` y `Button`/`Card` primero (REV-RF-03), cortes por sección en las 4 vistas monolíticas (REV-RF-04.2) y `ContactPage` (REV-RF-01) o su enmienda de ADR.
3. **Ciclo 3 — evidencia:** `qa` ejecuta la matriz de 90 capturas + 4 PDF y la archiva en `docs/qa/`; 2 tests de sección nuevos; actualizar `04-trazabilidad.md` con el estado real de AC-ARQ-01…17 (REV-RF-06, REV-RF-12).

**Antes de cualquier `push`/`merge`:** confirmar con el autor W-1 y W-2 (§7), decidir el número oficial de CSS de referencia y no firmar `AC-ARQ-05/09` sin el registro de capturas.

**No bloquea el patrón pero sí el release:** `proyecto-academico-2` vuelve a estar `featured` con `[PENDIENTE]` visible en `/` (W-1) y `location` con corchetes (W-3).
