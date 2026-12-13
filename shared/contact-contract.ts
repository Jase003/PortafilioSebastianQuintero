/**
 * Esquemas del contrato de contacto (fuente ejecutable).
 *
 * Espejo de `docs/architecture/03-contratos-api.md` (§4, §5 y §10). Las
 * constantes y los tipos sin dependencias viven en `contact-constants.ts` para
 * que el navegador no cargue `zod` en el bundle inicial.
 *
 * Cambiar un límite, enum o código obliga a actualizar ambos archivos, el
 * documento de arquitectura y `contract.limits.test.ts`.
 */
import { z } from 'zod'
import {
  API_ERROR_CODES,
  CONTACT_FIELDS,
  CONTACT_REASONS,
  EMAIL_PATTERN,
  FIELD_ERROR_CODES,
  FORM_ELAPSED_MS,
  NAME_FORBIDDEN_CHARS_PATTERN,
  POLICY_VERSION_PATTERN,
  SERVICE_ID_PATTERN,
  WEBSITE_MAX_LENGTH,
} from './contact-constants'

export * from './contact-constants'

const SERVICE_ID_RE = new RegExp(SERVICE_ID_PATTERN)
const POLICY_VERSION_RE = new RegExp(POLICY_VERSION_PATTERN)
const EMAIL_RE = new RegExp(EMAIL_PATTERN)
const NAME_CHARS_RE = new RegExp(NAME_FORBIDDEN_CHARS_PATTERN)

/** Cuerpo de `POST /api/contact`. Estricto: las claves desconocidas se rechazan. */
export const ContactRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(80).regex(NAME_CHARS_RE),
    email: z.string().trim().max(254).regex(EMAIL_RE),
    reason: z.enum(CONTACT_REASONS),
    serviceId: z.string().regex(SERVICE_ID_RE).max(64).nullish(),
    message: z.string().trim().min(20).max(2000),
    consent: z.literal(true),
    policyVersion: z.string().regex(POLICY_VERSION_RE),
    website: z.string().max(WEBSITE_MAX_LENGTH).optional(), // honeypot
    formElapsedMs: z.number().int().min(FORM_ELAPSED_MS.min).max(FORM_ELAPSED_MS.max).optional(),
  })
  .strict()

export type ContactRequest = z.infer<typeof ContactRequestSchema>

/** Datos devueltos en un envío correcto (o descartado en silencio). */
export const ContactResponseDataSchema = z.object({
  submissionId: z.uuid(),
  receivedAt: z.iso.datetime(),
  duplicate: z.boolean(),
})

export const ContactSuccessSchema = z.object({
  ok: z.literal(true),
  data: ContactResponseDataSchema,
})

export const ContactFieldSchema = z.enum(CONTACT_FIELDS)
export const FieldErrorCodeSchema = z.enum(FIELD_ERROR_CODES)

export const FieldIssueSchema = z.object({
  field: ContactFieldSchema,
  code: FieldErrorCodeSchema,
  message: z.string(),
})

export const ApiErrorCodeSchema = z.enum(API_ERROR_CODES)

export const ApiFailureSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: ApiErrorCodeSchema,
    message: z.string(),
    requestId: z.uuid(),
    retryAfterSeconds: z.number().int().min(1).optional(),
    fields: z.array(FieldIssueSchema).optional(),
  }),
})

export const HealthDataSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  db: z.enum(['up', 'down']),
  email: z.enum(['configured', 'missing']),
  version: z.string(),
  checkedAt: z.iso.datetime(),
})

export const HealthSuccessSchema = z.object({
  ok: z.literal(true),
  data: HealthDataSchema,
})

export const MaintenanceDataSchema = z.object({
  purgedMessages: z.number().int().min(0),
  purgedThrottle: z.number().int().min(0),
  notificationsRetried: z.number().int().min(0),
  notificationsFailed: z.number().int().min(0),
})

export const MaintenanceSuccessSchema = z.object({
  ok: z.literal(true),
  data: MaintenanceDataSchema,
})
