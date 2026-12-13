# 05 · Decisiones, supuestos y preguntas abiertas

**Versión:** 1.0 · **Fecha:** 2026-12-13 · **Autor:** `producto`
Este documento es el registro vivo de lo que se decidió, lo que se asumió y lo que falta. Toda decisión que cambie el alcance se anota aquí primero.

---

## 1. Decisiones tomadas

| ID | Decisión | Alternativas descartadas | Motivo | Impacta |
|---|---|---|---|---|
| D-01 | El objetivo del sitio es **dual**: empleo y freelance, con dos llamados a la acción diferenciados | Solo empleo; solo freelance; solo marca personal | Elección del autor; mezcla viable si el mensaje se separa por rutas | REQ-01, REQ-06 |
| D-02 | Público mixto con **reclutador técnico como audiencia primaria** | Cliente freelance como primaria | Es quien valida las capacidades técnicas y de mayor volumen esperado | REQ-01, REQ-03, REQ-04 |
| D-03 | El sitio es **solo en español** en el MVP | Bilingüe; inglés | Reduce alcance de contenido y evita traducciones incompletas | REQ-10, REQ-16 |
| D-04 | **Sin analítica en el MVP** | GA4; Plausible/Umami; contador propio | Banner de cookies y dependencias innecesarias; las métricas del MVP se verifican por checklist | REQ-14, OB-5 |
| D-05 | **Blog fuera del MVP** → fase 2 | Blog markdown en MVP | Un blog vacío resta credibilidad; el autor no puede sostener cadencia ahora | REQ-13 |
| D-06 | **Servicios freelance en el MVP**, acotados a lo que el autor puede entregar hoy | Servicios en fase 2; solo señal de disponibilidad; eliminar sección | El autor quiere doble objetivo; el catálogo acotado evita sobrepromesa | REQ-06, RG-07 |
| D-07 | **Formulario con backend propio y base de datos** | Servicio externo de formularios; `mailto` | Elección explícita del autor; más control, más responsabilidad | REQ-07, REQ-12, NFR-04, NFR-05 |
| D-08 | **Proyectos académicos como base**, cantidad según material disponible (mínimo 2 casos completos) | Solo proyectos propios nuevos; lanzar sin proyectos | Disponibilidad inmediata de evidencia; se evita retrasar el MVP | REQ-03, REQ-04, RG-01, RG-02 |
| D-09 | **Dominio propio + hosting gratuito**, presupuesto recurrente ≈ 0 | Solo subdominio; hosting de pago | Elección del autor; condiciona elección de proveedores | DEP-03, DEP-04, NFR-08 |
| D-10 | **Identidad visual**: acento `#880000`, tema claro y oscuro conmutables | Tema único; otra paleta | Ya definida en el `README.md` del repositorio | REQ-09, REQ-01 |
| D-11 | **El autor mantiene el sitio**: React/Next.js es aceptable para él | Estático puro; CMS | Declaró soltura con Next.js; el CMS se descartó por coste y mantenimiento | NFR-07, REQ-18 |
| D-12 | **Métrica de éxito del MVP: publicación y actualización a tiempo**, sin objetivos de tráfico | 3 contactos; 1 entrevista; 50 visitas/mes | Sin analítica ni difusión, cualquier cifra de tráfico sería inventada | OB-1…OB-5 |
| D-13 | **Sin testimonios en el MVP** | Testimonios genéricos | No existen testimonios reales; inventarlos rompe la promesa de credibilidad | REQ-15 |
| D-14 | **Blog, testimonios y analítica se priorizan por evidencia de uso**, no por calendario | Fechas fijas por fase | El autor es estudiante con tiempo limitado | Fase 2 |

---

## 2. Supuestos

