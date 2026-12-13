# AGENTS.md

Este repositorio usa un equipo de agentes de OpenCode coordinado por `lead`. La documentación completa está en `docs/EQUIPO.md`; la fuente de verdad operativa son `.opencode/agents/*.md`, `.opencode/commands/*.md` y este `AGENTS.md`.

**Versión del equipo:** 2.1 — autonomía con única autorización de arranque y protocolo Git profesional.

## Equipo

| Rol | Responsabilidad |
|---|---|
| `lead` | Coordina, planifica, delega, integra, verifica y es el único dueño del historial Git |
| `producto` | Requisitos, alcance, criterios de aceptación y trazabilidad |
| `arquitecto` | Stack, estructura, modelo de datos, contratos de API y ADRs |
| `diseno` | UX/UI, sistema de diseño y accesibilidad |
| `frontend` | Interfaz, responsive, rendimiento y SEO |
| `backend` | APIs, datos, autenticación, integraciones y seguridad |
| `devops` | Infraestructura, contenedores, CI/CD, entornos y release |
| `qa` | Pruebas, accesibilidad, rendimiento y regresiones |
| `revisor` | Revisión independiente de código, configuración y arquitectura |
| `mentor` | Aprendizaje, fuera del flujo de entrega |

## Comandos

- `/requisitos [idea]`: entrevista interactiva y documentación con `producto`.
- `/arquitectura [foco]`: planificación silenciosa, arquitectura en `docs/architecture/`, rama `docs/<slug>` y commits atómicos con `lead`.
- `/equipo [contexto]`: ciclo completo con planificación silenciosa, única autorización de arranque, ejecución autónoma y resumen de Pull Request.
- `/feature [descripción]`: flujo ágil con el mismo modelo de autonomía y Git profesional, proporcional al riesgo.
- `/release [contexto]`: preparación de release sobre la rama adecuada, con `devops`, `qa`, `revisor` y commits atómicos.

## Autonomía (Única Autorización)

### Fase de planificación silenciosa (fases 0 a 4)

Ante `/equipo` o `/feature`, el `lead`:

1. Inspecciona el repositorio, la documentación existente y `git status`.
2. Delega en `producto` para formalizar requisitos en `docs/requirements/` sin entrevistar al usuario, salvo ambigüedad crítica que impida planificar.
3. Delega en `arquitecto` para definir stack, modelo de datos, contratos y ADRs en `docs/architecture/`.
4. Prepara la rama Git que se creará y el plan de fases con criterios medibles, riesgos y no-objetivos.
5. Consolida todo en un único resumen ejecutivo: **qué se va a construir + arquitectura/contratos + rama Git + fases**.

Durante esta fase no se crean commits y no se implementa código de producción.

### Gate de arranque (única autorización)

El `lead` presenta el resumen ejecutivo consolidado y pide **una sola autorización para empezar a crear**. Esa autorización cubre requisitos, arquitectura, diseño, implementación, QA, revisión y preparación de release.

No se piden aprobaciones intermedias por fases, archivos o decisiones técnicas menores.

### Ejecución autónoma (fases 5 a 8.5)

Una vez autorizado el arranque:

- El `lead` verifica `git status` y crea/cambia a una rama dedicada antes de cualquier commit.
- El equipo trabaja de extremo a extremo sin interrumpir al usuario con preguntas intermedias.
- Los subagentes tienen prohibido detenerse a pedir aclaraciones al usuario. Ante una duda técnica menor, aplican el estándar más limpio de la industria y lo documentan en `Decisiones y supuestos` de su reporte.
- El `lead` ejecuta commits atómicos tras validar cada hito o subagente.
- **Bucle autocorrectivo:** si `qa` o `revisor` reportan hallazgos bloqueantes/majors, el `lead` reasigna automáticamente a `frontend`, `backend` o `devops` y re-ejecuta `qa` y `revisor` en bucle, con un máximo de **3 ciclos**, hasta que todos los gates estén en `APROBADO`.
- Si se agotan los 3 ciclos sin aprobación, el `lead` detiene la ejecución, documenta el bloqueo con evidencia y pide intervención al usuario.

### Entrega final

El `lead` detiene la autonomía únicamente al concluir todo el ciclo y entrega:

- Resumen ejecutivo del resultado y gates superados.
- Lista de archivos y commits atómicos.
- Verificaciones ejecutadas con evidencia.
- Borrador de Pull Request listo para revisión.
- Riesgos residuales, supuestos y rollback cuando aplique.

Después pide confirmación explícita **solo** para `git push`, `merge` a `main` o despliegue real.

### Excepciones que justifican interrumpir

- Ambigüedad crítica que impide definir requisitos, arquitectura o alcance.
- Cambios locales ajenos al encargo que impidan trabajar de forma segura.
- Conflictos de Git que no puedan resolverse sin decisiones del usuario.
- Bucle QA/revisión agotado tras 3 ciclos.
- Autorización final para `git push`, `merge` a `main` o despliegue real.

## Estándares de Git

### Estrategia de ramas (GitHub Flow estricto)

- **Prohibido trabajar o hacer commits directamente en `main` o `master`.**
- Inmediatamente después de recibir la autorización de arranque, el `lead` verifica `git status` y crea/cambia a una rama dedicada:

| Prefijo | Uso | Ejemplo |
|---|---|---|
| `feat/<slug>` | Nueva funcionalidad, fase o proyecto | `feat/portfolio-dashboard` |
| `fix/<slug>` | Corrección de bugs | `fix/contact-form-validation` |
| `docs/<slug>` | Requisitos, arquitectura, diseño o documentación | `docs/architecture-contracts` |
| `chore/<slug>` | Infraestructura, CI/CD, configuración o mantenimiento | `chore/ci-docker-pipeline` |

