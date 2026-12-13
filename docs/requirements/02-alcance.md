# 02 · Alcance y priorización

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Base:** decisiones de la entrevista registradas en `05-preguntas.md` (D-01 a D-08).

---

## 1. Principios de alcance

1. **Un sitio pequeño y sólido supera a uno grande y vacío.** Nada entra al MVP sin contenido real disponible o con plan explícito de completarse.
2. **El portafolio es la prueba del oficio.** Rendimiento, accesibilidad y SEO técnico no son "extras": son parte de la propuesta de valor.
3. **Credibilidad antes que volumen.** Sin clientes, testimonios ni métricas inventadas.
4. **Actualizable por el autor.** Si no se puede editar en 30 minutos, el requisito está mal resuelto.

---

## 2. Requisitos y prioridad MoSCoW

| ID | Requisito | MoSCoW | Fase | Historia |
|---|---|---|---|---|
| REQ-01 | Página de inicio con identidad, propuesta de valor y dos llamados a la acción (empleo / proyecto freelance) | Must | 1 | US-01 |
| REQ-02 | Navegación global, encabezado y pie con enlaces profesionales | Must | 1 | US-02 |
| REQ-03 | Listado de proyectos con filtro mínimo por tipo/tecnología | Must | 1 | US-03 |
| REQ-04 | Página de caso de estudio por proyecto (problema, rol, decisiones, stack, resultado, enlaces) | Must | 1 | US-04 |
| REQ-05 | Página "Sobre mí": trayectoria, formación, habilidades y enfoque | Must | 1 | US-05 |
| REQ-06 | Sección de servicios freelance acotada a lo que el autor puede entregar hoy | Must | 1 | US-06 |
| REQ-07 | Formulario de contacto funcional con validación, antispam, persistencia y envío de correo | Must | 1 | US-07 |
| REQ-08 | Descarga de CV en PDF desde hero, header y contacto | Must | 1 | US-08 |
| REQ-09 | Conmutador de tema claro/oscuro con persistencia y respeto a la preferencia del sistema | Must | 1 | US-09 |
| REQ-10 | SEO técnico: metadatos, Open Graph, sitemap, robots, canonical, datos estructurados `Person` | Must | 1 | US-10 |
| REQ-11 | Página 404 y estados de error/éxito del formulario | Should | 1 | US-11 |
| REQ-12 | Política de privacidad y tratamiento de datos del formulario (Ley 1581 de 2012, Colombia) | Must | 1 | US-12 |
| REQ-13 | Blog / notas técnicas en Markdown, con listado, artículo, RSS y SEO por artículo | Should | 2 | US-13 |
| REQ-14 | Analítica respetuosa de la privacidad (sin cookies) con eventos de contacto | Should | 2 | US-14 |
| REQ-15 | Testimonios reales de clientes o docentes, con nombre y contexto verificable | Could | 2 | US-15 |
| REQ-16 | Internacionalización ES/EN | Could | 3 | US-16 |
| REQ-17 | Newsletter, comentarios, chat en vivo | Won't | — | — |
| REQ-18 | Login, área privada, panel de administración o CMS propio | Won't | — | — |
| REQ-19 | Pagos, carrito o reserva de citas | Won't | — | — |

**Regla de oro:** todo requisito `Must` tiene criterios de aceptación ejecutables en `03-historias.md`. Si un `Must` no puede verificarse, se degrada a `Should` o se retira.

---

## 3. Fases

### Fase 0 · Contenido y activos (en paralelo, prerrequisito de publicación)

No produce código, pero es la fase que decide si el MVP es creíble.

| Entregable | Detalle | Estado |
|---|---|---|
| Inventario de proyectos | Seleccionar 2–4 repos académicos con permiso de publicación; verificar autoría individual o coautoría | `[PENDIENTE]` |
| Casos de estudio redactados | Problema, rol, decisiones, stack, resultado, aprendizajes por proyecto | `[PENDIENTE]` |
| Datos de perfil | Nombre completo, ciudad, universidad, semestre, email público, dominio exacto | `[PENDIENTE]` |
| CV en PDF | Versión final publicable, coherente con el sitio | Disponible (verificar versión) |
| Foto profesional | Optimizada para web con texto alternativo | Disponible |
| Textos legales | Política de privacidad y aviso de tratamiento de datos | `[PENDIENTE]` |

**Criterio de salida de fase 0:** existe material suficiente para 2 casos de estudio completos y todos los datos de perfil.

### Fase 1 · MVP (objetivo ≤ 12 semanas)

REQ-01 a REQ-12. Resultado: sitio público en dominio propio, en español, con contacto funcional y calidad técnica verificada.

### Fase 2 · Consolidación (tras validar el MVP)

REQ-13 (blog), REQ-14 (analítica) y REQ-15 (testimonios si existen reales). Habilita medir y publicar con cadencia.

### Fase 3 · Expansión (opcional, sin compromiso)

REQ-16 (bilingüe) y mejoras de contenido. Solo si el MVP demuestra uso real.

---

## 4. Fuera de alcance

