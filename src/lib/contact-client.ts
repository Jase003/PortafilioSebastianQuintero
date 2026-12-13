import type { ApiFailure, ApiSuccess, ContactResponseData } from '@shared/api-types'
import type { ContactReason, FieldErrorCode, ContactField } from '@shared/contact-contract'

export interface ContactPayload {
  name: string
  email: string
  reason: ContactReason
  serviceId?: string
  message: string
  consent: true
  policyVersion: string
  website: string
  formElapsedMs: number
}

export interface ServerFieldIssue {
  field: ContactField
  code: FieldErrorCode
  message?: string
}

export type SubmitResult =
  | { ok: true; duplicate: boolean; submissionId: string }
  | { ok: false; kind: 'validation'; errors: ServerFieldIssue[] }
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
      | ApiSuccess<ContactResponseData>
      | ApiFailure
      | null

    if (response.ok && data?.ok) {
      return {
        ok: true,
        duplicate: data.data.duplicate,
        submissionId: data.data.submissionId,
      }
    }

    const failure = data && !data.ok ? data.error : null

    if (response.status === 429) {
      const headerRetry = Number(response.headers.get('Retry-After') ?? '')
      const retry = failure?.retryAfterSeconds ?? (Number.isFinite(headerRetry) ? headerRetry : 30)
      return { ok: false, kind: 'rate_limited', retryAfterSeconds: retry > 0 ? retry : 30 }
    }

    if (response.status === 422 && failure?.fields && failure.fields.length > 0) {
      return { ok: false, kind: 'validation', errors: failure.fields }
    }

    return { ok: false, kind: 'server', code: failure?.code ?? 'internal_error' }
  } catch {
    return { ok: false, kind: 'server', code: 'service_unavailable' }
  }
}
