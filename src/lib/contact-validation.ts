import {
  CONTACT_LIMITS,
  EMAIL_PATTERN,
  ERROR_MESSAGES,
  NAME_FORBIDDEN_CHARS_PATTERN,
  fieldErrorMessage,
  type ContactField,
  type ContactReason,
  type FieldErrorCode,
} from '@shared/contact-constants'

export type { ContactField, ContactReason }

/** Campos editables del formulario (excluye policyVersion y body, que no se editan). */
export type FormField = Extract<
  ContactField,
  'name' | 'email' | 'reason' | 'serviceId' | 'message' | 'consent'
>

export interface ContactDraft {
  name: string
  email: string
  reason: ContactReason | ''
  serviceId: string
  message: string
  consent: boolean
  website: string
}

export interface FieldError {
  field: ContactField
  code: FieldErrorCode
}

export const limits = {
  nameMin: CONTACT_LIMITS.name.min,
  nameMax: CONTACT_LIMITS.name.max,
  emailMax: CONTACT_LIMITS.email.max,
  messageMin: CONTACT_LIMITS.message.min,
  messageMax: CONTACT_LIMITS.message.max,
} as const

const emailPattern = new RegExp(EMAIL_PATTERN)
const nameCharsPattern = new RegExp(NAME_FORBIDDEN_CHARS_PATTERN)

export function validateContact(draft: ContactDraft): FieldError[] {
  const errors: FieldError[] = []

  const name = draft.name.trim()
  if (!name) errors.push({ field: 'name', code: 'required' })
  else if (name.length < limits.nameMin) errors.push({ field: 'name', code: 'too_short' })
  else if (name.length > limits.nameMax) errors.push({ field: 'name', code: 'too_long' })
  else if (!nameCharsPattern.test(name)) errors.push({ field: 'name', code: 'invalid_characters' })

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

/** Mensaje global (no asociado a un campo) para un código del API. */
export function messageForCode(code: string): string {
  const local: Record<string, string> = {
    policy_version_mismatch:
      'La política de privacidad cambió mientras tenías el formulario abierto. Recarga la página y vuelve a enviar.',
    request_timeout: 'El envío tardó demasiado. Revisa tu conexión e inténtalo de nuevo.',
  }
  if (code in local) return local[code]!
  if (code in ERROR_MESSAGES) {
    return ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES]
  }
  return 'No se pudo completar el envío. Inténtalo de nuevo en unos minutos.'
}

/** Mensaje de un error asociado a un campo, resuelto por el contrato compartido. */
export function messageForField(field: ContactField, code: string): string {
  return fieldErrorMessage(field, code as FieldErrorCode)
}