| ID | Supuesto | Riesgo si es falso | Acción si se invalida |
|---|---|---|---|
| S-01 | El cronograma del MVP comienza al aprobarse estos requisitos; 12 semanas es suficiente para REQ-01…REQ-12 | Retraso de publicación | Recortar a los `Must` mínimos: inicio, 2 proyectos, sobre mí, contacto |
| S-02 | Existen al menos **2 trabajos académicos publicables** con autoría individual | Portafolio sin evidencia | Publicar 1 caso completo + sección honesta "en construcción" (RG-01) |
| S-03 | El autor puede publicar el código de esos trabajos (no hay restricción de la universidad ni de compañeros) | Riesgo legal y ético | Sustituir por proyecto propio o mostrar solo capturas y descripción sin código |
| S-04 | El hosting gratuito elegido soporta una función de backend con base de datos gestionada en capa gratuita | REQ-07 inviable | Migrar a servicio de formularios externo, manteniendo REQ-12 |
| S-05 | El CV en PDF disponible está actualizado y es coherente con el sitio | Incoherencia percibida | Regenerar CV desde la misma fuente de datos del perfil |
| S-06 | La foto profesional está autorizada para uso público y tiene calidad suficiente | Sustitución tardía de activo | Usar retrato neutro o composición sin foto |
| S-07 | El autor dispone de una cuenta de correo estable para notificaciones del formulario | Pérdida de mensajes | Usar un proveedor de correo transaccional con dominio verificado |
| S-08 | No se requieren precios publicados en servicios; "cotización por proyecto" es aceptable | Fricción comercial | Publicar rangos de referencia realistas (P-07) |
| S-09 | El tráfico esperado en el MVP es bajo (decenas de visitas), sin necesidad de escalado | Degradación con picos | Activar caché y límites; revisar plan de hosting |
| S-10 | El sitio no requiere cumplimiento de normativas sectoriales adicionales además de protección de datos | Exposición legal | Revisar con asesoría antes de publicar |

---

## 3. Preguntas abiertas

### Bloqueantes para publicar (no para desarrollar)

| ID | Pregunta | Impacto | Opción recomendada | Responsable |
|---|---|---|---|---|
| P-01 | ¿Cuáles son los datos reales de perfil: nombre completo, ciudad, universidad, programa, semestre, email público y dominio exacto? | Sin ellos, hero, sobre mí, metadatos y datos estructurados quedan en `[PENDIENTE]` | Completar antes de redactar contenido final; centralizar en un único archivo de datos | Autor |
| P-02 | ¿Qué 2–4 proyectos académicos se publican y con qué permisos (autoría, código en equipo, material de la universidad)? | Define el volumen de casos de estudio y el riesgo RG-02 | Elegir trabajos individuales con repo propio; pedir autorización si son en equipo | Autor |
| P-03 | ¿Se publica el código de los proyectos en el sitio (enlace a repo) o solo descripción? | Afecta la credibilidad y el alcance de REQ-04 | Enlazar repositorios públicos reales | Autor |

### Bloqueantes para el formulario (REQ-07)

| ID | Pregunta | Impacto | Opción recomendada | Responsable |
|---|---|---|---|---|
| P-04 | ¿Qué mecanismo antispam se usa: honeypot + límite por IP, o CAPTCHA? | Fricción del usuario vs. volumen de spam | Honeypot + límite por IP + validación estricta; CAPTCHA solo si aparece spam real | `arquitecto` |
| P-05 | ¿Cuánto tiempo se conservan los mensajes y quién los borra? | Obligación legal y diseño de la base de datos | 12 meses desde el último contacto, con borrado documentado; permitir borrado a solicitud | Autor + `producto` |
| P-06 | ¿Qué proveedor concreto de hosting y base de datos se usará dentro del plan gratuito? | Viabilidad de DEP-04 y NFR-08 | Decisión de `arquitecto` + `devops` con capa gratuita estable y respaldo | `arquitecto` |

### No bloqueantes

