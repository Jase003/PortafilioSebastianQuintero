/**
 * Constantes del contrato de contacto, sin dependencias.
 *
 * Este módulo lo importa también el navegador: no debe arrastrar `zod` al
 * bundle inicial. Los esquemas viven en `contact-contract.ts`.
 *
 * Cambiar un límite, enum o código obliga a actualizar este archivo, el
 * documento `docs/architecture/03-contratos-api.md` y `contract.limits.test.ts`.
 */

/** Límites aplicados en ambos lados. Congelados por `contract.limits.test.ts`. */
export const CONTACT_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  serviceId: { max: 64 },
  message: { min: 20, max: 2000 },
  bodyBytes: 16 * 1024,
  idempotencyKey: { min: 8, max: 64 },
  minFormElapsedMs: 2500,
} as const

/** Longitud máxima aceptada del honeypot antes de descartar el envío. */
export const WEBSITE_MAX_LENGTH = 100

/** Límites inclusivos de la señal antispam de tiempo. */
export const FORM_ELAPSED_MS = { min: 0, max: 86_400_000 } as const

export const CONTACT_REASONS = ['job', 'freelance', 'other'] as const
export type ContactReason = (typeof CONTACT_REASONS)[number]

export const SERVICE_ID_PATTERN = '^[a-z0-9][a-z0-9-]{0,63}$'
export const POLICY_VERSION_PATTERN = '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
export const IDEMPOTENCY_KEY_PATTERN = '^[A-Za-z0-9_-]{8,64}$'
export const EMAIL_PATTERN = '^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$'
export const NAME_FORBIDDEN_CHARS_PATTERN = '^[^<>]+$'

/** Campos que pueden llevar un error de validación (espejo de `FieldIssue.field`). */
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

/** Códigos estables del API (nunca se traducen). */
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

/** Códigos estables por campo (`fields[].code`). */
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

/** Mensajes por defecto en `es-CO` del catálogo (solo presentación). */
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

/** Mensajes genéricos en `es-CO` por código de campo. */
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

/** Resuelve el mensaje por defecto de un error de campo. */
export function fieldErrorMessage(field: ContactField, code: FieldErrorCode): string {
  return SPECIFIC_FIELD_MESSAGES.get(`${field}:${code}`) ?? FIELD_ERROR_MESSAGES[code]
}
