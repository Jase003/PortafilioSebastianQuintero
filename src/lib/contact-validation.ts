export type ContactReason = 'job' | 'freelance' | 'other'

export interface ContactDraft {
  name: string
  email: string
  reason: ContactReason | ''
  serviceId: string
  message: string
  consent: boolean
  website: string
}

export type ContactField = 'name' | 'email' | 'reason' | 'serviceId' | 'message' | 'consent'

export interface FieldError {
  field: ContactField | 'body'
  code: string
}

export const limits = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 254,
  messageMin: 20,
  messageMax: 2000,
} as const

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateContact(draft: ContactDraft): FieldError[] {
  const errors: FieldError[] = []

  const name = draft.name.trim()
  if (!name) errors.push({ field: 'name', code: 'required' })
  else if (name.length < limits.nameMin) errors.push({ field: 'name', code: 'too_short' })
  else if (name.length > limits.nameMax) errors.push({ field: 'name', code: 'too_long' })
  else if (/[<>]/.test(name)) errors.push({ field: 'name', code: 'invalid_characters' })

  const email = draft.email.trim()
  if (!email) errors.push({ field: 'email', code: 'required' })
  else if (email.length > limits.emailMax) errors.push({ field: 'email', code: 'too_long' })
  else if (!emailPattern.test(email)) errors.push({ field: 'email', code: 'invalid_format' })

  if (!draft.reason) errors.push({ field: 'reason', code: 'required' })

  const message = draft.message.trim()
  if (!message) errors.push({ field: 'message', code: 'required' })
  else if (message.length < limits.messageMin) errors.push({ field: 'message', code: 'too_short' })
  else if (message.length > limits.messageMax) errors.push({ field: 'message', code: 'too_long' })

  if (!draft.consent) errors.push({ field: 'consent', code: 'consent_required' })

  return errors
}

export const fieldErrorMessages: Record<string, string> = {
  required: 'Este campo es obligatorio.',
  too_short: 'El valor es demasiado corto.',
  too_long: 'El valor supera la longitud máxima permitida.',
  invalid_characters: 'El nombre no puede incluir los caracteres < ni >.',
  invalid_format: 'Introduce una dirección de correo válida.',
  invalid_value: 'Selecciona una opción válida.',
  consent_required: 'Necesito tu consentimiento para tratar el mensaje.',
  rate_limited: 'Has enviado varios mensajes seguidos. Espera un momento antes de reintentar.',
  forbidden_origin: 'El envío no se pudo verificar. Recarga la página e inténtalo de nuevo.',
  payload_too_large: 'El mensaje es demasiado largo.',
  unsupported_media_type: 'El formato del envío no es válido.',
  validation_error: 'Revisa los campos marcados.',
  not_found: 'El servicio de contacto no está disponible.',
  internal_error: 'No se pudo completar el envío. Inténtalo de nuevo en unos minutos.',
  unavailable: 'El servicio de contacto no responde en este momento.',
}

export function messageForCode(code: string): string {
  return fieldErrorMessages[code] ?? 'No se pudo completar el envío. Inténtalo de nuevo.'
}
