# 01 · Visión del producto

**Producto:** Portafolio web profesional de Sebastián Quintero (desarrollador web).
**Versión:** 1.0 · **Fecha:** 2026-12-13 · **Autor:** `producto` · **Estado:** aprobado para planificación técnica.

---

## 1. Resumen

Sitio web personal en español, de una sola marca y dominio propio, que presenta a su autor como **estudiante de ingeniería/tecnología orientado al desarrollo web**, con proyectos reales documentados como casos de estudio, información profesional verificable, oferta acotada de servicios freelance y un canal de contacto funcional.

El sitio es público, sin autenticación, y debe poder ser actualizado por el propio autor sin ayuda externa.

---

## 2. Problema

Hoy el autor **no tiene presencia web propia**. Su evidencia profesional vive dispersa en GitHub, LinkedIn, un CV en PDF y repositorios académicos sin contexto. Consecuencias concretas:

| Afectado | Situación actual | Coste |
|---|---|---|
| Reclutador / líder técnico | Solo ve un perfil de LinkedIn y repos sin explicación del rol, las decisiones ni el resultado | No puede evaluar criterio técnico ni comunicación; descarta al candidato |
| Cliente freelance potencial | No encuentra oferta, proceso ni forma de contacto profesional | No hay posibilidad de conversión |
| El propio autor | No controla cómo se presenta su trabajo ni su relato | Depende de plataformas de terceros y de un PDF estático |

El problema no es "faltar en internet": es **la falta de evidencia estructurada y verificable de criterio profesional** en un momento en que la experiencia formal todavía es escasa.

---

## 3. Usuarios y audiencias

| Audiencia | Necesidad principal | Qué evalúa | Punto de entrada |
|---|---|---|---|
| **Reclutador técnico** | Verificar stack, profundidad y calidad de ejecución | Casos de estudio, repos, demo en vivo, CV | Listado de proyectos → caso de estudio |
| **Reclutador no técnico / RRHH** | Entender perfil, disponibilidad y contacto | Resumen claro, CV descargable, LinkedIn, email | Hero → sobre mí → CV |
| **Cliente freelance (pyme, emprendedor)** | Saber si el autor puede resolver su necesidad y a qué coste | Servicios, ejemplos aplicables, proceso, contacto | Servicios → proyectos → contacto |
| **Comunidad dev / pares** | Ver código y criterio técnico | GitHub, notas técnicas (fase 2) | Footer, proyectos |
| **El autor (operador)** | Publicar y actualizar su propio contenido sin fricción | Facilidad de edición, despliegue | Repositorio |

**Audiencia primaria:** reclutadores técnicos. **Secundaria:** clientes freelance de proyectos pequeños. El sitio debe permitir ambas rutas sin diluir el mensaje (dos llamados a la acción diferenciados, no dos sitios).

---

## 4. Propuesta de valor

> **"Un estudiante que demuestra cómo piensa, no solo qué sabe."**

El portafolio se diferencia por **casos de estudio honestos** —problema, rol, decisiones, resultado y aprendizajes— en lugar de una galería de capturas. La credibilidad se sostiene en tres pilares:

1. **Evidencia verificable:** cada proyecto enlaza repositorio y, cuando exista, demo funcional.
2. **Transparencia de etapa:** se comunica que es estudiante, sin inflar experiencia ni inventar clientes, testimonios o métricas.
3. **Calidad de ejecución medible:** el propio sitio es la primera prueba del oficio (rendimiento, accesibilidad, SEO técnico, código mantenible).

---

## 5. Objetivos y métricas de éxito

Sin analítica en el MVP (decisión D-04), las métricas se verifican por inspección y checklist, no por tráfico.

