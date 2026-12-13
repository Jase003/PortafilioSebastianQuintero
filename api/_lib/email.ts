/**
 * Transactional email transport (Resend HTTP API).
 *
 * Deliberately decoupled from persistence (ADR-011): this module only knows how
 * to deliver a message and how to map a failure to an internal code. It never
 * logs the recipient, the reply-to address or the body.
 */
import type { ApiConfig } from './config'
import type { Logger } from './log'

export const EMAIL_TIMEOUT_MS = 5000
const RESEND_ENDPOINT = 'https://api.resend.com/emails'

export type EmailMessage = {
  to: string
  from: string
  fromName: string | null
  replyTo: string
  subject: string
  text: string
}

export type EmailErrorCode =
  | 'email_not_configured'
  | 'email_timeout'
  | 'email_network'
  | 'email_auth'
  | 'email_rate_limited'
  | 'email_rejected'
  | 'email_provider_error'

export type EmailSendResult = { ok: true } | { ok: false; errorCode: EmailErrorCode }

export type EmailSender = {
  send(message: EmailMessage, timeoutMs?: number): Promise<EmailSendResult>
}

export type FetchLike = (input: string, init: RequestInit) => Promise<Response>

export type EmailSenderOptions = {
  fetchImpl?: FetchLike
  timeoutMs?: number
}

/** A delivery configuration is present only when the provider can be used. */
export function isEmailConfigured(config: ApiConfig): boolean {
  const { driver, apiKey, from, to } = config.email
  // The `log` driver intentionally does not deliver, so it is reported as
  // missing by the healthcheck (it would never notify the owner).
  if (driver === 'log') return false
  return Boolean(apiKey && from && to)
}

function mapStatus(status: number): EmailErrorCode {
  if (status === 401 || status === 403) return 'email_auth'
  if (status === 429) return 'email_rate_limited'
  if (status === 400 || status === 422) return 'email_rejected'
  return 'email_provider_error'
}

function formatFrom(message: EmailMessage): string {
  return message.fromName ? `${message.fromName} <${message.from}>` : message.from
}

export function createEmailSender(
  config: ApiConfig,
  logger: Logger,
  options: EmailSenderOptions = {},
): EmailSender {
  const fetchImpl: FetchLike = options.fetchImpl ?? ((input, init) => fetch(input, init))
  const defaultTimeoutMs = options.timeoutMs ?? EMAIL_TIMEOUT_MS

  return {
    async send(message, timeoutMs) {
      if (config.email.driver === 'log') {
        // Development driver: no delivery, no PII in the log.
        logger.info('email.logged', { driver: 'log' })
        return { ok: true }
      }

      const { apiKey, from, to } = config.email
      // Degraded start (EMAIL_DRIVER=resend without key/sender/recipient): the
      // message is already stored, so failing here must be controlled and
      // explicit. Never claim a delivery the provider cannot make.
      if (!apiKey || !from || !to) return { ok: false, errorCode: 'email_not_configured' }

      const controller = new AbortController()
      const timeout = Math.max(1, timeoutMs ?? defaultTimeoutMs)
      const timer = setTimeout(() => controller.abort(), timeout)
      try {
        const response = await fetchImpl(RESEND_ENDPOINT, {
          method: 'POST',
          headers: {
            authorization: `Bearer ${apiKey}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            from: formatFrom(message),
            to: [message.to],
            subject: message.subject,
            text: message.text,
            reply_to: message.replyTo,
          }),
          signal: controller.signal,
        })

        if (!response.ok) {
          // The provider body can echo the recipient: it is never read or logged.
          void response.body?.cancel().catch(() => undefined)
          return { ok: false, errorCode: mapStatus(response.status) }
        }
        void response.body?.cancel().catch(() => undefined)
        return { ok: true }
      } catch {
        return {
          ok: false,
          errorCode: controller.signal.aborted ? 'email_timeout' : 'email_network',
        }
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

/** Sender used when email delivery is intentionally unavailable (tests, cron off). */
export function createNoopEmailSender(
  errorCode: EmailErrorCode = 'email_not_configured',
): EmailSender {
  return {
    async send() {
      return { ok: false, errorCode }
    },
  }
}
