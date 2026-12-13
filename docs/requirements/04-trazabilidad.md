# 04 · Matriz de trazabilidad

**Versión:** 1.0 · **Fecha:** 2026-12-13 · **Autor:** `producto`
Estado de referencia: planificación cerrada; diseño, arquitectura, implementación y pruebas **aún no existen**.

---

## 1. Leyenda

| Símbolo | Significado |
|---|---|
| ✅ | Existe y está verificado |
| 🟡 | Existe pero requiere revisión |
| ⏳ | Pendiente (no iniciado) |
| ❌ | No cubierto: brecha detectada |

Columnas de destino se completan cuando cada agente entrega: `diseno` → `docs/design/`; `arquitecto` → `docs/architecture/`; implementación → rutas; `qa` → `docs/qa/`.

---

## 2. Objetivos → Requisitos → Historias

| Objetivo | Requisitos que lo sostienen | Historias |
|---|---|---|
| OB-1 Publicar MVP completo | REQ-01…REQ-12 | US-01…US-12 |
| OB-2 Contenido real sin relleno | REQ-01, REQ-03, REQ-04, REQ-05, REQ-06 | US-01, US-03, US-04, US-05, US-06 |
| OB-3 Calidad técnica | NFR-01…NFR-06, REQ-09, REQ-10 | US-09, US-10, US-11 |
| OB-4 Mantenibilidad por el autor | NFR-07, REQ-03, REQ-13 | US-03, US-13 |
| OB-5 Contacto funcional | REQ-07, REQ-08, REQ-12 | US-07, US-08, US-12 |

---

## 3. Matriz principal

| REQ | Prioridad | Historia | Criterios de aceptación | Diseño (`docs/design/`) | Arquitectura (`docs/architecture/`) | Implementación | Prueba (`docs/qa/`) | Estado |
|---|---|---|---|---|---|---|---|---|
| REQ-01 Identidad y hero | Must | US-01 | 4 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-02 Navegación y pie | Must | US-02 | 4 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-03 Listado de proyectos | Must | US-03 | 5 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-04 Caso de estudio | Must | US-04 | 5 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-05 Sobre mí | Must | US-05 | 3 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-06 Servicios freelance | Must | US-06 | 3 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-07 Formulario funcional | Must | US-07 | 8 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-08 CV PDF | Must | US-08 | 3 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-09 Tema claro/oscuro | Must | US-09 | 4 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-10 SEO técnico | Must | US-10 | 6 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-11 404 y estados | Should | US-11 | 3 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-12 Privacidad | Must | US-12 | 4 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | 🟡 especificado |
| REQ-13 Blog | Should (f2) | US-13 | 4 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ fase 2 |
| REQ-14 Analítica | Should (f2) | US-14 | 3 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ fase 2 |
| REQ-15 Testimonios | Could (f2) | US-15 | 2 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ condicionado |
| REQ-16 i18n | Could (f3) | US-16 | 2 escenarios | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ fase 3 |

---

## 4. Requisitos no funcionales → Verificación

| NFR | Verificación prevista | Herramienta / evidencia | Historia asociada | Estado |
|---|---|---|---|---|
| NFR-01 Rendimiento | Medición p75 móvil en las 6 rutas del MVP | Lighthouse CI / PageSpeed sobre URL de producción | US-01…US-10 | ⏳ |
| NFR-02 Accesibilidad | Auditoría automática + revisión manual de teclado y lector de pantalla | axe/Lighthouse + checklist manual | US-01…US-12 | ⏳ |
| NFR-03 SEO | Revisión de metadatos, sitemap, canonical y datos estructurados | Inspección + validador de resultados enriquecidos | US-10 | ⏳ |
| NFR-04 Seguridad | Prueba de validación, límite de peticiones, cabeceras y exposición de secretos | Revisión de `revisor` + pruebas de `qa` | US-07, US-11 | ⏳ |
| NFR-05 Privacidad | Verificación de retención, ausencia de rastreadores y logs sin datos personales | Revisión de `backend` + `revisor` | US-07, US-12 | ⏳ |
| NFR-06 Compatibilidad | Prueba en 320 px, 768 px, 1024 px, 1440 px y 1920 px; navegadores soportados | Matriz manual documentada | US-01…US-11 | ⏳ |
| NFR-07 Mantenibilidad | Prueba de edición de un proyecto completo en < 30 min + CI en verde | Ensayo cronometrado + pipeline | US-03, US-13 | ⏳ |
| NFR-08 Disponibilidad | Medición de TTFB y monitoreo configurado | Informe de `devops` | Todas | ⏳ |
| NFR-09 Localización | Revisión de idioma, fechas y formatos | Inspección | US-01…US-10 | ⏳ |
| NFR-10 Legal | Revisión del texto de privacidad y del flujo de consentimiento | Revisión de `producto` + `revisor` | US-12 | ⏳ |

---

## 5. Dependencias → Requisitos afectados

| Dependencia | Requisitos bloqueados | Dueño | Estado |
|---|---|---|---|
| DEP-01 Stack y modelo de datos | REQ-07, NFR-04, NFR-05 | `arquitecto` | ⏳ |
| DEP-02 Sistema visual | REQ-01…REQ-11 (UI) | `diseno` | ⏳ |
| DEP-03 Dominio y despliegue | Publicación de REQ-01…REQ-12 | `devops` | ⏳ |
| DEP-04 Runtime backend en capa gratuita | REQ-07 | `arquitecto` + `devops` | ⏳ |
| DEP-05 Permisos de proyectos académicos | REQ-03, REQ-04 | Autor | ⏳ |
| DEP-06 Email de notificación | REQ-07 | Autor | ⏳ |
| DEP-07 Política de privacidad | REQ-12 | `producto` + autor | ⏳ |

---

## 6. Brechas conocidas

| ID | Brecha | Impacto | Acción |
|---|---|---|---|
| BR-01 | Sin datos reales de perfil, dominio ni proyectos: los textos del MVP no pueden finalizarse | Bloquea publicación, no desarrollo | Completar P-01 y P-02 antes del contenido final |
| BR-02 | Sin decisión de retención de mensajes ni texto legal | Bloquea REQ-12 | Resolver P-05 y redactar política |
| BR-03 | Servicios freelance sin precios ni plazos confirmados | Afecta US-06 | Definir criterio (cotización) y plazos realistas en P-07 |
| BR-04 | Sin línea base de rendimiento (no hay sitio) | Métricas OB-3 sin comparación histórica | Medir la primera versión y fijar umbral como referencia |
| BR-05 | Sin analítica en el MVP | OB-1…OB-5 verificables; objetivos de tráfico no medibles | Se reabre en fase 2 con US-14 |

---

## 7. Reglas de mantenimiento

1. Cada nueva historia debe registrar su REQ y entrar en esta matriz antes de implementarse.
2. Ninguna historia se marca `Done` sin evidencia de criterios de aceptación y de los NFR aplicables.
3. Si `qa` encuentra un criterio no verificable, se devuelve a `producto`: no se "interpreta" en la prueba.
4. Los cambios de alcance se registran en `05-preguntas.md` (decisiones) y actualizan `02-alcance.md`, no solo esta matriz.
