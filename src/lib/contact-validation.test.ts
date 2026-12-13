import { describe, expect, it } from 'vitest'
import {
  validateContact,
  messageForCode,
  messageForField,
  type ContactDraft,
} from './contact-validation'

const valid: ContactDraft = {
  name: 'Ana María',
  email: 'ana@example.com',
  reason: 'job',
  serviceId: '',
  message: 'Me interesa tu perfil para una vacante de frontend junior en Medellín.',
  consent: true,
  website: '',
}

describe('validateContact', () => {
  it('acepta un formulario válido', () => {
    expect(validateContact(valid)).toEqual([])
  })

  it('exige nombre, email, motivo, mensaje y consentimiento', () => {
    const errors = validateContact({
      name: '',
      email: '',
      reason: '',
      serviceId: '',
      message: '',
      consent: false,
      website: '',
    })
    expect(errors.map((error) => error.field)).toEqual([
      'name',
      'email',
      'reason',
      'message',
      'consent',
    ])
  })

  it('rechaza nombre con caracteres peligrosos', () => {
    const errors = validateContact({ ...valid, name: '<script>' })
    expect(errors).toContainEqual({ field: 'name', code: 'invalid_characters' })
  })

  it('rechaza email con formato inválido', () => {
    const errors = validateContact({ ...valid, email: 'ana@example' })
    expect(errors).toContainEqual({ field: 'email', code: 'invalid_format' })
  })

  it('rechaza mensajes demasiado cortos o largos', () => {
    expect(validateContact({ ...valid, message: 'corto' })).toContainEqual({
      field: 'message',
      code: 'too_short',
    })
    expect(validateContact({ ...valid, message: 'x'.repeat(2001) })).toContainEqual({
      field: 'message',
      code: 'too_long',
    })
  })

  it('exige consentimiento explícito', () => {
    expect(validateContact({ ...valid, consent: false })).toContainEqual({
      field: 'consent',
      code: 'consent_required',
    })
  })
})

describe('messageForCode', () => {
  it('traduce códigos conocidos', () => {
    expect(messageForField('name', 'required')).toMatch(/obligatorio/i)
    expect(messageForCode('rate_limited')).toMatch(/espera/i)
  })

  it('tiene un mensaje por defecto para códigos desconocidos', () => {
    expect(messageForCode('codigo-inexistente')).toMatch(/No se pudo completar/i)
  })
})
