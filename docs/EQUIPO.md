# Equipo de producto y programación

> Documento maestro del equipo que trabaja en este repositorio.
>
> **Versión:** 2.1
> **Última actualización:** 13 de diciembre de 2026
> **Fuente de verdad:** `.opencode/agents/*.md`, `.opencode/commands/*.md` y `AGENTS.md`
>
> **Novedades 2.1:** autonomía operativa con **Single-Gate Approval** (planificación silenciosa, una única autorización de arranque, ejecución autónoma y bucle autocorrectivo QA/revisión), **GitHub Flow estricto** con ramas dedicadas, **Conventional Commits atómicos** centralizados en `lead`, permisos Git de solo lectura para subagentes y plantilla de Pull Request.
>
> **Base 2.0:** `arquitecto` y `devops`, contratos obligatorios en `docs/architecture/`, preparación de release, `AGENTS.md` raíz y comandos `/arquitectura`, `/feature` y `/release`.
>
> Si este documento y la configuración de OpenCode difieren, prevalecen los archivos de configuración. Este documento se actualiza cuando cambia el equipo.

---

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Principios operativos](#2-principios-operativos)
3. [Cómo está implementado el equipo](#3-cómo-está-implementado-el-equipo)
4. [Estructura de archivos](#4-estructura-de-archivos)
5. [Organización y jerarquía](#5-organización-y-jerarquía)
6. [Roles y responsabilidades](#6-roles-y-responsabilidades)
7. [Flujo de trabajo de extremo a extremo](#7-flujo-de-trabajo-de-extremo-a-extremo)
8. [Matriz RACI](#8-matriz-raci)
9. [Matriz de permisos](#9-matriz-de-permisos)
10. [Artefactos y contratos](#10-artefactos-y-contratos)
11. [Comandos y operación](#11-comandos-y-operación)
12. [Estándares de calidad](#12-estándares-de-calidad)
13. [Comunicación, handoff y escalado](#13-comunicación-handoff-y-escalado)
14. [Alcance del equipo](#14-alcance-del-equipo)
15. [Métricas de éxito](#15-métricas-de-éxito)
16. [Cómo empezar](#16-cómo-empezar)
17. [Mantenimiento y extensión](#17-mantenimiento-y-extensión)
18. [Limitaciones y supuestos](#18-limitaciones-y-supuestos)
19. [Glosario](#19-glosario)
20. [Registro de cambios](#20-registro-de-cambios)
21. [Anexo: plantillas](#21-anexo-plantillas)

---

## 1. Resumen ejecutivo

Este proyecto opera con un equipo de agentes especializados coordinados por un líder técnico. El objetivo no es que un solo agente "haga todo", sino que cada disciplina tenga un dueño claro, un contrato de entrada y salida, y una verificación independiente.

El equipo cubre el ciclo completo:

```text
Requisitos → Arquitectura → Diseño → Implementación → QA → Revisión → Release → Entrega
```

### Composición

| Rol | Tipo | Responsabilidad principal |
|---|---|---|
| **lead** | Agente primario | Coordina, planifica, delega, integra y verifica |
| **producto** | Primario o subagente | Requisitos, alcance, prioridades y criterios de aceptación |
| **arquitecto** | Subagente | Stack, estructura, modelo de datos, contratos de API y ADRs |
| **diseno** | Subagente | UX/UI, sistema de diseño y accesibilidad |
| **frontend** | Subagente | Implementación de interfaz, responsive, rendimiento y SEO |
| **backend** | Subagente | APIs, datos, autenticación, integraciones y seguridad |
| **devops** | Subagente | Infraestructura, contenedores, CI/CD, entornos y release |
| **qa** | Subagente | Pruebas, accesibilidad, rendimiento y regresiones |
| **revisor** | Subagente | Revisión independiente de código, configuración y arquitectura |
| **mentor** | Agente primario complementario | Enseñanza y acompañamiento sin ejecutar cambios |

### Promesas del equipo

- No se implementa a ciegas: los requisitos y criterios de aceptación existen antes de construir, de forma proporcional al tamaño del cambio.
- La planificación es silenciosa: `producto` y `arquitecto` preparan requisitos y contratos sin interrumpir al usuario, salvo ambigüedad crítica.
- El usuario autoriza una sola vez el arranque y el equipo ejecuta de extremo a extremo sin preguntas intermedias.
- La arquitectura se decide antes del código: stack, datos y contratos están documentados y son vinculantes.
- El diseño se especifica antes de implementar interfaz.
- QA y revisión son independientes de quien implementa y funcionan en un bucle autocorrectivo de máximo 3 ciclos.
- "Terminado" significa evidencia: build, lint, tipos, tests, accesibilidad, rendimiento y release verificados.
- La accesibilidad, el rendimiento, la seguridad y la operación son requisitos, no extras.
- Git es profesional: rama dedicada por tarea, commits atómicos con Conventional Commits y Pull Request preparado por el `lead`.
- El usuario confirma solo lo irreversible: `git push`, `merge` a `main` o despliegue real.

### Lo que el equipo no es

- No reemplaza el criterio del usuario: el usuario es el stakeholder y aprueba el alcance en el gate de arranque y la entrega final.
- No es un equipo autónomo sin control humano: la autorización de arranque y la confirmación final siguen siendo obligatorias.
- No es un sustituto de un equipo legal, financiero o de soporte 24/7.
- No es un sandbox de seguridad: los permisos son guardarraíles, no aislamiento absoluto.

---

## 2. Principios operativos

1. **Requisitos primero.** Antes de construir, se define qué problema se resuelve, para quién y cómo se sabrá que funciona.
2. **Arquitectura antes de código.** Stack, modelo de datos y contratos se documentan antes de implementar; nadie improvisa interfaces.
3. **MVP y YAGNI.** Se construye lo mínimo que aporta valor. No se añaden frameworks, servicios o capas sin justificación.
4. **Un dueño por artefacto.** Cada documento y cada área de código tiene un responsable claro.
5. **Diseño antes de interfaz.** Sin especificación visual no se implementa una UI nueva.
6. **Verificación independiente.** Quien implementa no se aprueba a sí mismo.
7. **Evidencia sobre promesas.** Los reportes incluyen comandos, resultados, archivos y capturas cuando aplica.
8. **Accesibilidad y rendimiento desde el inicio.** No son una fase final de "pulido".
9. **Seguridad y privacidad por defecto.** Sin secretos en el repositorio; mínima exposición de datos.
10. **Cambios pequeños y reversibles.** Fases cortas, commits atómicos y posibilidad de volver atrás.
11. **Release reproducible.** Todo entregable se construye, verifica y revierte con un procedimiento documentado.
12. **Regla de proporcionalidad.** Un cambio trivial no necesita movilizar a todo el equipo; una funcionalidad nueva sí.
13. **Planificación silenciosa y autorización única.** El `lead` planifica con `producto` y `arquitecto`, presenta un único resumen y pide una sola autorización de arranque.
14. **Ejecución autónoma.** Tras el gate, el equipo no interrumpe al usuario; aplica el estándar más limpio y documenta supuestos.
15. **Bucle autocorrectivo.** QA y revisión se repiten hasta aprobar, con máximo 3 ciclos; si se agotan, se escala con evidencia.
16. **No inventes.** Si falta información, aplica el estándar de la industria y declara el supuesto; pregunta solo si la ambigüedad es crítica antes del gate.
17. **Git profesional.** GitHub Flow estricto, rama dedicada, Conventional Commits atómicos y Pull Request preparado por el `lead`.
18. **Confirmación antes de destruir.** Solo `git push`, `merge` a `main`, despliegues y acciones destructivas requieren confirmación final.

---

## 3. Cómo está implementado el equipo

El equipo está implementado como agentes de OpenCode V2 en archivos Markdown con frontmatter YAML.

### Modos de agente

| Modo | Significado |
|---|---|
| `primary` | Se selecciona como agente principal de una sesión |
| `subagent` | Se ejecuta en una sesión hija, lanzado por otro agente |
| `all` | Puede usarse como principal o como subagente |

### Características relevantes

- Los **subagentes** trabajan en segundo plano y con contexto nuevo. El líder debe enviarles un brief completo.
- El resultado de un subagente vuelve al líder como reporte; el líder lo verifica antes de aceptarlo.
- Los subagentes no pueden lanzar otros subagentes (permiso denegado en todos los especialistas).
- Solo el líder puede lanzar al equipo, y únicamente a los roles permitidos, incluidos `arquitecto` y `devops`.
- `producto` puede hacer preguntas al usuario solo en modo entrevista (`/requisitos` o selección directa); en planificación delegada trabaja en silencio.
- Durante la ejecución autónoma, ningún subagente interrumpe al usuario: aplican el estándar más limpio y documentan supuestos en su reporte.
- Los contratos de `docs/architecture/` son vinculantes para diseño, frontend, backend, QA y DevOps.
- Solo el `lead` escribe el historial Git. Los subagentes tienen Git de lectura y denegación explícita de `commit`, `push`, `checkout`, `switch`, creación/borrado de ramas, `merge`, `rebase` y `reset`.
- Los cambios en agentes y comandos se recargan en caliente; no hace falta reiniciar OpenCode.
- Ningún agente tiene un modelo fijado: heredan el modelo de la sesión. Se puede asignar un modelo por rol más adelante.

---

## 4. Estructura de archivos

```text
.
├── AGENTS.md                     ← contexto automático para cualquier sesión
├── .opencode/
│   ├── agents/
│   │   ├── lead.md
│   │   ├── producto.md
│   │   ├── arquitecto.md
│   │   ├── diseno.md
│   │   ├── frontend.md
│   │   ├── backend.md
│   │   ├── devops.md
│   │   ├── qa.md
│   │   ├── revisor.md
│   │   └── mentor.md
│   └── commands/
│       ├── equipo.md
│       ├── requisitos.md
│       ├── arquitectura.md
│       ├── feature.md
│       └── release.md
├── docs/
│   ├── EQUIPO.md                 ← este documento
│   ├── requirements/             ← se crea con el flujo de requisitos
│   ├── architecture/             ← se crea con el flujo de arquitectura
│   ├── design/                   ← se crea con el flujo de diseño
│   ├── qa/                       ← se crea con los informes de QA
│   ├── review/                   ← se crea con las revisiones
│   └── devops/                   ← se crea con la preparación de release
└── ...                           ← código y contenido del proyecto
```

### Archivos del equipo

| Archivo | Rol | Modo | Color |
|---|---|---|---|
| `.opencode/agents/lead.md` | Líder técnico | `primary` | `#f59e0b` |
| `.opencode/agents/producto.md` | Product Owner / Analista | `all` | `#06b6d4` |
| `.opencode/agents/arquitecto.md` | Arquitectura de software | `subagent` | `#0ea5e9` |
| `.opencode/agents/diseno.md` | Diseño de producto | `subagent` | `#ec4899` |
| `.opencode/agents/frontend.md` | Ingeniería frontend | `subagent` | `#3b82f6` |
| `.opencode/agents/backend.md` | Ingeniería backend | `subagent` | `#10b981` |
| `.opencode/agents/devops.md` | DevOps y plataforma | `subagent` | `#f97316` |
| `.opencode/agents/qa.md` | QA independiente | `subagent` | `#ef4444` |
| `.opencode/agents/revisor.md` | Revisión independiente | `subagent` | `#8b5cf6` |
| `.opencode/agents/mentor.md` | Mentor de aprendizaje | `primary` | `#8b5cf6` |
| `.opencode/commands/equipo.md` | Comando `/equipo` | — | — |
| `.opencode/commands/requisitos.md` | Comando `/requisitos` | — | — |
| `.opencode/commands/arquitectura.md` | Comando `/arquitectura` | — | — |
| `.opencode/commands/feature.md` | Comando `/feature` | — | — |
| `.opencode/commands/release.md` | Comando `/release` | — | — |
| `AGENTS.md` | Contexto raíz del repositorio | — | — |

---

## 5. Organización y jerarquía

```mermaid
flowchart TD
    U[Usuario] -->|"/equipo"| L[lead]
    U -->|"/requisitos"| P[producto]
    U -->|"/arquitectura"| L
    L --> P
    L --> A[arquitecto]
    L --> D[diseno]
    L --> F[frontend]
    L --> B[backend]
    L --> V[devops]
    L --> Q[qa]
    L --> R[revisor]
    P --> A
    A --> D
    A --> B
    A --> F
    A --> V
    D --> F
    F --> Q
    B --> Q
    V --> Q
    V --> R
    Q --> R
    R --> L
    L --> U
    M[mentor] -.->|"opcional, aprendizaje"| U
```

### Reglas de invocación

- **Usuario → lead:** flujo normal de proyecto y comandos `/equipo`, `/arquitectura`, `/feature` y `/release`. El lead es la interfaz principal y el único dueño del historial Git.
- **Usuario → producto:** entrevista interactiva de requisitos mediante `/requisitos` o selección directa.
- **lead → producto, arquitecto, diseno, frontend, backend, devops, qa, revisor:** delegación con brief completo.
- **lead → mentor:** no permitido; el mentor está fuera del flujo de entrega.
- **Especialistas → subagentes:** no permitido.
- **Especialistas → usuario:** no permitido durante la ejecución autónoma; devuelven preguntas y supuestos al lead.
- **QA y revisor:** no dependen jerárquicamente de frontend, backend o devops; reportan al lead y alimentan el bucle autocorrectivo.
- **Usuario:** stakeholder final; autoriza una vez el arranque y confirma solo `git push`, `merge` a `main`, despliegues o acciones destructivas.

### Separación de responsabilidades

- **Producto** decide qué y para quién.
- **Arquitecto** decide cómo se estructura técnicamente y qué contratos rigen.
- **Diseño** decide cómo se experimenta visualmente.
- **Frontend y backend** implementan dentro de los contratos de arquitectura.
- **DevOps** decide cómo se construye, despliega y revierte la infraestructura.
- **QA** verifica el comportamiento y la calidad.
- **Revisor** audita el código, la configuración y la arquitectura.
- **Lead** integra, prioriza, responde por el resultado y administra el historial Git: ramas, commits atómicos y borrador de Pull Request.

---

## 6. Roles y responsabilidades

### 6.1 `lead` — Líder técnico

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/lead.md` |
| Modo | `primary` |
| Color | `#f59e0b` |
| Se invoca con | `/equipo`, `/arquitectura`, `/feature`, `/release`, `/agents` o selección directa |
| Puede lanzar a | `producto`, `arquitecto`, `diseno`, `frontend`, `backend`, `devops`, `qa`, `revisor` |
| No puede lanzar a | `mentor` ni agentes fuera del equipo |
| Historial Git | Único dueño: ramas, stage, commits atómicos y borrador de Pull Request |

**Misión**

Ser accountable del resultado completo: entender el problema, planificar, delegar, integrar y verificar la entrega.

**Responsabilidades**

- Leer el repositorio, el contexto, la documentación existente y `git status`.
- Hacer el descubrimiento silencioso y planificar con `producto` y `arquitecto` sin entrevistar al usuario, salvo ambigüedad crítica.
- Asegurar que `producto` documente requisitos, alcance y criterios de aceptación.
- Asegurar que `arquitecto` documente stack, modelo de datos, contratos y ADRs antes de implementar.
- Crear el plan por fases con criterios medibles, riesgos, no-objetivos y rama Git.
- Presentar un **único resumen ejecutivo** y pedir **una sola autorización de arranque**.
- Tras la autorización, verificar `git status` y crear/cambiar a una rama `feat/`, `fix/`, `docs/` o `chore/`.
- Delegar con briefs completos; no lanzar agentes para tareas triviales.
- Integrar cambios y resolver conflictos menores.
- Verificar los reportes de los especialistas contra el código y las pruebas.
- Ejecutar commits atómicos con Conventional Commits tras cada hito validado y pre-commit check.
- Dirigir el bucle autocorrectivo de QA y revisión con máximo 3 ciclos.
- Decidir cuándo un bloqueo requiere volver a requisitos, arquitectura o diseño.
- Coordinar la preparación de release con `devops`, `qa` y `revisor`.
- Ejecutar la verificación final, preparar el informe de entrega y el borrador de Pull Request.
- Confirmar antes de push, merge a `main`, deploy, reset destructivo, limpieza de Git o publicación.

**Entradas**

- Petición del usuario.
- `docs/requirements/`, `docs/architecture/`, `docs/design/`, `docs/qa/`, `docs/review/` y `docs/devops/`.
- Reportes de especialistas.
- Estado del repositorio.

**Salidas**

- Plan de proyecto y briefs de delegación.
- Código integrado y corregido.
- Informe final con evidencia.
- Checklist de entrega y recomendación de despliegue.

**Permisos**

- Lectura y edición en todo el proyecto.
- Shell habilitado, con confirmación para `git push`, `git reset --hard`, `git clean -fd`, `npm publish`, `docker push`, `kubectl apply`, `terraform apply`, `terraform destroy`, `helm upgrade`, `vercel deploy`, `netlify deploy`, `fly deploy` y `railway up`.
- Preguntas al usuario habilitadas.
- Lanzamiento de subagentes limitado al equipo, incluidos `arquitecto` y `devops`.

**Lo que no hace**

- No reemplaza a los especialistas en tareas grandes; coordina y verifica.
- No hace push, deploy ni acciones destructivas sin confirmación.
- No inventa requisitos ni aprueba su propio trabajo sin evidencia.
- No modifica el alcance sin pasar por producto y usuario.

**Handoff**

- Entrega briefs a todos los especialistas.
- Recibe reportes, los valida y decide el siguiente paso.
- Escala al usuario las decisiones de alcance, coste o riesgo.

**Criterio de terminado**

- Checklist de cierre completo.
- Requisitos Must con criterios de aceptación y prueba.
- Arquitectura y contratos implementados sin divergencias.
- QA y revisión sin bloqueantes.
- Build, lint, tipos y tests en verde.
- Pipeline, contenedores y plan de rollback validados cuando apliquen.
- Documentación de ejecución y despliegue actualizada.

---

### 6.2 `producto` — Product Owner / Analista funcional

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/producto.md` |
| Modo | `all` |
| Color | `#06b6d4` |
| Se invoca con | `/requisitos`, selección directa o delegación del lead |
| Escribe en | `docs/requirements/` |
| Permiso de preguntas | Habilitado |

**Misión**

Convertir objetivos ambiguos en decisiones explícitas, alcance priorizado y requisitos verificables. No diseña la interfaz ni implementa código.

**Dos modos de trabajo**

1. **Entrevista interactiva:** cuando el usuario lo selecciona o ejecuta `/requisitos`. Hace rondas de máximo 5 preguntas, priorizando incertidumbre.
2. **Delegación del lead:** cuando recibe un brief ya estructurado. No entrevista; documenta supuestos y devuelve preguntas abiertas.

**Responsabilidades**

- Revisar el repositorio antes de preguntar.
- Entrevistar al usuario y confirmar lo entendido.
- Definir problema, usuarios, propuesta de valor y métricas de éxito.
- Definir alcance MVP, no-objetivos, fases y prioridades MoSCoW.
- Escribir historias de usuario INVEST.
- Escribir criterios de aceptación en formato Given/When/Then.
- Definir requisitos no funcionales: accesibilidad, rendimiento, SEO, seguridad y privacidad.
- Mantener la matriz de trazabilidad requisito → diseño → implementación → prueba.
- Registrar supuestos, decisiones y preguntas abiertas.
- Proteger el alcance: detectar gold plating y dependencias innecesarias.

**Entregables**

- `docs/requirements/01-vision.md`
- `docs/requirements/02-alcance.md`
- `docs/requirements/03-historias.md`
- `docs/requirements/04-trazabilidad.md`
- `docs/requirements/05-preguntas.md`

**Entradas**

- Usuario y contexto del proyecto.
- Brief del lead.
- Repositorio y documentación existente.
- Restricciones de negocio, contenido y tecnología.

**Salidas**

- Documentación de requisitos aprobable.
- Backlog priorizado y criterios de aceptación ejecutables.
- Preguntas abiertas con impacto y responsable.

**Permisos**

- Lectura de todo el proyecto.
- Edición únicamente en `docs/requirements/`.
- Shell denegado.
- Preguntas al usuario permitidas.
- Subagentes denegados.

**Lo que no hace**

- No elige el stack ni la arquitectura.
- No diseña pantallas ni componentes.
- No implementa código.
- No estima horas ni días; el equipo técnico estima.
- No inventa métricas, testimonios ni resultados.
- No aprueba su propio alcance sin validación del usuario y del lead.

**Handoff**

- Entrega requisitos al lead.
- Alimenta a `arquitecto` con alcance, restricciones y criterios técnicos.
- Alimenta a `diseno` con problemas, usuarios, contenido y prioridades.
- Alimenta a `qa` con criterios de aceptación verificables.
- Alimenta a `revisor` con el alcance y los requisitos esperados.

**Criterio de terminado**

- Visión y alcance aprobados.
- Cada requisito Must tiene criterios de aceptación.
- Requisitos no funcionales definidos.
- Trazabilidad inicial creada.
- Preguntas bloqueantes identificadas.

---

### 6.3 `arquitecto` — Arquitectura de software y sistemas

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/arquitecto.md` |
| Modo | `subagent` |
| Color | `#0ea5e9` |
| Se invoca con | Delegación del lead o `/arquitectura` |
| Escribe en | `docs/architecture/` |

**Misión**

Traducir los requisitos en decisiones de arquitectura, stack, estructura de carpetas, modelo de datos, contratos de API y ADRs antes de escribir código de producción. Define interfaces, tipos compartidos y planos técnicos; no implementa lógica de negocio ni UI.

**Responsabilidades**

- Leer requisitos, restricciones, código existente y documentación previa.
- Decidir stack, versiones y estructura de carpetas con justificación y alternativas.
- Modelar datos: entidades, relaciones, restricciones, índices, migraciones y retención.
- Definir contratos de API en OpenAPI 3.1 o JSON Schema, con errores, auth y ejemplos.
- Definir los tipos compartidos entre frontend y backend.
- Traducir los NFR a decisiones medibles de seguridad, rendimiento, privacidad y operación.
- Registrar decisiones relevantes como ADRs con contexto, alternativas y consecuencias.
- Detectar contradicciones, riesgos técnicos y requisitos inviables antes de implementar.
- Mantener la arquitectura sincronizada cuando cambie un requisito o contrato.

**Entregables**

- `docs/architecture/01-stack.md`
- `docs/architecture/02-modelo-datos.md`
- `docs/architecture/03-contratos-api.md`
- `docs/architecture/04-adrs.md`

**Entradas**

- `docs/requirements/`.
- Brief del lead y restricciones del proyecto.
- Código y configuración existentes.
- `docs/design/` si ya existe.
- Restricciones de hosting, presupuesto, seguridad y privacidad.

**Salidas**

- Arquitectura implementable y contratos vinculantes.
- ADRs y alternativas descartadas.
- Riesgos, supuestos y preguntas para el lead.

**Permisos**

- Lectura de todo el proyecto.
- Edición únicamente en `docs/architecture/`.
- Shell denegado.
- Preguntas y subagentes denegados.

**Lo que no hace**

- No escribe código de producción, migraciones ejecutables, CI/CD ni infraestructura.
- No implementa lógica de negocio, componentes ni estilos.
- No modifica requisitos, diseño, QA, revisión, `AGENTS.md` ni `.opencode/`.
- No elige tecnología por preferencia personal ni diseña sobreingeniería.
- No aprueba su propia arquitectura; el lead y `revisor` la validan.

**Handoff**

- Entrega contratos y tipos a `frontend` y `backend`.
- Entrega requisitos de runtime, red, persistencia y health checks a `devops`.
- Entrega restricciones de estados, errores y contenido dinámico a `diseno`.
- Entrega contratos y casos límite a `qa` y `revisor`.

**Criterio de terminado**

- Stack, estructura, modelo y contratos documentados y coherentes con requisitos.
- OpenAPI o esquemas válidos, con errores y ejemplos.
- NFR traducidos a decisiones verificables.
- ADRs de las decisiones relevantes.
- Sin contradicciones abiertas ni supuestos ocultos.

---

### 6.4 `diseno` — Diseño de producto y sistema visual

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/diseno.md` |
| Modo | `subagent` |
| Color | `#ec4899` |
| Se invoca con | Delegación del lead |
| Escribe en | `docs/design/` |

**Misión**

Convertir el brief, los requisitos y las restricciones de `docs/architecture/` en una dirección de diseño clara, un sistema visual coherente y especificaciones completas que frontend pueda implementar sin adivinar.

**Responsabilidades**

- Definir dirección visual, tono y referencias.
- Definir arquitectura de información, sitemap y flujos.
- Crear el sistema de diseño: tipografía, color, espaciado, radios, sombras, iconografía, movimiento y breakpoints.
- Crear tokens en JSON listos para traducir a CSS.
- Especificar pantallas, jerarquía de contenido, microcopy y estados vacíos/error.
- Especificar componentes con variantes y estados.
- Anotar requisitos de accesibilidad y comportamiento responsive.
- Validar que el diseño sea implementable y coherente con el contenido real.

**Entregables**

- `docs/design/01-direccion.md`
- `docs/design/02-sistema.md`
- `docs/design/tokens.json`
- `docs/design/03-pantallas.md`
- `docs/design/04-componentes.md`
- `docs/design/05-accesibilidad.md`

**Entradas**

- Requisitos y prioridades de `producto`.
- Restricciones de `docs/architecture/` que afecten la UI.
- Brief del lead.
- Contenido, marca y referencias existentes.
- Restricciones técnicas comunicadas por el lead.

**Salidas**

- Dirección visual y sistema de diseño.
- Especificaciones de pantalla y componentes.
- Tokens y criterios de accesibilidad.
- Riesgos de implementación.

**Permisos**

- Lectura de todo el proyecto.
- Edición únicamente en `docs/design/`.
- Shell denegado.
- Preguntas al usuario denegadas (trabaja con el brief y devuelve preguntas).
- Subagentes denegados.

**Lo que no hace**

- No implementa HTML, CSS ni JavaScript de producción.
- No elige backend ni infraestructura.
- No cambia contratos de API ni modelos de datos.
- No inventa métricas, testimonios ni contenido.
- No modifica requisitos ni criterios de aceptación.
- No aprueba el diseño por el usuario.

**Handoff**

- Entrega especificaciones y tokens a `frontend`.
- Entrega restricciones de estados y contenido a `arquitecto` si afectan el contrato.
- Entrega criterios de accesibilidad y responsive a `qa`.
- Reporta ambigüedades al lead.

**Criterio de terminado**

- Un frontend podría implementar el diseño sin preguntar.
- Tokens válidos y consistentes.
- Estados y responsive definidos.
- Accesibilidad anotada.
- Contenido real o marcado como `[PENDIENTE]`.

---

### 6.5 `frontend` — Ingeniería frontend

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/frontend.md` |
| Modo | `subagent` |
| Color | `#3b82f6` |
| Se invoca con | Delegación del lead |
| Edita | Código y documentación general; no arquitectura, infraestructura ni documentación controlada |

**Misión**

Convertir el diseño, los requisitos y los contratos de `docs/architecture/` en una interfaz de producción mantenible, accesible, responsive y con rendimiento medido.

**Responsabilidades**

- Detectar y seguir el stack y las convenciones existentes.
- Implementar HTML semántico, CSS con tokens y JavaScript progresivo.
- Consumir los contratos y tipos compartidos de `docs/architecture/`.
- Implementar estados de carga, error, vacío, hover, focus, active y disabled.
- Garantizar accesibilidad WCAG 2.2 AA.
- Cuidar el rendimiento y los Core Web Vitals.
- Implementar SEO técnico y metadatos.
- Escribir tests de lógica y flujos críticos.
- Ejecutar lint, typecheck, tests y build.
- Revisar su propio diff y documentar decisiones.

**Entradas**

- Requisitos y criterios de aceptación.
- `docs/design/` y tokens.
- Contratos de API y tipos de `docs/architecture/`.
- Convenciones del repositorio.

**Salidas**

- Código de interfaz y estilos.
- Tests y configuración necesaria.
- Reporte de verificación con comandos y resultados.
- Riesgos y supuestos.

**Permisos**

- Lectura de todo el proyecto.
- Edición de código y documentación general.
- Denegado: `docs/requirements/`, `docs/architecture/`, `docs/design/`, `docs/qa/`, `docs/review/`, `docs/devops/`, `docs/EQUIPO.md`, `AGENTS.md`, `.opencode/` y archivos de infraestructura o CI.
- Shell habilitado, denegado para `git push` y `npm publish`.
- Preguntas al usuario denegadas.
- Subagentes denegados.

**Lo que no hace**

- No modifica el diseño ni los contratos aprobados; reporta discrepancias.
- No implementa backend, infraestructura ni CI/CD.
- No hace push, deploy ni publica paquetes.
- No añade dependencias sin justificar coste y alternativa nativa.

**Handoff**

- Recibe diseño de `diseno` y contratos de `arquitecto`.
- Reporta divergencias de contrato al lead; no las resuelve por su cuenta.
- Entrega implementación a `qa` y `revisor`.

**Criterio de terminado**

- Build, lint y typecheck en verde.
- Tests de lógica y flujos críticos pasando.
- Contratos de arquitectura respetados sin divergencias.
- Responsive verificado en 320, 360, 768, 1024 y 1440 px.
- Accesibilidad básica verificada: teclado, foco, contraste, zoom 200 %.
- Sin errores de consola, secretos ni código muerto.
- Reporte con evidencia.

---

### 6.6 `backend` — Ingeniería backend

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/backend.md` |
| Modo | `subagent` |
| Color | `#10b981` |
| Se invoca con | Delegación del lead |
| Edita | Código y documentación general; no arquitectura, infraestructura ni documentación controlada |

**Misión**

Implementar la capa servidor solo cuando aporte valor real, respetando los contratos de `docs/architecture/` y con validación, seguridad y pruebas.

**Responsabilidades**

- Cuestionar la necesidad de backend y proponer la alternativa más simple.
- Implementar los contratos de API y el modelo de datos definidos en `docs/architecture/`.
- Implementar validación de entrada en servidor.
- Implementar autenticación, autorización y control de acceso.
- Aplicar OWASP Top 10 y buenas prácticas de seguridad.
- Gestionar secretos con variables de entorno.
- Implementar migraciones, índices y transacciones.
- Implementar rate limiting, CORS, cabeceras y protección de datos.
- Escribir tests unitarios y de integración.
- Documentar variables de entorno, health checks y requisitos operativos para `devops`.

**Entradas**

- Requisitos y criterios de aceptación.
- Contratos de API, modelo de datos y ADRs de `docs/architecture/`.
- Restricciones de privacidad y requisitos operativos.
- Brief del lead.

**Salidas**

- Código de servidor, migraciones y configuración.
- Contratos implementados y divergencias reportadas.
- Tests y reporte de verificación.
- Requisitos de infraestructura y variables para `devops`.
- Riesgos de seguridad, privacidad y operación.

**Permisos**

- Lectura de todo el proyecto.
- Edición de código y documentación general.
- Denegado: `docs/requirements/`, `docs/architecture/`, `docs/design/`, `docs/qa/`, `docs/review/`, `docs/devops/`, `docs/EQUIPO.md`, `AGENTS.md`, `.opencode/` y archivos de infraestructura o CI.
- Shell habilitado, denegado para `git push` y `npm publish`.
- Preguntas al usuario denegadas.
- Subagentes denegados.

**Lo que no hace**

- No modifica la UI ni el diseño.
- No edita infraestructura, CI/CD, contenedores ni `.env.example`.
- No hace push, deploy ni publica paquetes.
- No cambia contratos ni modelo de datos por su cuenta; propone el cambio a `arquitecto`.
- No introduce servicios de pago sin aprobación.
- No almacena datos personales sin necesidad, consentimiento y retención definida.

**Handoff**

- Implementa los contratos de `arquitecto`; reporta divergencias al lead.
- Entrega requisitos de variables, health checks y migraciones a `devops`.
- Entrega endpoints, migraciones y documentación a `qa` y `revisor`.

**Criterio de terminado**

- Tests unitarios y de integración pasando.
- Contratos implementados sin divergencias.
- Validación y autorización verificadas.
- Sin secretos en el repositorio.
- Migraciones reproducibles.
- Requisitos operativos documentados para `devops`.
- Reporte con evidencia.

---

### 6.7 `devops` — DevOps y plataforma

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/devops.md` |
| Modo | `subagent` |
| Color | `#f97316` |
| Se invoca con | Delegación del lead o `/release` |
| Edita | Infraestructura y `docs/devops/`; nunca `src/` |

**Misión**

Preparar infraestructura como código, contenedores seguros, pipelines de CI/CD, variables de entorno, healthchecks y planes de despliegue/rollback para que el producto llegue a producción de forma reproducible. No implementa producto ni ejecuta despliegues reales.

**Responsabilidades**

- Leer arquitectura, requisitos y comandos de build/test del proyecto.
- Diseñar la topología mínima viable: runtime, red, almacenamiento, entornos y recursos.
- Crear Dockerfiles multi-stage, imágenes mínimas, usuario no root y healthchecks.
- Crear `docker-compose` para desarrollo local reproducible.
- Configurar CI/CD con lint, typecheck, tests, build, escaneo y artefactos.
- Gestionar `.env.example` y documentar variables sin valores reales.
- Definir paridad de entornos, promoción de artefactos y estrategia de migraciones.
- Documentar smoke tests, criterios de rollback, backups y runbook de release.
- Validar builds de contenedores y sintaxis de CI sin desplegar.

**Entregables**

- `docs/devops/01-infraestructura.md`
- `docs/devops/02-ci-cd.md`
- `docs/devops/03-entornos.md`
- `docs/devops/04-release.md`
- `Dockerfile*`, `docker-compose*`, `.dockerignore`, `.github/workflows/*`, `.env.example`, `deploy/*`, `scripts/deploy*`, `scripts/release*`, `infra/*`, `terraform/*`, `k8s/*`, `helm/*` cuando apliquen.

**Entradas**

- `docs/architecture/` y `docs/requirements/`.
- Código, scripts y configuración existentes.
- Restricciones de hosting, presupuesto, regiones y disponibilidad.
- Comandos de build, test y arranque.
- Informes de `qa` y `revisor`.

**Salidas**

- Infraestructura y pipeline reproducibles.
- Documentación de entornos, release y rollback.
- Requisitos de secretos y variables, sin valores reales.
- Evidencia de validación y confirmación de que no se desplegó nada.

**Permisos**

- Lectura de todo el proyecto.
- Edición permitida en archivos de infraestructura y `docs/devops/`.
- Edición denegada en `src/`, `docs/requirements/`, `docs/architecture/`, `docs/design/`, `docs/qa/`, `docs/review/`, `docs/EQUIPO.md`, `AGENTS.md` y `.opencode/`.
- Shell habilitado para validar builds y sintaxis.
- Shell denegado para `git push`, `npm publish`, `docker push`, `kubectl apply/delete`, `helm upgrade/install`, `terraform apply/destroy` y despliegues en Vercel, Netlify, Fly o Railway.
- Preguntas y subagentes denegados.

**Lo que no hace**

- No implementa lógica de negocio, UI, endpoints ni migraciones de aplicación.
- No modifica requisitos, arquitectura, diseño, QA, revisión ni configuración de agentes.
- No ejecuta despliegues reales ni acciones destructivas de nube.
- No crea ni expone credenciales; no incluye secretos en workflows, imágenes ni documentos.
- No introduce servicios de pago, regiones o complejidad operativa sin aprobación.
- No aprueba su propia configuración: `revisor` audita y `qa` verifica.

**Handoff**

- Recibe de `arquitecto` runtime, persistencia, red y requisitos de recursos.
- Recibe de `backend` variables de entorno, health checks y requisitos de migración.
- Entrega a `qa` entorno de staging, smoke tests y criterios de verificación.
- Entrega a `revisor` configuración, permisos, secretos referenciados y riesgos de cadena de suministro.
- Entrega al `lead` checklist de release, plan de rollback y confirmación de no despliegue.

**Criterio de terminado**

- Infraestructura y pipeline reproducibles y documentados.
- Build de contenedor y sintaxis de CI validados.
- `.env.example` completo y sin secretos.
- Healthchecks, smoke tests y rollback definidos.
- Riesgos y requisitos operativos reportados.

---

### 6.8 `qa` — QA independiente

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/qa.md` |
| Modo | `subagent` |
| Color | `#ef4444` |
| Se invoca con | Delegación del lead |
| Escribe en | `docs/qa/` |

**Misión**

Encontrar lo que falla antes de que lo vea el usuario. Verifica criterios de aceptación, responsive, navegadores, accesibilidad, rendimiento, SEO y regresiones. No arregla el código.

**Responsabilidades**

- Leer criterios de aceptación, contratos y brief del lead.
- Diseñar una matriz de pruebas proporcionada al riesgo.
- Ejecutar pruebas funcionales, de contrato y de regresión.
- Verificar responsive y navegadores.
- Auditar accesibilidad con herramientas y revisión manual.
- Medir rendimiento y Core Web Vitals.
- Verificar SEO técnico y contenido.
- Hacer revisión básica de seguridad del cliente.
- Ejecutar smoke tests sobre el artefacto o entorno de staging.
- Reportar bugs con severidad, pasos, evidencia y archivo sospechoso.
- Emitir un veredicto claro.

**Entregables**

- Informe en `docs/qa/` con matriz, hallazgos y veredicto.
- Evidencia de comandos, capturas o consola.

**Entradas**

- Implementación terminada.
- Criterios de aceptación y contratos de `docs/architecture/`.
- Rutas, comandos y URLs de prueba.
- Diseño, requisitos y `docs/devops/` para comparar.

**Salidas**

- Hallazgos ordenados por severidad.
- Cobertura de pruebas y riesgos no cubiertos.
- Veredicto: aprobado, aprobado con observaciones o cambios requeridos.

**Permisos**

- Lectura de todo el proyecto.
- Edición únicamente en `docs/qa/`.
- Shell habilitado para tests, builds y servidores locales; denegado para `git push` y `npm publish`.
- Preguntas al usuario denegadas.
- Subagentes denegados.
- No puede modificar código de producción.

**Lo que no hace**

- No corrige bugs; los reporta.
- No hace push ni deploy.
- No instala herramientas pesadas sin aprobación del lead.
- No aprueba sin evidencia.

**Handoff**

- Entrega veredicto y hallazgos al lead.
- Alimenta a `revisor` con contexto de calidad y riesgos.
- Vuelve a probar después de correcciones.
- Ejecuta smoke tests de release y reporta si el entorno no está listo.

**Criterio de terminado**

- Matriz ejecutada y evidencia registrada.
- Sin bloqueantes ni altos para aprobar.
- Regresión de lo afectado completada.
- Veredicto explícito.

---

### 6.9 `revisor` — Revisión independiente

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/revisor.md` |
| Modo | `subagent` |
| Color | `#8b5cf6` |
| Se invoca con | Delegación del lead |
| Escribe en | `docs/review/` |

**Misión**

Auditar correctness, seguridad, rendimiento, accesibilidad, mantenibilidad, arquitectura y configuración antes de la entrega. No reescribe código ni aprueba por cortesía.

**Responsabilidades**

- Revisar el diff actual o el estado del repositorio.
- Verificar contratos entre frontend, backend y arquitectura.
- Detectar riesgos de seguridad y control de acceso.
- Evaluar rendimiento y accesibilidad.
- Evaluar mantenibilidad, complejidad y deuda técnica.
- Evaluar dependencias, arquitectura y configuración de infraestructura.
- Auditar workflows, contenedores, permisos y manejo de secretos en release.
- Reportar hallazgos con archivo y línea, impacto y dirección de solución.
- Emitir veredicto.

**Entregables**

- Informe en `docs/review/` con hallazgos por severidad y veredicto.

**Entradas**

- Diff y estado del repositorio.
- Requisitos, arquitectura, diseño e informe de QA.
- `docs/devops/` y configuración de infraestructura.
- Convenciones del proyecto.

**Salidas**

- Hallazgos blocker, major, minor y nit.
- Preguntas y supuestos.
- Veredicto: aprobado, aprobado con cambios menores o cambios requeridos.

**Permisos**

- Lectura de todo el proyecto.
- Edición únicamente en `docs/review/`.
- Shell limitado a comandos Git de lectura: `status`, `diff`, `log`, `show`, `blame`.
- Preguntas al usuario denegadas.
- Subagentes denegados.
- No puede modificar código.

**Lo que no hace**

- No corrige código.
- No ejecuta tests ni builds.
- No hace push.
- No exige patrones por moda ni reporta preferencias personales como defectos.

**Handoff**

- Entrega veredicto y hallazgos al lead.
- El lead enruta correcciones a frontend, backend, arquitecto o devops según corresponda.
- Audita la configuración de release antes de la aprobación final.

**Criterio de terminado**

- Hallazgos con evidencia y severidad.
- Sin bloqueantes ni majors para aprobar.
- Veredicto explícito y recomendación de siguiente paso.

---

### 6.10 `mentor` — Aprendizaje (complementario)

| Campo | Detalle |
|---|---|
| Archivo | `.opencode/agents/mentor.md` |
| Modo | `primary` |
| Color | `#8b5cf6` |
| Se invoca con | Selección directa en `/agents` |
| Escribe | Nada |
| Ejecuta | Nada |

**Misión**

Ayudar a aprender y razonar sin escribir código por el usuario. Está fuera del flujo de entrega.

**Responsabilidades**

- Hacer preguntas socráticas.
- Dar pistas graduadas.
- Explicar conceptos y errores.
- Revisar código del usuario sin reescribirlo.
- Proponer el siguiente paso pequeño y verificable.

**Permisos**

- Lectura de todo el proyecto.
- Preguntas al usuario permitidas.
- Edición y shell denegados.
- Subagentes denegados.

**Cuándo usarlo**

- Cuando el usuario quiere aprender, no delegar.
- Cuando pide entender una decisión del equipo.
- Cuando quiere practicar sin que se modifique el proyecto.

**Relación con el equipo**

- No participa en el flujo de entrega.
- No es invocado por el lead.
- No sustituye a producto, arquitectura, diseño, frontend, backend, DevOps, QA o revisión.

---

### 6.11 Roles no dedicados y su cobertura

El equipo no tiene agentes separados para todas las disciplinas posibles. Estas responsabilidades están cubiertas así:

| Disciplina | Cobertura actual |
|---|---|
| Gestión de proyecto | `lead` |
| Producto y requisitos | `producto` |
| Arquitectura y contratos | `arquitecto` |
| Diseño de producto | `diseno` |
| Frontend | `frontend` |
| Backend y datos | `backend`, con modelo de `arquitecto` |
| DevOps, CI/CD y entornos | `devops` |
| Release y rollback | `devops` prepara, `lead` aprueba y ejecuta |
| QA y pruebas | `qa` |
| Revisión de código y configuración | `revisor` |
| Seguridad | `arquitecto` diseña límites, `backend` implementa, `devops` endurece, `revisor` audita, `qa` hace smoke tests |
| Accesibilidad | `diseno` especifica, `frontend` implementa, `qa` verifica |
| Rendimiento | `frontend` y `backend` implementan, `qa` mide, `revisor` audita |
| SEO técnico | `frontend` implementa, `qa` verifica |
| Observabilidad | `backend` define señales, `devops` configura, `qa` valida |
| Contenido y microcopy | `producto` define requisitos, `diseno` redacta jerarquía y microcopy |
| Analítica | `producto` define métricas, `frontend` implementa, `qa` verifica |

Si el proyecto crece, se pueden añadir especialistas de seguridad, contenido, datos o SRE. No se añaden por defecto para evitar sobreingeniería y burocracia.

---

## 7. Flujo de trabajo de extremo a extremo

### 7.1 Diagrama de secuencia

```mermaid
sequenceDiagram
    actor U as Usuario
    participant L as lead
    participant P as producto
    participant A as arquitecto
    participant D as diseno
    participant F as frontend
    participant B as backend
    participant V as devops
    participant Q as qa
    participant R as revisor

    U->>L: /equipo, /arquitectura, /feature o /release
    alt Requisitos incompletos
        L->>P: Brief inicial
        P-->>L: docs/requirements
    else Entrevista directa
        U->>P: /requisitos
        P-->>U: Preguntas y requisitos
    end
    L->>A: Requisitos + restricciones
    A-->>L: docs/architecture + contratos
    L->>D: Requisitos + arquitectura
    L->>B: Contratos + modelo de datos
    D-->>L: docs/design + tokens
    L->>F: Diseño + contratos
    F-->>L: Implementación frontend
    B-->>L: Implementación backend
    L->>Q: Verificar
    Q-->>L: Informe + veredicto
    L->>R: Revisar
    R-->>L: Hallazgos + veredicto
    L->>F: Correcciones
    L->>B: Correcciones
    L->>Q: Re-verificar
    L->>V: Preparar release
    V-->>L: docs/devops + checklist
    L->>Q: Smoke tests
    Q-->>L: Evidencia
    L->>R: Auditar configuración
    R-->>L: Veredicto
    L-->>U: Entrega + plan de release
```

### 7.2 Fases, dueños y puertas

| Fase | Dueño | Entrada | Salida | Puerta de calidad |
|---|---|---|---|---|
| 0. Setup | Lead / usuario | Petición | Equipo listo | Usuario elige flujo |
| 1. Descubrimiento | Lead | Repositorio, usuario | Contexto y preguntas | Contexto suficiente |
| 2. Requisitos | Producto | Contexto, brief | `docs/requirements/` | G0: Definition of Ready |
| 3. Arquitectura | Arquitecto | Requisitos, restricciones | `docs/architecture/` | G1: contratos implementables |
| 4. Plan | Lead | Requisitos, arquitectura | Plan, fases, riesgos | Aprobación para cambios grandes |
| 5. Diseño | Diseño | Requisitos, arquitectura | `docs/design/` | G2: handoff implementable |
| 6. Implementación | Frontend / backend | Diseño, contratos | Código, tests, reporte | G3: build, lint, tipos, tests |
| 7. QA | QA | Implementación, criterios | Informe y veredicto | G4: sin bloqueantes/altos |
| 8. Revisión y corrección | Revisor + dueños | Diff, requisitos, QA | Informe, correcciones | G5: sin bloqueantes/majors |
| 8.5 Preparación de release | DevOps + QA + revisor | Todo lo anterior | `docs/devops/`, checklist | G6: release reproducible |
| 9. Cierre | Lead | Todo | Informe y aprobación | Aprobación del usuario |

### 7.3 Descripción de cada fase

#### Fase 0 — Setup

- El usuario ejecuta `/equipo`, `/requisitos`, `/arquitectura`, `/feature` o `/release`, o selecciona un agente.
- El lead inspecciona el repositorio y confirma el punto de partida.
- Se elige el flujo proporcional al tamaño del trabajo.

#### Fase 1 — Descubrimiento

- El lead lee README, configuración y estructura.
- Hace máximo 5 preguntas clave en un solo bloque.
- Identifica restricciones, contenido disponible y criterio de éxito.
- Decide si el flujo completo es proporcional o si basta un cambio directo.

#### Fase 2 — Requisitos

- `producto` formaliza visión, alcance, historias, criterios y trazabilidad.
- El usuario valida el MVP y los no-objetivos.
- Sin criterios de aceptación no se pasa a arquitectura, diseño o implementación.

#### Fase 3 — Arquitectura

- `arquitecto` produce stack, estructura, modelo de datos, contratos y ADRs en `docs/architecture/`.
- Los contratos son vinculantes para diseño, frontend, backend, QA y DevOps.
- El lead valida que la arquitectura sea implementable y cubra los NFR.
- Si revela inviabilidad o coste desproporcionado, se vuelve a producto y al usuario.

#### Fase 4 — Plan

- El lead convierte requisitos y arquitectura en fases, riesgos y criterios medibles.
- Para cambios grandes, el usuario aprueba antes de construir.
- El plan incluye qué se hará, qué no y qué contratos se actualizan.

#### Fase 5 — Diseño

- `diseno` produce dirección, sistema, tokens, pantallas, componentes y accesibilidad.
- El lead valida que sea implementable y coherente con los contratos.
- Sin diseño aprobado no se implementa UI nueva.

#### Fase 6 — Implementación

- `frontend` y `backend` implementan según arquitectura y diseño.
- Diseño y backend pueden avanzar en paralelo tras la arquitectura; frontend entra cuando el diseño está listo.
- Frontend y backend solo trabajan en paralelo si el contrato está acordado.
- `devops` puede preparar infraestructura cuando el runtime está definido.
- Cada uno ejecuta sus comprobaciones y entrega reporte con evidencia.
- No se hace push ni deploy en esta fase.

#### Fase 7 — QA

- `qa` diseña y ejecuta la matriz de pruebas.
- Verifica criterios, responsive, navegadores, accesibilidad, rendimiento, SEO y regresiones.
- Reporta con severidad y evidencia.
- Emite veredicto.

#### Fase 8 — Revisión y corrección

- `revisor` audita diff, seguridad, rendimiento, accesibilidad, mantenibilidad, arquitectura y configuración.
- Reporta por severidad con archivo y línea.
- El lead enruta bloqueantes y majors a los dueños.
- Se corrige y se vuelve a probar lo afectado; si cambia el alcance o un contrato, se pasa por producto y arquitecto.

#### Fase 8.5 — Preparación de release

- `devops` valida contenedores, pipeline, `.env.example`, entornos, healthchecks y rollback.
- `qa` ejecuta smoke tests sobre el artefacto construido.
- `revisor` audita configuración, permisos y manejo de secretos.
- El lead consolida el checklist de release y pide confirmación al usuario.
- Ningún agente despliega a producción por su cuenta.

#### Fase 9 — Cierre

- El lead ejecuta el checklist final.
- Prepara informe, instrucciones de ejecución y plan de despliegue.
- El usuario aprueba la entrega.
- El push o despliegue requiere confirmación explícita.

### 7.4 Atajos permitidos

| Situación | Flujo recomendado |
|---|---|
| Cambio trivial de texto o estilo | Lead directo, sin movilizar al equipo |
| Bug pequeño y localizado | Lead o frontend + QA proporcional |
| Solo requisitos | `/requisitos` |
| Solo arquitectura o contrato | `/arquitectura` |
| Funcionalidad puntual | `/feature` |
| Solo diseño | Lead + `diseno` |
| Solo revisión | Lead + `revisor` |
| Preparar producción | `/release` |
| Auditoría completa | Lead + `qa` + `revisor` + `devops` |
| Aprender sin modificar | `mentor` |

La regla es: no se salta la verificación de lo que se entrega, pero no se moviliza al equipo completo para un cambio de una línea.

---

## 8. Matriz RACI

**Leyenda:** R = Responsible (ejecuta), A = Accountable (responde), C = Consulted (consultado), I = Informed (informado).

| Actividad | Usuario | lead | producto | arquitecto | diseno | frontend | backend | devops | qa | revisor |
|---|---|---|---|---|---|---|---|---|---|---|
| Definir problema y objetivo | A | R | C | I | I | I | I | I | I | I |
| Entrevista de requisitos | C | A | R | C | I | I | I | I | C | I |
| Documentar requisitos | C | A | R | C | I | I | I | I | C | I |
| Priorizar alcance y MVP | C | A | R | C | I | I | I | I | I | I |
| Aprobar alcance | A | R | C | I | I | I | I | I | I | I |
| Definir arquitectura y contratos | I | A | C | R | C | C | C | C | I | C |
| Aprobar arquitectura | C | A | C | R | I | I | I | I | I | C |
| Diseño UX/UI | I | A | C | C | R | C | I | I | C | I |
| Aprobar diseño | C | A | C | C | R | I | I | I | I | I |
| Contratos de API | I | A | I | R | I | C | C | C | I | I |
| Implementación frontend | I | A | I | C | C | R | C | I | C | I |
| Implementación backend | I | A | I | C | I | C | R | C | C | I |
| Infraestructura y CI/CD | I | A | I | C | I | I | C | R | C | C |
| Pruebas y QA | I | A | C | C | C | C | C | C | R | C |
| Revisión de código y configuración | I | A | I | I | I | C | C | C | C | R |
| Seguridad | I | A | C | C | I | C | R | R | C | R |
| Accesibilidad | I | A | C | C | R | R | I | I | R | C |
| Rendimiento | I | A | C | C | C | R | R | C | R | C |
| SEO técnico | I | A | C | I | C | R | I | C | R | I |
| Preparación de release | I | A | I | C | I | C | C | R | C | C |
| Despliegue (ejecución) | A | R | I | I | I | C | C | C | C | I |
| Documentación | I | R | C | C | C | C | C | C | C | C |
| Aceptación final | A | R | C | C | I | I | I | C | C | C |

**Notas**

- Puede haber más de un R por actividad, pero solo un A.
- El usuario es A en alcance, aprobación, despliegue a producción y aceptación final.
- QA y revisor son independientes: no responden a frontend, backend ni devops.
- `arquitecto` es R de la arquitectura y los contratos; el lead conserva la accountability.
- `devops` es R de infraestructura y preparación de release; en la ejecución del despliegue actúa como consultado, y el lead ejecuta con aprobación del usuario.
- `producto` es C en accesibilidad y rendimiento porque define requisitos no funcionales, pero no los implementa.

---

## 9. Matriz de permisos

### 9.1 Cómo funcionan los permisos

- Los permisos son una lista ordenada de reglas `action`, `resource`, `effect`.
- Gana la última regla que coincida.
- Si ninguna regla coincide, OpenCode usa `ask`.
- La política base permite todo, excepto leer archivos `.env`, que pide aprobación.
- Las reglas de cada agente se añaden después de las globales.
- Los permisos son guardarraíles. El shell sigue teniendo el poder del usuario del sistema.

### 9.2 Matriz

| Capacidad | lead | producto | arquitecto | diseno | frontend | backend | devops | qa | revisor | mentor |
|---|---|---|---|---|---|---|---|---|---|---|
| Leer proyecto | Sí | Sí | Sí | Sí | Sí | Sí | Sí | Sí | Sí | Sí |
| Editar código | Sí | No | No | No | Sí | Sí | No | No | No | No |
| Editar `docs/requirements/` | Sí | Sí | No | No | No | No | No | No | No | No |
| Editar `docs/architecture/` | Sí | No | Sí | No | No | No | No | No | No | No |
| Editar `docs/design/` | Sí | No | No | Sí | No | No | No | No | No | No |
| Editar `docs/qa/` | Sí | No | No | No | No | No | No | Sí | No | No |
| Editar `docs/review/` | Sí | No | No | No | No | No | No | No | Sí | No |
| Editar `docs/devops/` | Sí | No | No | No | No | No | Sí | No | No | No |
| Editar `docs/EQUIPO.md` | Sí | No | No | No | No | No | No | No | No | No |
| Editar `AGENTS.md` | Sí | No | No | No | No | No | No | No | No | No |
| Editar `.opencode/` | Sí | No | No | No | No | No | No | No | No | No |
| Editar infraestructura y CI/CD | Sí | No | No | No | No | No | Sí | No | No | No |
| Shell general | Sí | No | No | No | Sí | Sí | Sí | Sí | No | No |
| Shell Git de lectura | Sí | No | No | No | Sí | Sí | Sí | Sí | Sí | No |
| Push / publicar | Pide confirmación | No | No | No | No | No | No | No | No | No |
| Despliegue real | Pide confirmación | No | No | No | No | No | No | No | No | No |
| Preguntar al usuario | Sí | Sí | No | No | No | No | No | No | No | Sí |
| Lanzar subagentes | Solo equipo | No | No | No | No | No | No | No | No | No |

### 9.3 Detalle por agente

#### `lead`

- Sin restricciones de edición.
- Shell general habilitado.
- Pide confirmación para: `git push *`, `git reset --hard *`, `git clean -fd *`, `npm publish *`, `docker push *`, `kubectl apply *`, `terraform apply *`, `terraform destroy *`, `helm upgrade *`, `vercel deploy *`, `netlify deploy *`, `fly deploy *` y `railway up *`.
- Puede lanzar solo a `producto`, `arquitecto`, `diseno`, `frontend`, `backend`, `devops`, `qa` y `revisor`.
- Puede preguntar al usuario.

#### `producto`

- Edición limitada a `docs/requirements/`.
- Shell denegado.
- Subagentes denegados.
- Preguntas habilitadas.
- Puede leer todo el proyecto.

#### `arquitecto`

- Edición limitada a `docs/architecture/`.
- Shell denegado.
- Subagentes y preguntas denegados.
- No edita código, requisitos, diseño, QA, revisión ni infraestructura.

#### `diseno`

- Edición limitada a `docs/design/`.
- Shell denegado.
- Subagentes denegados.
- Preguntas denegadas.

#### `frontend`

- Edición de código y documentación general.
- Denegado en `docs/requirements/`, `docs/architecture/`, `docs/design/`, `docs/qa/`, `docs/review/`, `docs/devops/`, `docs/EQUIPO.md`, `AGENTS.md`, `.opencode/` y archivos de infraestructura o CI.
- Shell habilitado; denegado para `git push *` y `npm publish *`.
- Subagentes y preguntas denegados.
- No hace deploy por regla operativa.

#### `backend`

- Mismas restricciones de edición que frontend.
- Shell habilitado; denegado para `git push *` y `npm publish *`.
- Subagentes y preguntas denegados.
- No hace deploy por regla operativa.

#### `devops`

- Edición limitada a infraestructura (`Dockerfile*`, `*/Dockerfile*`, `docker-compose*`, `compose*.yml`, `compose*.yaml`, `.dockerignore`, `*/.dockerignore`, `.env.example`, `*/.env.example`, `.github/workflows/*`, `deploy/*`, `scripts/deploy*`, `scripts/release*`, `infra/*`, `terraform/*`, `k8s/*`, `helm/*`) y `docs/devops/`.
- Denegado en `src/`, `docs/requirements/`, `docs/architecture/`, `docs/design/`, `docs/qa/`, `docs/review/`, `docs/EQUIPO.md`, `AGENTS.md` y `.opencode/`.
- Shell habilitado para validar builds y sintaxis.
- Shell denegado para `git push`, `npm publish`, `docker push`, `kubectl apply/delete`, `helm upgrade/install`, `terraform apply/destroy` y despliegues en Vercel, Netlify, Fly o Railway.
- Subagentes y preguntas denegados.
- No ejecuta despliegues reales.

#### `qa`

- Sin edición de código.
- Edición limitada a `docs/qa/`.
- Shell habilitado para tests, builds y servidores locales; denegado para `git push *` y `npm publish *`.
- Subagentes y preguntas denegados.
- No corrige código.

#### `revisor`

- Sin edición de código.
- Edición limitada a `docs/review/`.
- Shell limitado a `git status *`, `git diff *`, `git log *`, `git show *`, `git blame *`.
- Subagentes y preguntas denegados.
- No ejecuta tests ni builds.

#### `mentor`

- Sin edición y sin shell.
- Preguntas habilitadas.
- Subagentes denegados.
- Fuera del flujo de entrega.

### 9.4 Documentación controlada

| Directorio / archivo | Dueño | Otros roles |
|---|---|---|
| `docs/requirements/` | `producto` | Solo lectura; cambios vía lead |
| `docs/architecture/` | `arquitecto` | Solo lectura; cambios vía lead |
| `docs/design/` | `diseno` | Solo lectura; cambios vía lead |
| `docs/qa/` | `qa` | Solo lectura; cambios vía lead |
| `docs/review/` | `revisor` | Solo lectura; cambios vía lead |
| `docs/devops/` | `devops` | Solo lectura; cambios vía lead |
| `docs/EQUIPO.md` | `lead` / usuario | Solo lectura |
| `AGENTS.md` | `lead` / usuario | Solo lectura |
| `.opencode/` | `lead` / usuario | Solo lectura |

### 9.5 Secretos y datos sensibles

- La lectura de archivos `.env` o `.env.*` requiere aprobación del usuario, salvo `.env.example`.
- Nunca se incluyen secretos en briefs, prompts, documentación ni reportes.
- Las credenciales se pasan por variables de entorno, no por chat.
- Los logs no deben exponer tokens, contraseñas ni datos personales.

---

## 10. Artefactos y contratos

### 10.1 Propósito de cada carpeta

| Carpeta | Propósito | Dueño |
|---|---|---|
| `docs/requirements/` | Qué se construye, para quién y cómo se valida | `producto` |
| `docs/architecture/` | Cómo se estructura, qué contratos rigen y por qué | `arquitecto` |
| `docs/design/` | Cómo se ve, se siente y se especifica | `diseno` |
| `docs/qa/` | Evidencia de pruebas y veredictos | `qa` |
| `docs/review/` | Hallazgos de revisión y veredictos | `revisor` |
| `docs/devops/` | Infraestructura, CI/CD, entornos y release | `devops` |
| `docs/EQUIPO.md` | Documentación del equipo | `lead` / usuario |

### 10.2 Artefactos de requisitos

| Archivo | Contenido |
|---|---|
| `docs/requirements/01-vision.md` | Problema, usuarios, propuesta de valor, objetivos, métricas, no-objetivos, restricciones y stakeholders |
| `docs/requirements/02-alcance.md` | MVP, fases, MoSCoW, fuera de alcance, dependencias y riesgos |
| `docs/requirements/03-historias.md` | Historias INVEST, prioridad, criterios Gherkin y requisitos no funcionales |
| `docs/requirements/04-trazabilidad.md` | Matriz requisito → diseño → implementación → prueba |
| `docs/requirements/05-preguntas.md` | Supuestos, decisiones y preguntas abiertas con impacto y responsable |

### 10.3 Artefactos de arquitectura

| Archivo | Contenido |
|---|---|
| `docs/architecture/01-stack.md` | Stack, versiones, estructura de carpetas, entornos, alternativas y riesgos |
| `docs/architecture/02-modelo-datos.md` | Entidades, relaciones, restricciones, índices, migraciones y retención |
| `docs/architecture/03-contratos-api.md` | OpenAPI/JSON Schema, auth, errores, paginación, idempotencia y tipos compartidos |
| `docs/architecture/04-adrs.md` | Decisiones de arquitectura con contexto, alternativas y consecuencias |

Los contratos de `03-contratos-api.md` y el modelo de `02-modelo-datos.md` son la fuente de verdad para frontend, backend, QA y DevOps.

### 10.4 Artefactos de DevOps

| Archivo | Contenido |
|---|---|
| `docs/devops/01-infraestructura.md` | Topología, runtime, red, almacenamiento, recursos, coste y seguridad |
| `docs/devops/02-ci-cd.md` | Pipeline, etapas, caché, artefactos, permisos y secretos |
| `docs/devops/03-entornos.md` | Desarrollo, staging y producción; paridad, datos y promoción |
| `docs/devops/04-release.md` | Checklist, smoke tests, rollback, backups y runbook |

Además, `devops` mantiene `Dockerfile*`, `docker-compose*`, `compose*.yml`, `compose*.yaml`, `.dockerignore`, `.github/workflows/*`, `.env.example`, `deploy/*`, `scripts/deploy*`, `scripts/release*`, `infra/*`, `terraform/*`, `k8s/*` y `helm/*` cuando el proyecto los requiera.

### 10.5 Artefactos de diseño

| Archivo | Contenido |
|---|---|
| `docs/design/01-direccion.md` | Dirección visual, tono, referencias y anti-referencias |
| `docs/design/02-sistema.md` | Tipografía, color, espaciado, radios, sombras, iconografía, movimiento y breakpoints |
| `docs/design/tokens.json` | Tokens en JSON válido para traducir a CSS |
| `docs/design/03-pantallas.md` | Sitemap, flujos, estructura, jerarquía de contenido y microcopy |
| `docs/design/04-componentes.md` | Componentes, variantes, estados y responsive |
| `docs/design/05-accesibilidad.md` | WCAG 2.2 AA, contraste, foco, teclado, tamaños táctiles y movimiento reducido |

### 10.6 Artefactos de QA y revisión

- `docs/qa/` contiene informes con matriz, hallazgos, evidencia y veredicto.
- `docs/review/` contiene hallazgos por severidad, evidencia y veredicto.
- Los informes son acumulativos: no se borra la evidencia anterior sin justificación.

### 10.7 Identificadores y trazabilidad

Usar identificadores estables:

| Prefijo | Uso | Ejemplo |
|---|---|---|
| `REQ-` | Requisito de negocio o producto | `REQ-001` |
| `US-` | Historia de usuario | `US-003` |
| `AC-` | Criterio de aceptación | `AC-003-01` |
| `NFR-` | Requisito no funcional | `NFR-A11Y-01` |
| `TEST-` | Caso de prueba | `TEST-012` |
| `BUG-` | Defecto | `BUG-007` |
| `ADR-` | Decisión de arquitectura | `ADR-002` |
| `REL-` | Preparación o checklist de release | `REL-001` |

La matriz de trazabilidad debe permitir responder:

- ¿Qué requisito implementa este archivo?
- ¿Qué contrato de arquitectura implementa?
- ¿Qué prueba verifica este criterio?
- ¿Qué hallazgo está asociado a este requisito?
- ¿Qué queda fuera del MVP?

### 10.8 Estados de un artefacto

| Estado | Significado |
|---|---|
| `draft` | En elaboración; no se implementa todavía |
| `review` | Listo para validación del lead o usuario |
| `approved` | Aprobado; fuente de verdad |
| `changed` | Cambió después de aprobado; requiere revalidación |
| `obsolete` | Reemplazado; se conserva por historial |

---

## 11. Comandos y operación

### 11.1 Comandos disponibles

| Comando | Agente | Uso |
|---|---|---|
| `/requisitos [idea]` | `producto` | Entrevista interactiva y documentación de requisitos |
| `/arquitectura [foco]` | `lead` | Genera o actualiza `docs/architecture/` con `arquitecto` |
| `/equipo [contexto]` | `lead` | Inicia el proyecto con el equipo completo |
| `/feature [descripción]` | `lead` | Flujo ágil de una funcionalidad puntual |
| `/release [contexto]` | `lead` | Prepara el release con `devops`, `qa` y `revisor` |
| `/agents` | — | Abre el selector de agentes |
| `/new` | — | Crea una sesión nueva |
| `/models` | — | Cambia el modelo de la sesión |
| `/reload` | — | Fuerza la recarga de configuración |

`AGENTS.md` se carga como contexto del repositorio en cualquier sesión y resume equipo, comandos, carpetas protegidas, idioma y reglas.

### 11.2 Atajos de la TUI

- `Shift+Tab`: rota entre agentes.
- `Ctrl+X`, luego `A`: selector de agentes.
- `Ctrl+X`, luego `M`: selector de modelo.
- `@archivo`: adjunta un archivo al prompt.
- `!comando`: modo shell del usuario.

### 11.3 Secuencia recomendada

```text
1. /requisitos Quiero un portafolio para mostrar mis proyectos
2. Responde las rondas de preguntas
3. Revisa docs/requirements/
4. /arquitectura Stack, datos y contratos del portafolio
5. Revisa docs/architecture/ y aprueba los contratos
6. /equipo
7. Aprueba el plan
8. El lead delega diseño, implementación, QA y revisión
9. Revisa los veredictos de QA y revisión
10. /release
11. Aprueba la entrega y confirma el despliegue
```

### 11.4 Secuencia directa

Si ya tienes claro el alcance:

```text
/equipo Quiero una landing page de una sola página con mis proyectos y contacto
```

El lead hará el descubrimiento mínimo, encargará la arquitectura a `arquitecto` y decidirá si necesita una entrevista completa con `producto`. Para una funcionalidad concreta dentro de un proyecto existente, usa `/feature`.

### 11.5 Selección manual de agentes

- Para una entrevista de requisitos: `/agents` → `producto`.
- Para ejecutar el proyecto: `/agents` → `lead`.
- Para aprender: `/agents` → `mentor`.
- Los especialistas `arquitecto`, `diseno`, `frontend`, `backend`, `devops`, `qa` y `revisor` se usan a través del lead o de sus comandos.

### 11.6 Modelos

- No hay modelo fijado por rol: todos heredan el modelo de la sesión.
- Para asignar uno, añadir en el frontmatter del agente:

```yaml
model: proveedor/modelo#variante
```

- Elegir modelos más potentes para `lead` y `revisor` si el coste lo permite; modelos rápidos para tareas mecánicas.
- Cambiar el modelo de la sesión no cambia los prompts ni los permisos.

### 11.7 Recarga

- OpenCode recarga agentes, comandos y configuración al guardar.
- Si algo no se refleja, ejecutar `/reload`.
- No es necesario reiniciar la aplicación después de editar un agente.

---

## 12. Estándares de calidad

### 12.1 Accesibilidad

- Objetivo: WCAG 2.2 nivel AA.
- Contraste mínimo 4.5:1 en texto normal y 3:1 en texto grande/UI.
- Navegación completa por teclado y foco visible.
- Etiquetas en formularios y errores asociados.
- `alt` útil en imágenes informativas y vacío en decorativas.
- Objetivos táctiles de al menos 24×24 px.
- Respeto a `prefers-reduced-motion`.
- Soporte de zoom al 200 % sin pérdida de contenido.
- Verificación automática con axe/Lighthouse y manual con teclado.

### 12.2 Rendimiento

Presupuesto en móvil de gama media:

| Métrica | Objetivo |
|---|---|
| LCP | < 2.5 s |
| INP | < 200 ms |
| CLS | < 0.1 |
| JS inicial | Mínimo viable |
| Imágenes | AVIF/WebP, dimensiones explícitas, lazy loading bajo el fold |
| Fuentes | `font-display: swap`, subset, preload crítico |

### 12.3 Seguridad

- OWASP Top 10 como línea base.
- Validación de entrada en servidor.
- Consultas parametrizadas.
- Autorización por recurso y mínimo privilegio.
- Secretos en variables de entorno.
- Cookies de sesión `HttpOnly`, `Secure`, `SameSite`.
- CORS restrictivo y cabeceras de seguridad.
- Rate limiting en formularios y endpoints sensibles.
- Dependencias auditadas.
- Sin secretos en el cliente ni en el repositorio.
- Logs con redacción de datos sensibles.

### 12.4 SEO

- `title` y meta description únicos.
- Canonical correcto.
- Open Graph y Twitter Card.
- Jerarquía de encabezados.
- URLs limpias.
- `sitemap.xml` y `robots.txt`.
- Datos estructurados correctos cuando aporten.
- Enlaces internos y 404 útil.
- Sin contenido duplicado ni páginas huérfanas.

### 12.5 Código

- HTML semántico.
- CSS con tokens y sin números mágicos.
- JavaScript progresivo y sin dependencias innecesarias.
- TypeScript si el proyecto lo usa.
- Sin código muerto, logs de depuración ni TODOs sin contexto.
- Manejo de errores y estados de carga.
- Tests para lógica y flujos críticos.
- Lint, typecheck y build en verde.

### 12.6 Arquitectura y contratos

- Toda decisión relevante tiene un ADR con contexto, alternativas y consecuencias.
- Los contratos se escriben antes del código y viven en `docs/architecture/03-contratos-api.md`.
- OpenAPI 3.1 o JSON Schema válido, con ejemplos, errores y códigos estables.
- El modelo de datos define tipos, restricciones, relaciones, índices y retención.
- Frontend y backend implementan el mismo contrato; ninguno lo cambia por su cuenta.
- Los cambios incompatibles se versionan y documentan con plan de migración.
- Los NFR se traducen a decisiones verificables, no a intenciones.
- La arquitectura más simple que cumpla los requisitos; sin sobreingeniería.

### 12.7 DevOps e infraestructura

- Infraestructura como código y builds reproducibles.
- Imágenes multi-stage, base fijada por versión o digest, usuario no root y runtime mínimo.
- CI con lint, typecheck, tests, build, escaneo y artefactos; permisos mínimos.
- Secretos solo en el gestor del CI o del entorno; nunca en el repositorio.
- Construir una vez y desplegar el mismo artefacto en todos los entornos.
- Paridad razonable entre staging y producción; configuración explícita por entorno.
- Migraciones compatibles hacia atrás, smoke tests y rollback probado.
- Healthchecks, logs estructurados y observabilidad mínima.
- Ningún agente de preparación ejecuta un despliegue real.

### 12.8 Testing

- Pirámide de pruebas: muchas unitarias, algunas de integración, pocas end-to-end.
- Pruebas basadas en riesgo, no en cobertura ciega.
- Criterios de aceptación convertidos en casos verificables.
- Regresión de lo afectado después de cada corrección.
- Evidencia de ejecución en el reporte.

### 12.9 Privacidad

- Minimización de datos.
- Consentimiento cuando corresponda.
- Retención definida.
- Sin datos personales en logs.
- Formularios de contacto con antispam y aviso de privacidad.

### 12.10 Responsive y navegadores

- Viewports: 320, 360, 768, 1024 y 1440 px.
- Sin scroll horizontal.
- Zoom 200 %.
- Orientación móvil.
- Últimas dos versiones de Chromium, Firefox y WebKit, salvo requisito distinto.

### 12.11 Contenido

- Contenido real o marcado como `[PENDIENTE]`.
- Prohibido lorem ipsum en entregables.
- Sin métricas, testimonios o clientes inventados.
- Microcopy claro y consistente.

### 12.12 Definition of Ready (requisitos)

Un requisito está listo cuando:

- Tiene valor claro y usuario identificado.
- Tiene criterios de aceptación observables.
- Tiene prioridad.
- Tiene dependencias resueltas o identificadas.
- Tiene contenido disponible o un plan para obtenerlo.
- Tiene contrato de arquitectura si toca datos, API o integración.
- Tiene diseño identificado si es UI.
- Tiene estrategia de release si cambia infraestructura.
- Es testeable.

### 12.13 Definition of Done (entrega)

- [ ] Requisitos Must con criterios de aceptación y prueba.
- [ ] Arquitectura y contratos implementados sin divergencias.
- [ ] Build, lint, typecheck y tests en verde.
- [ ] QA sin bloqueantes ni altos.
- [ ] Revisión sin bloqueantes ni majors.
- [ ] Responsive verificado.
- [ ] Accesibilidad básica verificada.
- [ ] Rendimiento dentro del presupuesto.
- [ ] SEO básico verificado.
- [ ] Sin secretos, errores de consola ni enlaces rotos.
- [ ] CI, contenedores y `.env.example` validados cuando apliquen.
- [ ] Smoke tests y plan de rollback documentados.
- [ ] Documentación de ejecución actualizada.
- [ ] Plan de despliegue y aprobación del usuario.

### 12.14 Puertas de calidad

| Puerta | Dueño | Criterio | Aprueba |
|---|---|---|---|
| G0 Requisitos | `producto` | Definition of Ready | `lead` / usuario |
| G1 Arquitectura | `arquitecto` | Contratos implementables y NFR cubiertos | `lead` / `revisor` |
| G2 Diseño | `diseno` | Handoff implementable | `lead` |
| G3 Implementación | `frontend` / `backend` | Build, lint, tipos, tests | `lead` |
| G4 QA | `qa` | Sin bloqueantes ni altos | `lead` |
| G5 Revisión | `revisor` | Sin bloqueantes ni majors | `lead` |
| G6 Release | `devops` + `qa` + `revisor` | Pipeline, smoke tests y rollback | `lead` / usuario |

---

## 13. Comunicación, handoff y escalado

### 13.1 Idioma y tono

- El equipo responde en español.
- Código, nombres de variables, archivos técnicos, ramas y commits van en inglés.
- Mensajes de UI y microcopy según el idioma del producto definido en requisitos.
- Tono claro, directo y sin condescendencia.
- Actualizaciones de progreso cortas: qué se hizo, qué sigue y qué se necesita.

### 13.2 El lead como interfaz

- El usuario habla principalmente con el lead.
- `producto` puede hablar directamente con el usuario durante `/requisitos`.
- Los demás especialistas no interrumpen al usuario; devuelven preguntas en su reporte.
- El lead consolida preguntas y decisiones.

### 13.3 Brief de delegación

Todo subagente recibe un brief completo porque empieza sin contexto:

```text
Objetivo:
Contexto del proyecto:
Alcance y límites:
Archivos o áreas relevantes:
Contrato de arquitectura, API o diseño (si aplica):
Criterios de aceptación:
Salida esperada:
```

Reglas:

- Incluir rutas y nombres exactos.
- Incluir criterios de aceptación verificables.
- Indicar qué no debe tocarse.
- No incluir secretos.
- Si hay dependencia entre dos agentes, acordar el contrato antes de lanzarlos.
- Ningún agente implementa datos, endpoints o UI que contradigan `docs/architecture/`.

### 13.4 Reporte de subagente

Todo especialista devuelve:

```text
Resumen:
Decisiones y supuestos:
Archivos creados/modificados:
Verificación (comandos y resultados):
Riesgos:
Preguntas para el lead:
Siguiente paso recomendado:
```

Reglas:

- Citar archivos y líneas cuando sea posible.
- Adjuntar evidencia, no solo afirmaciones.
- Declarar lo que no se pudo verificar.
- No aprobar el propio trabajo.

### 13.5 Escalado

| Situación | Escala a | Decisión |
|---|---|---|
| Conflicto técnico | `lead` + `arquitecto` + `revisor` | Arquitectura y mantenibilidad |
| Conflicto de contrato | `arquitecto` + `lead` | Contrato vinculante y migración |
| Conflicto de alcance | `producto` + `lead` + usuario | MVP y prioridades |
| Bloqueo de seguridad | `revisor` + `backend` + `devops` + `lead` | No se libera hasta resolver |
| Bloqueo de calidad | `qa` + `lead` | Corrección o renegociación |
| Fallo de infraestructura o pipeline | `devops` + `lead` | Corregir o posponer release |
| Cambio de stack | `arquitecto` + `lead` + usuario | Aprobación explícita |
| Acción destructiva o despliegue | `lead` + usuario | Confirmación explícita |
| Duda de contenido | `producto` + usuario | Contenido real o `[PENDIENTE]` |

### 13.6 Cuando un agente falla

1. El lead revisa el reporte y el diff.
2. Si falta contexto, reasigna con un brief más completo.
3. Si es un detalle pequeño, el lead puede corregirlo.
4. Si el problema es de alcance o arquitectura, vuelve al plan.
5. Si el problema se repite, se ajusta el prompt o el permiso del agente.

### 13.7 Reglas de convivencia

- No dos agentes editando la misma área a la vez.
- No se aprueba el propio trabajo.
- No se ocultan supuestos.
- No se cambia el alcance durante la implementación sin pasar por producto y lead.
- No se cambia un contrato sin pasar por arquitecto y lead.
- No se edita infraestructura, CI/CD o documentación controlada fuera de su dueño.
- No se incluyen secretos en prompts, documentos ni reportes.
- No se hacen acciones destructivas ni despliegues sin confirmación.

---

## 14. Alcance del equipo

### 14.1 En alcance

- Descubrimiento de producto y requisitos.
- Definición de alcance, MVP y prioridades.
- Arquitectura, stack, modelo de datos, contratos de API y ADRs.
- Diseño UX/UI, sistema de diseño y accesibilidad.
- Implementación frontend.
- Implementación backend cuando aporte valor.
- Integración frontend-backend según contratos.
- Infraestructura como código, contenedores, CI/CD, entornos y release.
- QA funcional, responsive, accesibilidad, rendimiento y SEO.
- Revisión de código, seguridad, configuración y arquitectura.
- Documentación técnica y de producto.
- Preparación de despliegue, smoke tests y rollback.
- Mejoras, rediseños, corrección de bugs y auditorías.

### 14.2 Fuera de alcance o requiere apoyo adicional

- Identidad de marca completa, ilustración, fotografía o video.
- Copywriting extenso y estrategia de contenidos a gran escala.
- Aplicaciones móviles nativas.
- Ciencia de datos, machine learning o blockchain.
- Operación 24/7, SRE o guardias de producción.
- Asesoría legal, fiscal o de cumplimiento.
- Campañas de marketing, publicidad pagada o SEO de contenidos a largo plazo.
- Mantenimiento continuo sin un nuevo encargo.

### 14.3 Supuestos

- El usuario proporciona contenido, activos y acceso a las cuentas necesarias.
- El repositorio es la fuente de verdad.
- El proyecto es web o puede resolverse con tecnologías web.
- OpenCode V2 está disponible.
- El modelo de la sesión es suficiente; se puede cambiar si hace falta.
- El usuario aprueba el alcance, el release y las acciones sensibles.
- Existe acceso al proveedor de hosting o a la cuenta de despliegue cuando se vaya a publicar.

### 14.4 Cobertura de DevOps

El equipo sí tiene un especialista dedicado: `devops`. La responsabilidad se reparte así:

- `devops`: infraestructura como código, contenedores, CI/CD, entornos, healthchecks, `.env.example`, release y rollback.
- `backend`: define requisitos operativos (variables, health checks, migraciones) y no edita pipelines ni infraestructura.
- `lead`: aprueba y ejecuta el despliegue, verifica el checklist y confirma con el usuario.
- `qa`: ejecuta smoke tests en staging y verifica el artefacto construido.
- `revisor`: audita configuración, permisos, secretos y riesgos de cadena de suministro.

Si el proyecto necesita SRE, guardias 24/7 o multi-región avanzada, se recomienda apoyo humano especializado.

---

## 15. Métricas de éxito

| Dimensión | Métrica | Objetivo | Dueño |
|---|---|---|---|
| Producto | Criterios Must cumplidos | 100 % | `producto` / `lead` |
| Producto | Aprobación del usuario | Explícita | `lead` |
| Calidad | Bloqueantes y altos en entrega | 0 | `qa` |
| Calidad | Bloqueantes y majors en revisión | 0 | `revisor` |
| Calidad | Build, lint, tipos y tests | En verde | `frontend` / `backend` |
| Arquitectura | Contratos implementados sin divergencias | 100 % | `arquitecto` / `revisor` |
| Release | Pipeline y build de contenedor | En verde | `devops` |
| Release | Smoke tests y rollback documentados | Sí | `devops` / `qa` |
| Accesibilidad | Problemas críticos de axe | 0 | `qa` |
| Accesibilidad | Flujos principales por teclado | Completos | `qa` |
| Rendimiento | Core Web Vitals | Dentro del presupuesto | `frontend` / `qa` |
| SEO | Metadatos, sitemap y enlaces rotos | Completos / 0 rotos | `frontend` / `qa` |
| Proceso | Requisitos Must con prueba | 100 % | `producto` / `qa` |
| Proceso | Cobertura de rutas críticas | 100 % | `qa` |
| Proceso | Revisión independiente antes de entrega | Sí | `lead` |
| Documentación | README y ejecución actualizados | Sí | `lead` |

---

## 16. Cómo empezar

### Ruta completa recomendada

1. **Requisitos**

   ```text
   /requisitos Quiero un portafolio para mostrar mis proyectos de desarrollo web
   ```

   `producto` revisará el repositorio y hará rondas de máximo 5 preguntas. Al terminar, revisa `docs/requirements/`.

2. **Arquitectura**

   ```text
   /arquitectura Stack, modelo de datos y contratos del portafolio
   ```

   `lead` delegará en `arquitecto` para producir `docs/architecture/`. Revisa contratos, modelo y ADRs antes de implementar.

3. **Ejecución**

   ```text
   /equipo
   ```

   `lead` leerá requisitos y arquitectura, propondrá un plan y pedirá aprobación si el cambio es grande.

4. **Aprobación**

   Revisa alcance, stack, contratos, fases y criterios. Ajusta lo que no te convenza.

5. **Delegación**

   El lead lanzará `diseno` y `backend` tras la arquitectura; `frontend` cuando el diseño esté listo; después `qa` y `revisor`; finalmente `devops` para preparar el release. Tú solo intervienes cuando haya una decisión o un bloqueo.

6. **Release**

   ```text
   /release
   ```

   `devops`, `qa` y `revisor` validan el checklist de producción. Revisa el informe y el plan de rollback.

7. **Entrega**

   Revisa el informe final, las evidencias y el plan de despliegue. El push o deploy requiere tu confirmación.

### Ruta directa

Si ya tienes requisitos claros:

```text
/equipo Quiero una landing page con mis proyectos, sobre mí y contacto
```

El lead decidirá si necesita una entrevista completa, encargará la arquitectura a `arquitecto` y formalizará el brief con `producto`. Para una funcionalidad aislada, usa `/feature`.

### Ruta de aprendizaje

```text
/agents → mentor
```

Úsala cuando quieras entender el código o practicar sin que el equipo modifique el proyecto.

### Qué esperar de cada fase

| Fase | Qué recibes |
|---|---|
| Requisitos | Documentos con visión, alcance, historias y criterios |
| Arquitectura | Stack, modelo de datos, contratos y ADRs |
| Plan | Fases, riesgos y aprobaciones |
| Diseño | Dirección visual, tokens y especificaciones |
| Implementación | Código, tests y reporte de verificación |
| QA | Matriz de pruebas, hallazgos y veredicto |
| Revisión | Hallazgos de código, configuración y veredicto |
| Release | Infraestructura, pipeline, smoke tests y rollback |
| Cierre | Informe, checklist y plan de despliegue |

---

## 17. Mantenimiento y extensión

### 17.1 Añadir un agente

1. Crear `.opencode/agents/<id>.md`.
2. Añadir frontmatter: `description`, `mode`, `color`, `permissions`.
3. Escribir el system prompt en el cuerpo.
4. Añadir el ID a la lista de subagentes permitidos en `lead.md` si debe participar.
5. Actualizar la lista de equipo en `lead.md`, `AGENTS.md` y este documento.
6. Definir si escribe documentación controlada y en qué carpeta.
7. Probar con una tarea pequeña, incluida la denegación de rutas que no le correspondan.

### 17.2 Cambiar permisos

- Editar la lista `permissions` del agente.
- Recordar que gana la última regla que coincida.
- Poner reglas amplias primero y excepciones después.
- Verificar que las rutas sean correctas.
- Probar que el agente sigue pudiendo hacer su trabajo.

### 17.3 Cambiar el modelo

```yaml
model: proveedor/modelo#variante
```

- Si se omite, el agente hereda el modelo de la sesión.
- Un modelo más potente en `lead` y `revisor` suele mejorar la calidad.
- Un modelo más rápido en tareas mecánicas reduce coste.

### 17.4 Añadir un comando

1. Crear `.opencode/commands/<nombre>.md`.
2. Añadir frontmatter con `description` y, si aplica, `agent`.
3. Usar `$ARGUMENTS` o `$1`, `$2` en el cuerpo.
4. Probar el comando en una sesión nueva.

### 17.5 Mantener la documentación

- Actualizar `docs/EQUIPO.md` cuando cambie un rol, permiso, flujo o comando.
- Actualizar `AGENTS.md` cuando cambie la lista de roles, comandos, carpetas protegidas o reglas globales.
- Mantener la fuente de verdad en `.opencode/`.
- Versionar los cambios en Git.
- No incluir secretos en la documentación.
- Revisar que los ejemplos de comandos sigan siendo válidos.

### 17.6 Checklist de cambio de equipo

- [ ] Archivo del agente creado o actualizado.
- [ ] Frontmatter válido.
- [ ] Permisos coherentes con el rol y probados.
- [ ] Lead actualizado si aplica.
- [ ] `AGENTS.md` actualizado si cambia el equipo o las carpetas.
- [ ] Comando actualizado si aplica.
- [ ] Documentación actualizada.
- [ ] Prueba pequeña realizada.
- [ ] Sin secretos en prompts ni documentos.

---

## 18. Limitaciones y supuestos

- **Contexto fresco:** los subagentes no recuerdan la conversación; el brief debe ser completo.
- **Trabajo en segundo plano:** los especialistas no pueden mantener una conversación fluida con el usuario; devuelven preguntas al lead.
- **Entrevista:** solo `producto` puede entrevistar directamente al usuario, y está pensado para usarse mediante `/requisitos` o selección directa.
- **Herramientas:** la disponibilidad de navegador, Playwright, Lighthouse u otras depende del entorno.
- **Modelo:** la calidad final depende del modelo de la sesión; no hay modelo fijado por rol.
- **Permisos:** son guardarraíles, no un sandbox de seguridad. El shell tiene el poder del usuario del sistema.
- **Alcance:** el equipo está optimizado para productos web y portafolios; proyectos de otra naturaleza pueden requerir roles adicionales.
- **Arquitectura:** los contratos son vinculantes, pero el arquitecto no ejecuta código; la implementación puede revelar ajustes que obliguen a actualizar `docs/architecture/`.
- **DevOps:** prepara y valida infraestructura, pero no despliega en producción; el despliegue real lo confirma y ejecuta el lead con el usuario.
- **Infraestructura:** la disponibilidad de Docker, CI, staging o proveedor cloud depende del entorno y de las cuentas del usuario.
- **Roles no dedicados:** contenido, seguridad avanzada, datos y SRE tienen cobertura parcial, no un especialista exclusivo.
- **Aprobación humana:** el usuario sigue siendo responsable de las decisiones de negocio, contenido, release y producción.
- **Documentación viva:** este documento debe actualizarse cuando cambie la configuración.

---

## 19. Glosario

| Término | Significado |
|---|---|
| **Agente primario** | Agente que puede seleccionarse como principal de una sesión |
| **Subagente** | Agente lanzado por otro agente en una sesión hija |
| **Modo `all`** | Agente que puede usarse como primario o subagente |
| **Brief** | Instrucción completa que el lead envía a un subagente |
| **Handoff** | Transferencia de trabajo y contexto entre roles |
| **Gate** | Puerta de calidad que debe aprobarse antes de avanzar |
| **DoR** | Definition of Ready: requisito listo para implementar |
| **DoD** | Definition of Done: entrega realmente terminada |
| **RACI** | Matriz de responsabilidades: Responsible, Accountable, Consulted, Informed |
| **MoSCoW** | Priorización Must, Should, Could, Won't |
| **INVEST** | Criterios para buenas historias de usuario |
| **Gherkin** | Formato Given/When/Then para criterios de aceptación |
| **WCAG 2.2 AA** | Estándar de accesibilidad web |
| **Core Web Vitals** | Métricas de experiencia de carga e interacción |
| **OWASP Top 10** | Riesgos de seguridad web más comunes |
| **YAGNI** | "You Aren't Gonna Need It": no construir lo innecesario |
| **MVP** | Producto mínimo viable |
| **NFR** | Requisito no funcional |
| **Trazabilidad** | Relación entre requisito, diseño, implementación y prueba |
| **Contrato** | Especificación vinculante de API, datos o tipos que frontend y backend deben respetar |
| **ADR** | Architecture Decision Record: registro de una decisión de arquitectura |
| **OpenAPI** | Especificación estándar para describir APIs HTTP |
| **CI/CD** | Integración y entrega/despliegue continuo |
| **IaC** | Infraestructura como código |
| **Smoke test** | Prueba rápida de que lo esencial funciona tras un despliegue |
| **Rollback** | Procedimiento para volver a una versión anterior segura |
| **Staging** | Entorno previo a producción con configuración similar |
| **Release** | Versión preparada, verificada y lista para desplegar |
| **Blocker** | Defecto que impide entregar |
| **Major** | Riesgo alto o requisito importante incumplido |
| **Minor** | Mejora real no urgente |
| **Nit** | Detalle de estilo o consistencia |

---

## 20. Registro de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| 1.0 | 12 de diciembre de 2026 | Creación del equipo: `lead`, `producto`, `diseno`, `frontend`, `backend`, `qa`, `revisor` y `mentor`; comandos `/equipo` y `/requisitos`; documentación maestra |
| 2.0 | 13 de diciembre de 2026 | Se añaden `arquitecto` y `devops`; contratos obligatorios en `docs/architecture/`; fase 3 de arquitectura y fase 8.5 de release; comandos `/arquitectura`, `/feature` y `/release`; `AGENTS.md` raíz; gates G0-G6; permisos de frontend/backend endurecidos y DevOps dedicado |

---

## 21. Anexo: plantillas

### 21.1 Brief de delegación

```text
Objetivo:
Contexto del proyecto:
Alcance y límites:
Archivos o áreas relevantes:
Contrato de arquitectura, API o diseño (si aplica):
Criterios de aceptación:
Salida esperada:
```

### 21.2 Reporte de subagente

```text
Resumen:
Decisiones y supuestos:
Archivos creados/modificados:
Verificación (comandos y resultados):
Riesgos:
Preguntas para el lead:
Siguiente paso recomendado:
```

### 21.3 Historia de usuario

```markdown
### US-001 — Título de la historia

**Como** [usuario]
**Quiero** [capacidad]
**Para** [beneficio]

**Prioridad:** Must
**Estimación:** [talla del equipo]

**Criterios de aceptación**

- **AC-001-01**
  - **Given** [contexto]
  - **When** [acción]
  - **Then** [resultado observable]

**Requisitos no funcionales**

- Accesibilidad:
- Rendimiento:
- Seguridad:
- SEO:

**Dependencias**

- ...

**Notas de diseño**

- ...
```

### 21.4 Bug report

```markdown
### BUG-001 — Título

**Severidad:** Blocker / High / Medium / Low
**Entorno:** viewport, navegador, ruta
**Pasos:**
1. ...
2. ...

**Esperado:**
**Actual:**
**Evidencia:** comando, captura, consola o enlace
**Archivo sospechoso:**
**Criterio de aceptación afectado:**
```

### 21.5 Decisión de arquitectura (ADR)

```markdown
### ADR-001 — Título

**Estado:** propuesto / aceptado / reemplazado
**Fecha:**
**Contexto:**
**Decisión:**
**Alternativas consideradas:**
**Consecuencias:**
**Requisitos relacionados:**
```

### 21.6 Checklist de release

- [ ] Requisitos Must aprobados y trazados.
- [ ] Arquitectura y contratos implementados sin divergencias.
- [ ] Build, lint, typecheck y tests en verde.
- [ ] QA sin bloqueantes ni altos.
- [ ] Revisión sin bloqueantes ni majors.
- [ ] Responsive y accesibilidad verificados.
- [ ] Rendimiento dentro del presupuesto.
- [ ] SEO y metadatos verificados.
- [ ] Sin secretos ni errores de consola.
- [ ] Contenedores, CI y `.env.example` validados.
- [ ] Smoke tests ejecutados en staging cuando exista.
- [ ] Backups y plan de rollback documentados.
- [ ] Documentación de ejecución actualizada.
- [ ] Aprobación explícita del usuario.

---

**Fin del documento.**
