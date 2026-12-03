import { describe, expect, it } from 'vitest'
import { freshIdToken } from '@/lib/id-token-cache'

describe('freshIdToken', () => {
  const now = 1_000_000

  it('returns the token only for the same signed-in user', () => {
    const cached = { at: now - 1_000, token: 'kunaishe-token', uid: 'uid-kunaishe' }
    expect(freshIdToken(cached, 'uid-kunaishe', now, 50_000)).toBe('kunaishe-token')
    expect(freshIdToken(cached, 'uid-aiden', now, 50_000)).toBeNull()
  })

  it('drops an expired token', () => {
    const cached = { at: now - 50_000, token: 'old', uid: 'uid-aiden' }
    expect(freshIdToken(cached, 'uid-aiden', now, 50_000)).toBeNull()
  })
})
