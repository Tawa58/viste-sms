import { requireSession } from '@/server/auth/session'
import { jsonOk, withApiHandler } from '@/server/http/handler'
import { rateLimit } from '@/server/http/rate-limit'
import { getPreviousTermResults } from '@/server/services/previous-results-service'

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request)
  rateLimit(`results:previous:${session.uid}`, 40, 60_000)
  const studentId = new URL(request.url).searchParams.get('studentId') || undefined
  return jsonOk(await getPreviousTermResults(session, studentId))
})
