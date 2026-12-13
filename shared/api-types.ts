/**
 * Envelopes and response types of the API contract.
 * Mirrors `docs/architecture/03-contratos-api.md` §10.
 */
import type { ApiErrorCode, ContactField, ContactRequest, FieldErrorCode } from './contact-contract'

export type ApiSuccess<T> = { ok: true; data: T }

export type FieldIssue = {
  field: ContactField
  code: FieldErrorCode
  message: string
}

export type ApiFailure = {
  ok: false
  error: {
    code: ApiErrorCode
    message: string
    requestId: string
    retryAfterSeconds?: number
    fields?: FieldIssue[]
  }
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure

/** `data` of `POST /api/contact` (200). Also used by the silent discard. */
export type ContactResponseData = {
  submissionId: string // uuid v4
  receivedAt: string // ISO 8601 UTC
  duplicate: boolean
}

export type ContactSuccess = ApiSuccess<ContactResponseData>

export type HealthData = {
  status: 'ok' | 'degraded'
  db: 'up' | 'down'
  email: 'configured' | 'missing'
  version: string
  checkedAt: string
}

export type HealthSuccess = ApiSuccess<HealthData>

export type MaintenanceData = {
  purgedMessages: number
  purgedThrottle: number
  notificationsRetried: number
  notificationsFailed: number
}

export type MaintenanceSuccess = ApiSuccess<MaintenanceData>

/** Re-exported for consumers that only import this file. */
export type { ContactField, ContactRequest, ApiErrorCode, FieldErrorCode }
