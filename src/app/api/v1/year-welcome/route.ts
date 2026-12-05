import { requireSession } from '@/server/auth/session'
import { jsonOk, withApiHandler } from '@/server/http/handler'
import { rateLimit } from '@/server/http/rate-limit'
import {
  acknowledgeStaffYearWelcome,
  getStaffYearWelcome,
} from '@/server/services/year-welcome-service'

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request)
  rateLimit(`year-welcome:${session.uid}`, 30, 60_000)
  const welcome = await getStaffYearWelcome(session)
  return jsonOk({ welcome })
})

export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request)
  rateLimit(`year-welcome:ack:${session.uid}`, 10, 60_000)
  return jsonOk(await acknowledgeStaffYearWelcome(session))
})
