# Arquitectura

Esta carpeta la mantiene el agente `arquitecto` a partir de `docs/requirements/`.

## Artefactos

| Archivo | Contenido |
|---|---|
| `01-stack.md` | Stack, estructura de carpetas, entornos, flujo de build, artefacto desplegable, límites de Hostinger, presupuesto de rendimiento y riesgos |
| `02-modelo-datos.md` | Modelo del formulario (PostgreSQL/Neon, migraciones, índices, retención y minimización) y modelo de contenido tipado |
| `03-contratos-api.md` | Contrato del API (`/api/contact`, `/api/health`, cron), errores, CORS, antispam, OpenAPI 3.1 y tipos compartidos |
| `04-adrs.md` | Decisiones de arquitectura con contexto, alternativas, consecuencias y requisitos relacionados |
| `05-plan-implementacion.md` | Hitos de construcción, rutas/componentes por hito, mapeo a US-01…US-12 y trazabilidad REQ → implementación |

## Reglas de uso

- Los contratos de `03-contratos-api.md`, el modelo de `02-modelo-datos.md` y los límites de `01-stack.md` son **vinculantes** para `frontend`, `backend`, `qa` y `devops`.
- La fuente de verdad **ejecutable** del contrato es `shared/contact-contract.ts`; la documentación es su espejo normativo. Un cambio exige actualizar ambos en el mismo commit.
- Cualquier cambio de alcance pasa por `producto`; cualquier cambio de contrato pasa por `arquitecto` y el `lead`.
- Estos documentos no contienen secretos ni valores reales: usan `[DOMINIO]`, `[SECRETO]`, `[PENDIENTE]` y `[USUARIO]` como marcadores.
