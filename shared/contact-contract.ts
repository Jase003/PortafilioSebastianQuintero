/**
 * Contract of the contact form (executable source of truth).
 *
 * Mirrors `docs/architecture/03-contratos-api.md` (sections 4, 5 and 10).
 * Isomorphic on purpose: no `node:*` imports, no DOM access. It is consumed by
 * the browser (validation as a hint) and by the API (validation as authority).
 *
 * Changing a limit, an enum or an error code requires updating this file, the
 * architecture document and `contract.limits.test.ts` in the same change.
 */
import { z } from 'zod'

/** Limits enforced on both sides. Frozen by `contract.limits.test.ts`. */
export const CONTACT_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  serviceId: { max: 64 },
  message: { min: 20, max: 2000 },
  bodyBytes: 16 * 1024,
  idempotencyKey: { min: 8, max: 64 },
  minFormElapsedMs: 2500,
} as const

/** Honeypot field length accepted before the submission is discarded. */
export const WEBSITE_MAX_LENGTH = 100

/** Inclusive bounds of the antispam elapsed-time signal. */
export const FORM_ELAPSED_MS = { min: 0, max: 86_400_000 } as const

export const CONTACT_REASONS = ['job', 'freelance', 'other'] as const
export type ContactReason = (typeof CONTACT_REASONS)[number]

export const SERVICE_ID_PATTERN = '^[a-z0-9][a-z0-9-]{0,63}$'
export const POLICY_VERSION_PATTERN = '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
export const IDEMPOTENCY_KEY_PATTERN = '^[A-Za-z0-9_-]{8,64}$'
export const EMAIL_PATTERN = '^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$'
export const NAME_FORBIDDEN_CHARS_PATTERN = '^[^<>]+$'

const SERVICE_ID_RE = new RegExp(SERVICE_ID_PATTERN)
const POLICY_VERSION_RE = new RegExp(POLICY_VERSION_PATTERN)
const EMAIL_RE = new RegExp(EMAIL_PATTERN)
const NAME_CHARS_RE = new RegExp(NAME_FORBIDDEN_CHARS_PATTERN)

/** Fields that can carry a validation issue (mirrors `FieldIssue.field`). */
export const CONTACT_FIELDS = [
  'name',
  'email',
  'reason',
  'serviceId',
  'message',
  'consent',
  'policyVersion',
  'body',
] as const
export type ContactField = (typeof CONTACT_FIELDS)[number]

/** Stable error codes of the API catalog (they are never translated). */
export const API_ERROR_CODES = [
  'malformed_body',
  'forbidden_origin',
  'method_not_allowed',
  'not_found',
  'payload_too_large',
  'unsupported_media_type',
  'validation_error',
  'consent_required',
  'rate_limited',
  'internal_error',
  'service_unavailable',
  'unauthorized',
] as const
export type ApiErrorCode = (typeof API_ERROR_CODES)[number]

/** Stable per-field error codes (`fields[].code`). */
export const FIELD_ERROR_CODES = [
  'required',
  'too_short',
  'too_long',
  'invalid_format',
  'invalid_value',
  'invalid_characters',
  'consent_required',
] as const
export type FieldErrorCode = (typeof FIELD_ERROR_CODES)[number]

/** Default `es-CO` messages of the error catalog (presentation only). */
export const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  malformed_body: 'No pudimos leer el formulario. Recarga la página e inténtalo de nuevo.',
  forbidden_origin: 'Esta petición no está permitida.',
  method_not_allowed: 'Método no permitido.',
  not_found: 'Recurso no encontrado.',
  payload_too_large: 'El contenido enviado es demasiado grande.',
  unsupported_media_type: 'Formato de contenido no soportado.',
  validation_error: 'Revisa los campos marcados.',
  consent_required: 'Necesitamos tu consentimiento para tratar los datos del formulario.',
  rate_limited: 'Espera un momento antes de volver a enviar.',
  internal_error: 'Algo falló en nuestro lado. Escríbenos por correo.',
  service_unavailable: 'El formulario no está disponible ahora mismo. Escríbenos por correo.',
  unauthorized: 'No autorizado.',
}

/** Generic `es-CO` messages per field code. */
export const FIELD_ERROR_MESSAGES: Record<FieldErrorCode, string> = {
  required: 'Este campo es obligatorio.',
  too_short: 'El valor es demasiado corto.',
  too_long: 'El valor es demasiado largo.',
  invalid_format: 'El formato no es válido.',
  invalid_value: 'El valor no es válido.',
  invalid_characters: 'El valor contiene caracteres no permitidos.',
  consent_required: 'Marca la casilla para continuar.',
}

const SPECIFIC_FIELD_MESSAGES = new Map<string, string>([
  [`name:too_short`, `El nombre debe tener al menos ${CONTACT_LIMITS.name.min} caracteres.`],
  [`name:too_long`, `El nombre no puede superar los ${CONTACT_LIMITS.name.max} caracteres.`],
  [`name:invalid_characters`, 'El nombre no puede contener los símbolos < ni >.'],
  [`email:invalid_format`, 'El correo no tiene un formato válido.'],
  [`email:too_long`, `El correo no puede superar los ${CONTACT_LIMITS.email.max} caracteres.`],
  [`reason:invalid_value`, 'Selecciona un motivo válido.'],
  [`serviceId:invalid_format`, 'El servicio seleccionado no es válido.'],
  [`serviceId:too_long`, 'El servicio seleccionado no es válido.'],
  [`message:too_short`, `El mensaje debe tener al menos ${CONTACT_LIMITS.message.min} caracteres.`],
  [`message:too_long`, `El mensaje no puede superar los ${CONTACT_LIMITS.message.max} caracteres.`],
  [`consent:consent_required`, 'Marca la casilla para continuar.'],
  [`policyVersion:invalid_format`, 'La versión de la política no es válida.'],
])

/** Resolves the default message of a field issue (frontend may override by `code`). */
export function fieldErrorMessage(field: ContactField, code: FieldErrorCode): string {
  return SPECIFIC_FIELD_MESSAGES.get(`${field}:${code}`) ?? FIELD_ERROR_MESSAGES[code]
}

/** Body of `POST /api/contact`. Strict: unknown keys are rejected. */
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

/** Data returned on a successful (or silently discarded) submission. */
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
