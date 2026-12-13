import type { FieldError } from './contact-validation'

export interface ContactPayload {
  name: string
  email: string
  reason: 'job' | 'freelance' | 'other'
  serviceId?: string
  message: string
  consent: true
  policyVersion: string
  website: string
  formElapsedMs: number
}

export type SubmitResult =
  | { ok: true; duplicate: boolean; submissionId: string }
  | { ok: false; kind: 'validation'; errors: FieldError[] }
  | { ok: false; kind: 'rate_limited'; retryAfterSeconds: number }
  | { ok: false; kind: 'server'; code: string }

const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

function idempotencyKey(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `key-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }
}

export async function submitContact(payload: ContactPayload): Promise<SubmitResult> {
  const endpoint = `${apiBase}/api/contact`

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Idempotency-Key': idempotencyKey(),
      },
      body: JSON.stringify(payload),
    })

    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; data?: { duplicate?: boolean; submissionId?: string }; error?: { code?: string; fields?: FieldError[]; retryAfterSeconds?: number } }
      | null

    if (response.ok && data?.ok) {
      return {
        ok: true,
        duplicate: Boolean(data.data?.duplicate),
        submissionId: data.data?.submissionId ?? '',
      }
    }

    if (response.status === 429) {
      const retry = data?.error?.retryAfterSeconds ?? Number(response.headers.get('Retry-After') ?? 30)
      return { ok: false, kind: 'rate_limited', retryAfterSeconds: Number.isFinite(retry) ? retry : 30 }
    }

    if (response.status === 422 && data?.error?.fields) {
      return { ok: false, kind: 'validation', errors: data.error.fields }
    }

    return { ok: false, kind: 'server', code: data?.error?.code ?? 'internal_error' }
  } catch {
    return { ok: false, kind: 'server', code: 'unavailable' }
  }
}
