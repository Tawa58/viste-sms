import { requireSession } from '@/server/auth/session'
import { jsonOk, withApiHandler } from '@/server/http/handler'
import { rateLimit } from '@/server/http/rate-limit'
import { acknowledgePromotionWelcome } from '@/server/services/previous-results-service'

export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request)
  rateLimit(`portal:welcome:${session.uid}`, 10, 60_000)
  return jsonOk(await acknowledgePromotionWelcome(session))
})
