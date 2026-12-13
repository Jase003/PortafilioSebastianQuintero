/**
 * Runtime configuration: required names, optional values and the policy
 * version gate. Nothing here prints a value.
 */
import { describe, expect, it } from 'vitest'
import { ConfigError, loadConfig } from './config'

const BASE = {
  DATABASE_URL: 'postgres://example.invalid/db',
  IP_HASH_PEPPER: 'test-pepper',
  ALLOWED_ORIGINS: 'https://portfolio.example,https://www.portfolio.example',
}

describe('loadConfig', () => {
  it('reads the optional policy version', () => {
    const config = loadConfig({ ...BASE, POLICY_VERSION: '2026-12-13' })
    expect(config.policyVersion).toBe('2026-12-13')
  })

  it('leaves the policy version disabled when the variable is absent or blank', () => {
    expect(loadConfig(BASE).policyVersion).toBeNull()
    expect(loadConfig({ ...BASE, POLICY_VERSION: '   ' }).policyVersion).toBeNull()
  })

  it('rejects a malformed policy version at boot instead of disabling the check', () => {
    let error: unknown
    try {
      loadConfig({ ...BASE, POLICY_VERSION: '13/12/2026' })
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(ConfigError)
    expect((error as ConfigError).variables).toEqual(['POLICY_VERSION'])
  })

  it('lists the missing required variables by name only', () => {
    let error: unknown
    try {
      loadConfig({ ALLOWED_ORIGINS: 'not a url' })
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(ConfigError)
    expect((error as ConfigError).variables).toEqual([
      'DATABASE_URL',
      'IP_HASH_PEPPER',
      'ALLOWED_ORIGINS',
    ])
    expect((error as ConfigError).message).not.toContain('postgres')
  })

  it('does not require email delivery to boot', () => {
    const config = loadConfig(BASE)
    expect(config.email).toEqual({
      driver: 'log',
      apiKey: null,
      from: null,
      fromName: null,
      to: null,
    })
    expect(config.appVersion).toBe('0.0.0')
    expect(config.cronSecret).toBeNull()
  })

  it('normalizes origins and drops invalid entries', () => {
    const config = loadConfig({
      ...BASE,
      ALLOWED_ORIGINS: 'https://Portfolio.Example/, ftp://example.com, not-a-url',
    })
    expect(config.allowedOrigins).toEqual(['https://portfolio.example'])
  })
})
