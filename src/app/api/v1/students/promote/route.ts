import { requireSession } from '@/server/auth/session'
import { jsonOk, withApiHandler } from '@/server/http/handler'
import { badRequest } from '@/server/errors'
import { promoteYearSchema } from '@/server/validators/school'
import { promoteStudentsToNextClassService } from '@/server/services/promotion-service'
import { rateLimit } from '@/server/http/rate-limit'

export const POST = withApiHandler(async (request, { requestId }) => {
  const session = await requireSession(request)
  rateLimit(`students:promote:${session.uid}`, 6, 60_000)
  const body = await request.json().catch(() => ({}))
  const parsed = promoteYearSchema.safeParse(body ?? {})
  if (!parsed.success) throw badRequest('Invalid promotion payload', parsed.error.flatten())
  const data = await promoteStudentsToNextClassService(session, parsed.data.dryRun, requestId)
  return jsonOk(data)
})