| ID | Objetivo | Métrica (SMART) | Línea base | Método de medición | Horizonte |
|---|---|---|---|---|---|
| OB-1 | Publicar el MVP con dominio propio | Sitio accesible por HTTPS en el dominio propio, con las 6 secciones del MVP operativas | 0 páginas publicadas | Verificación manual de URL + checklist de secciones | ≤ 12 semanas desde el arranque (supuesto S-01) |
| OB-2 | Eliminar el contenido de relleno | 100 % de textos y datos reales o explícitamente marcados `[PENDIENTE]`; 0 lorem ipsum, 0 testimonios o clientes ficticios | n/a | Revisión de `producto` + `revisor` sobre el contenido publicado | Antes de la publicación |
| OB-3 | Demostrar calidad técnica | Core Web Vitals en verde (LCP < 2,5 s, INP < 200 ms, CLS < 0,1) en móvil y 0 errores críticos de accesibilidad WCAG 2.2 AA | Sin sitio | Lighthouse/PageSpeed + auditoría automatizada y manual de `qa` | Antes de la publicación |
| OB-4 | Garantizar que el sitio se mantiene vivo | Añadir o editar un proyecto completo en < 30 min sin tocar lógica de componentes | n/a | Prueba de actualización documentada por el autor | Al cierre del MVP |
| OB-5 | Cerrar el circuito de contacto | Formulario que entrega el mensaje y lo persiste, con confirmación visible al usuario | 0 mensajes | Prueba end-to-end de `qa` en producción | Al cierre del MVP |

**No se fijan objetivos de tráfico, leads ni entrevistas** en esta versión: sin analítica ni estrategia de difusión, cualquier cifra sería inventada. Se revisará en fase 2 (ver `02-alcance.md`).

---

## 6. No objetivos (explícito)

- No es un blog (fase 2, no MVP).
- No es una tienda ni un portal de pagos.
- No incluye autenticación, área privada, panel de administración ni CMS propio.
- No es bilingüe en el MVP (solo español; arquitectura preparada es opcional, no requisito).
- No incluye testimonios, logos de clientes ni cifras de impacto que no existan.
- No busca posicionamiento SEO competitivo agresivo: solo SEO técnico correcto.
- No incluye chat en vivo, reserva de citas ni newsletter.

---

## 7. Restricciones

| ID | Restricción | Origen | Implicación |
|---|---|---|---|
| R-01 | Autor único, estudiante, con disponibilidad parcial | Entrevista | Fases cortas, alcance recortable, contenido como cuello de botella |
| R-02 | Presupuesto recurrente ≈ 0: dominio propio + hosting gratuito | Entrevista | Backend del formulario debe caber en capa gratuita; sin servicios pagos |
| R-03 | Español como único idioma del contenido | Entrevista | SEO y metadatos en `es`; sin selector de idioma |
| R-04 | Identidad visual ya esbozada: acento `#880000`, tema claro y oscuro (`[data-theme="dark"]`) | `README.md` del repo | El conmutador de tema es requisito, no extra |
| R-05 | El autor debe poder mantener el sitio (React/Next.js con soltura) | Entrevista | Sin CMS ni stack exótico no mantenible |
| R-06 | Contenido profesional mayoritariamente académico | Entrevista | Casos de estudio basados en trabajos de clase; riesgo de permisos |
| R-07 | Datos personales y de contacto aún sin definir | Entrevista | Marcados `[PENDIENTE]`; bloquean publicación, no desarrollo |
| R-08 | Accesibilidad WCAG 2.2 AA, Core Web Vitals y OWASP Top 10 son obligatorios | `AGENTS.md` | Requisitos no funcionales vinculantes para diseño e implementación |

---

## 8. Stakeholders

| Rol | Persona | Responsabilidad |
|---|---|---|
| Dueño del producto y contenido | Sebastián Quintero | Aporta contenido real, aprueba alcance y publica |
| `producto` | Agente | Este documento, alcance, historias y trazabilidad |
| `arquitecto` | Agente | Stack, modelo de datos del formulario, contratos |
| `diseno` | Agente | Sistema visual, UX, accesibilidad |
| `frontend` / `backend` | Agentes | Implementación |
| `devops` | Agente | Despliegue, dominio, CI/CD, monitoreo |
| `qa` / `revisor` | Agentes | Verificación independiente |
| `lead` | Agente | Priorización, integración, historial Git |

---

## 9. Convenciones de contenido

- `[PENDIENTE]` = dato real requerido, aún no disponible. **Nunca** se sustituye por texto inventado.
- Los enlaces externos (repos, demos, redes) deben ser reales y públicos antes de publicar.
- Toda afirmación de resultado debe ser verificable por el autor.

## 10. Documentos relacionados

- `02-alcance.md` — MVP, fases, MoSCoW, riesgos.
- `03-historias.md` — historias, criterios de aceptación, requisitos no funcionales.
- `04-trazabilidad.md` — matriz de cobertura.
- `05-preguntas.md` — decisiones, supuestos y preguntas abiertas.
