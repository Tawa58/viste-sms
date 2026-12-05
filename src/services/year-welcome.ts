import { apiFetch } from '@/services/api/http-client'
import { mockRequest, USE_MOCK_API } from '@/services/api/client'
import type { CelebrationAudience } from '@/lib/celebration-copy'

export type StaffYearWelcome = {
  yearId: string
  yearName: string
  audience: Exclude<CelebrationAudience, 'student'>
}

export const yearWelcomeService = {
  get(): Promise<StaffYearWelcome | null> {
    if (USE_MOCK_API) return mockRequest(null)
    return apiFetch<{ welcome: StaffYearWelcome | null }>('/api/v1/year-welcome', {
      skipCache: true,
    }).then((row) => row.welcome)
  },
  acknowledge(): Promise<{ ok: true }> {
    if (USE_MOCK_API) return mockRequest({ ok: true as const })
    return apiFetch<{ ok: true }>('/api/v1/year-welcome', { method: 'POST' })
  },
}