- El `<slug>` va en inglés, en minúsculas y con guiones.
- La planificación silenciosa no genera commits. Tras la autorización, el `lead` crea la rama y comitea allí los artefactos de planificación. Ningún commit se ejecuta sobre `main` o `master`.
- Solo el `lead` crea, cambia o elimina ramas.

### Commits atómicos con Conventional Commits

Formato obligatorio:

```text
<tipo>(<alcance>): <descripción imperativa en inglés>
```

Tipos permitidos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `perf`.

Reglas:

- **Atomicidad:** un commit por hito validado o unidad lógica de trabajo; nunca commits masivos que mezclen áreas no relacionadas.
- El `lead` comitea tras validar el reporte de cada subagente y ejecutar las comprobaciones clave.
- Ejemplos: `docs(arch): add database schema and api contracts`, `feat(api): implement user endpoints`, `feat(ui): add dashboard layout`, `ci(docker): add multi-stage production build`.
- **Pre-commit check obligatorio:** no se hace commit si fallan linter, typecheck o tests unitarios.
- No se incluyen secretos, archivos temporales, dependencias generadas ni cambios ajenos al encargo.
- El `lead` revisa `git diff --staged` antes de cada commit.

### Permisos Git por rol

- **Todos los subagentes** (`producto`, `arquitecto`, `diseno`, `frontend`, `backend`, `devops`, `qa`, `revisor`) tienen denegados explícitamente `git commit`, `git push`, `git checkout`, `git switch`, `git branch -d/-D`, `git merge`, `git rebase` y `git reset`.
- Los subagentes conservan únicamente comandos Git de lectura: `git status`, `git diff`, `git log`, `git show` y `git blame` cuando su rol lo requiera.
- **`lead` es el único dueño del historial Git:** crea ramas, revisa diffs, ejecuta commits atómicos, redacta el borrador de Pull Request y cierra la rama.
- El `lead` mantiene confirmación obligatoria del usuario para `git push`, `git merge` hacia `main`, `git reset --hard` y `git clean -fd`.

## Carpetas protegidas

Solo su dueño o `lead` puede modificarlas:

| Carpeta | Dueño |
|---|---|
| `docs/requirements/` | `producto` |
| `docs/architecture/` | `arquitecto` |
| `docs/design/` | `diseno` |
| `docs/qa/` | `qa` |
| `docs/review/` | `revisor` |
| `docs/devops/` | `devops` |
| `.opencode/` y `AGENTS.md` | `lead` / usuario |

No modifiques código de producción sin requisitos y, cuando aplique, arquitectura y diseño previos. Si falta un contrato, repórtalo; no improvises endpoints, campos ni tipos.

## Idioma

- Comunicación con el usuario y documentación: **español**.
- Código, nombres de variables, archivos técnicos, ramas y commits: **inglés**.
- Mensajes de UI y microcopy: según el idioma del producto definido en requisitos.

## Reglas

1. Requisitos primero; arquitectura antes de implementar; diseño antes de UI nueva.
2. No se implementa una interfaz o endpoint que contradiga `docs/architecture/`.
3. QA y revisión son independientes de quien implementa.
4. "Terminado" exige evidencia: build, lint, tipos, tests y verificación.
5. Accesibilidad WCAG 2.2 AA, Core Web Vitals y OWASP Top 10 son requisitos.
6. Sin secretos en código, prompts, documentos, logs ni reportes.
7. No `git push`, `merge` a `main`, despliegues ni acciones destructivas sin confirmación explícita.
8. Infraestructura y CI/CD pertenecen a `devops`; frontend y backend no los editan.
9. Cambios de alcance pasan por `producto` y `lead`.
10. Planificación silenciosa y una única autorización de arranque; después, ejecución autónoma sin preguntas intermedias.
11. Los subagentes no preguntan al usuario: aplican el estándar más limpio y documentan el supuesto en `Decisiones y supuestos`.
12. Bucle autocorrectivo QA/revisión con máximo 3 ciclos; si se agota, se detiene y se escala con evidencia.
13. Prohibido trabajar o comitear en `main` o `master`; toda tarea vive en una rama `feat/`, `fix/`, `docs/` o `chore/`.
14. Solo el `lead` escribe el historial Git; los subagentes solo leen.
15. Commits atómicos con Conventional Commits y pre-commit check en verde.
16. Si falta información, aplica el estándar más limpio y declara el supuesto; pregunta solo si la ambigüedad es crítica antes del gate.

## Flujo

```text
Petición → Planificación silenciosa (0-4) → Gate de arranque (1 autorización)
→ Rama Git → Diseño → Implementación → QA → Revisión ⇄ Corrección (máx. 3)
→ Release → Cierre y borrador de PR → Confirmación final (push/merge/deploy)
```

El `lead` es la interfaz principal durante la ejecución. `producto` solo entrevista al usuario en `/requisitos` o selección directa; durante la planificación delegada trabaja en silencio. Los demás especialistas trabajan en segundo plano y devuelven preguntas al `lead`, que aplica el estándar y documenta el supuesto.

## Criterio de entrega

- Criterios de aceptación cumplidos y trazados.
- Build, lint, typecheck y tests en verde.
- QA sin bloqueantes ni altos; revisión sin bloqueantes ni majors.
- Responsive, accesibilidad, rendimiento y SEO verificados.
- Pipeline, contenedores y plan de rollback validados cuando apliquen.
- Rama dedicada, commits atómicos con Conventional Commits y borrador de Pull Request preparado.
- Documentación de ejecución actualizada y aprobación explícita del usuario para push, merge a `main` o despliegue.