- Cualquier contenido ficticio: testimonios, logos de clientes, métricas de impacto o casos de estudio de proyectos que no existen.
- Rediseño de identidad más allá de la paleta definida (`#880000`, claro/oscuro).
- Sistema de diseño para terceros, componentes publicados como librería.
- Backend con roles, permisos o panel. El backend existe **solo** para el formulario de contacto.
- Posicionamiento SEO competitivo por palabras clave de alto volumen, campañas o publicidad.
- Soporte multi-idioma, multi-tema o multi-tenant.

---

## 5. Dependencias

| ID | Dependencia | De quién | Bloquea | Notas |
|---|---|---|---|---|
| DEP-01 | Stack, estructura de rutas y modelo de datos del formulario | `arquitecto` | Implementación | Debe caber en capa gratuita (R-02) |
| DEP-02 | Sistema visual: tokens de color claro/oscuro, tipografía, espaciado, estados de foco | `diseno` | Implementación de UI | Partir de los tokens del `README.md` |
| DEP-03 | Dominio, DNS, HTTPS y entorno de despliegue | `devops` | Publicación (no desarrollo) | Dominio ya definido por el autor, valor `[PENDIENTE]` |
| DEP-04 | Runtime del backend y base de datos en plan gratuito | `arquitecto` + `devops` | REQ-07 | Riesgo de límites de capa gratuita |
| DEP-05 | Permiso de publicación de trabajos académicos (individuales o en equipo) | Autor | Fase 0 / REQ-03, REQ-04 | Sin permiso no se publica el proyecto |
| DEP-06 | Email de notificación del formulario | Autor | REQ-07 | Debe ser una cuenta real y verificada |
| DEP-07 | Redacción de política de privacidad | `producto` + autor | REQ-12 | Marco: Ley 1581 de 2012 |

---

## 6. Riesgos

| ID | Riesgo | Prob. | Impacto | Mitigación | Responsable |
|---|---|---|---|---|---|
| RG-01 | **Contenido insuficiente:** no hay 2 proyectos publicables y el sitio queda vacío | Alta | Alto | Fase 0 como gate; si no hay 2 casos, se publica con 1 caso completo + sección "en construcción" honesta | Autor + `producto` |
| RG-02 | **Permisos de trabajos académicos:** código en equipo o de la universidad no publicable | Media | Alto | Verificar autoría antes de redactar; elegir trabajos individuales o pedir autorización | Autor |
| RG-03 | **Formulario en capa gratuita:** límites de ejecución, cuota de base de datos o suspensión por inactividad | Media | Medio | Elegir proveedor con capa gratuita estable; monitoreo básico; plan B: servicio de formularios | `arquitecto` + `devops` |
| RG-04 | **Spam en el formulario:** correo basura y consumo de cuota | Alta | Medio | Antispam sin fricción (honeypot + límite por IP) y validación estricta | `backend` |
| RG-05 | **Tiempo del autor:** estudios y trabajo limitan la entrega | Alta | Medio | Fases cortas, `Must` mínimo viable, blog fuera del MVP | `lead` |
| RG-06 | **Desactualización:** el sitio se publica y no se actualiza | Alta | Alto | OB-04 (edición < 30 min) y contenido en archivos de datos, no embebido en componentes | `arquitecto` + `frontend` |
| RG-07 | **Servicios sobredimensionados:** ofrecer freelance que no se puede sostener | Media | Medio | Catálogo acotado a landing, sitio estático y mejoras puntuales | `producto` |
| RG-08 | **Incoherencia CV/sitio:** versiones distintas del perfil | Media | Bajo | Fuente única de datos de perfil en el repositorio | Autor + `frontend` |
| RG-09 | **Privacidad del formulario:** datos personales sin base legal ni retención definida | Media | Alto | REQ-12 con consentimiento, finalidad, retención y derecho de supresión | `producto` + `backend` |
| RG-10 | **Alcance elástico:** añadir blog, i18n o testimonios durante el MVP | Media | Medio | MoSCoW congelado; cambios pasan por `producto` y `lead` | `producto` |

---

## 7. Control de alcance

Antes de aceptar cualquier requisito nuevo se responden tres preguntas:

1. **¿Qué pasa si no lo construimos?** Si la respuesta es "nada relevante para el objetivo principal", no entra.
2. **¿Es MVP?** Si no sostiene el objetivo de conseguir empleo o un cliente, va a fase 2.
3. **¿Existe el contenido?** Si no existe y no hay plan concreto para producirlo, no se convierte en requisito: se registra como `[PENDIENTE]`.

Casos ya descartados con este criterio: newsletter, comentarios, chat en vivo, CMS propio, pagos, reserva de citas, múltiples idiomas en el MVP.

---

## 8. Presupuesto de contenido del MVP

| Elemento | Cantidad | Estado |
|---|---|---|
| Textos de inicio (título, propuesta de valor, CTA) | 1 set | `[PENDIENTE]` |
| Casos de estudio | 2 mínimos, hasta 4 | `[PENDIENTE]` |
| Bio y trayectoria | 1 | `[PENDIENTE]` |
| Oferta de servicios | 3–4 servicios con alcance y proceso | `[PENDIENTE]` |
| Microcopy de formulario y validaciones | 1 set | Derivado de REQ-07 |
| Política de privacidad | 1 | `[PENDIENTE]` |
| Metadatos SEO por página | 7 páginas | Derivado de REQ-10 |
| CV PDF | 1 | Disponible |
| Foto profesional | 1 | Disponible |