| ID | Pregunta | Impacto | Opción recomendada | Responsable |
|---|---|---|---|---|
| P-07 | ¿Se publican precios o rangos en servicios, o solo "cotización"? | Conversión y confianza del cliente | "Cotización por proyecto" con plazos y entregables claros; revisar tras 2 clientes | Autor + `producto` |
| P-08 | ¿Se incluye WhatsApp como canal público? Implica exponer un número personal | Privacidad y spam | Usar enlace `wa.me` sin mostrar el número en texto; o retirarlo si genera ruido | Autor |
| P-09 | ¿Se enlaza Instagram? ¿Aporta al objetivo profesional? | Ruido en un perfil profesional | Mantenerlo en el pie, con menor jerarquía que GitHub y LinkedIn | Autor |
| P-10 | ¿Qué servicios exactos entran en el catálogo (landing, sitio estático, revisión de rendimiento, corrección de bugs)? | Alcance de REQ-06 | Máximo 4, con "qué no incluye" explícito | `producto` |
| P-11 | ¿El CV debe ser accesible por URL directa o solo vía enlace? | Indexación de datos personales | Solo vía enlace, sin indexar, con `noindex` si se sirve como página | `frontend` |
| P-12 | ¿Se necesita aviso de cookies si no hay analítica ni terceros? | Cumplimiento y UX | No se requiere banner; documentar en la política que no se usan cookies de seguimiento | `producto` |
| P-13 | ¿Se añade un manifiesto/favicon/iconos de app? | Percepción de acabado | Sí: favicon, iconos y `theme-color` coherentes con la paleta | `diseno` |
| P-14 | ¿Idioma del microcopy: "tú" o "usted"? | Tono del sitio | "Tú", coherente con un perfil joven y cercano | `producto` + `diseno` |

---

## 3 bis. Decisiones de ejecución (H0–H9)

Registradas por el `lead` al resolver preguntas abiertas durante la construcción. No cambian el alcance funcional; fijan la interpretación aplicada.

| ID | Decisión | Motivo | Impacto |
|---|---|---|---|
| D-15 | Retención de mensajes: **12 meses** con purga programada y borrado a solicitud | Cierra P-05; proporcionado y verificable | Modelo de datos, política, cron |
| D-16 | Antispam: **honeypot + tiempo mínimo + rate limit**, sin CAPTCHA | Cierra P-04; sin terceros ni fricción | API, formulario |
| D-17 | Las cuentas de Vercel, Neon, Resend y el DNS quedan **a nombre del autor**; `devops` solo documenta el procedimiento | Evita dependencia de terceros y secretos compartidos | Release |
| D-18 | Plan B **PHP 8 + MySQL en Hostinger** documentado con el mismo contrato, **no implementado** | Contingencia si el serverless falla | ADR-003/004 |
| D-19 | `docs/design/tokens.json` conserva su nombre exacto (sin prefijo numérico) | Requisito literal del encargo | Diseño |
| D-20 | El enlace de privacidad del formulario abre en **pestaña nueva** con aviso accesible | No perder lo escrito en el formulario | Formulario |
| D-21 | No se publica puntuación Lighthouse ni métrica de tráfico hasta medirla | Evitar cifras inventadas | Contenido, H7 |
| D-22 | `noindex` global mientras exista `[PENDIENTE]`; se retira en el release con contenido real | Evita indexar un portafolio vacío | `.htaccess`, release |
| D-23 | CSP estricta: **beasties desactivado** y hashes SHA-256 de los scripts inline del SSG inyectados en postbuild | `script-src 'self'` sin `unsafe-inline`; el SSG emite dos scripts inline | Build, `.htaccess`, verificación |
| D-24 | Fuente **Inter subset latin** autohospedada (48 KB) y precargada; sin subsets cirílico/griego/vietnamita | Presupuesto de peso y LCP | Build, diseño |
| D-25 | El dominio de la CSP se resuelve en **postbuild** desde `SITE_DOMAIN` o `VITE_SITE_URL`; canónico **sin `www`** | Elimina un paso manual y un fallo de release | `.htaccess`, release |
| D-26 | `npm audit` no bloqueante en CI y **bloqueante en la checklist de release** | No detener el desarrollo por CVE sin parche, sin bajar la exigencia de publicación | CI, release |

### Ciclo correctivo 1 (QA + revisor)

| ID | Decisión | Motivo | Impacto |
|---|---|---|---|
| D-27 | Presupuesto de JS inicial: **110 KB gzip por ruta** (medido 105,5 KB: vendor 95,5 + app 10,0) | El suelo de React 19 + router 6 + runtime SSG no baja más sin cambiar de framework; ADR-015 | Arquitectura, CI, release |
| D-28 | Riesgo de `npm audit` aceptado: `react-router` 6 (high) en producción y críticos en tooling de test | Sitio estático con rutas fijas y sin loaders de usuario; los críticos no se ejecutan en runtime; se revisa al migrar a React Router 7 | Release, dependencias |
| D-29 | Deadline total por petición del API: **9 s contacto, 2 s health, 8 s cron** | Evita superar `maxDuration` y devolver un 500 opaco | API, contratos |
| D-30 | `POLICY_VERSION` **opcional**: si existe y no coincide, `422` en `policyVersion` | Permite exigir la versión vigente sin acoplar el API al contenido | API, formulario |
| D-31 | `/api/health` con rate limit de **60/min por IP** y fail-open | Protege el endpoint sin afectar a monitores cada 3–5 min | API, operación |
| D-32 | Catch-all `/api/*` → `404 not_found` del contrato, con CORS y `Vary` | Cierra la divergencia con el contrato | API |
| D-33 | El `noindex` global se mantiene hasta que el contenido real pase `STRICT_CONTENT=1` | No indexar un portafolio con placeholders | `.htaccess`, release |
| D-34 | Tras el rediseño, la línea base de JS inicial se re-mide en **106,92 KB gzip** (vendor 95,53 + app 11,39, zlib nivel 6; nivel 9 = 106,76 KB); umbral blando 107 KB y gate duro 110 KB | +1,34 KB por la ventana de código, iconos SVG inline y píldoras; sin dependencias nuevas | Presupuesto, QA, release |
| D-35 | La línea base de **CSS se re-mide en 7,0 KB gzip** (base `a438be9`: 7,07 KB; refactor: 6,98 KB) | El objetivo de 6,6 KB era anterior al WIP del autor (`item-menu`, navbar, secciones). El refactor **redujo** el CSS; no se sube el presupuesto por comodidad | QA, release, diseño |

### Rediseño visual (Bento Grid técnico + Glassmorphism sutil)

Las decisiones **D-RV-01…D-RV-12** del rediseño están registradas en `06-rediseno-visual.md` §2, porque sustituyen parcialmente reglas del sistema visual vigente (glass prohibido en `docs/design/01-sistema-visual.md` §7 y §14; radios limitados a 8 px; hero 7/5 desde `xl`). **No cambian el alcance funcional**: contenido, rutas, contratos, paleta, SEO, presupuestos y número de tests quedan intactos (`06` §1.2). El `lead` debe consolidarlas aquí como **D-34…D-45** al aprobar el rediseño; hasta entonces, el registro de referencia es `06-rediseno-visual.md`.

---

## 4. Protocolo de cambios

1. Toda nueva petición se contrasta con `02-alcance.md` (MoSCoW) y con las preguntas de control de alcance.
2. Si cambia el alcance, se actualiza primero este documento (decisión) y después `02-alcance.md` y `04-trazabilidad.md`.
3. `producto` no decide stack, diseño visual ni implementación: esas decisiones se registran por `arquitecto` y `diseno` en sus propias carpetas.
4. Los supuestos S-xx se revisan al cierre de la fase 1: los que resulten falsos se convierten en decisiones o en riesgos materializados.
