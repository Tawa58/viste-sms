import 'server-only'

import { celebrationAudience, type CelebrationAudience } from '@/lib/celebration-copy'
import { getAdminDb } from '@/lib/firebase/admin'
import type { SessionContext } from '@/server/auth/session'
import { forbidden } from '@/server/errors'
import { ensureCurrentAcademicCalendar } from '@/server/services/academic-calendar-service'

export interface StaffYearWelcome {
  yearId: string
  yearName: string
  audience: Exclude<CelebrationAudience, 'student'>
}

/** Shown once to an administrator or teacher after learners have moved up this year. */
export async function getStaffYearWelcome(session: SessionContext): Promise<StaffYearWelcome | null> {
  const audience = celebrationAudience(session.role)
  if (audience !== 'admin' && audience !== 'teacher') return null
  const calendar = await ensureCurrentAcademicCalendar()
  const yearId = calendar.year.id
  const db = getAdminDb()
  const promoted = await db
    .collection('students')
    .where('lastPromotionYearId', '==', yearId)
    .limit(1)
    .get()
  if (promoted.empty) return null
  const user = await db.collection('users').doc(session.uid).get()
  if (user.data()?.promotionWelcomeSeenYearId === yearId) return null
  return { yearId, yearName: calendar.year.name, audience }
}

export async function acknowledgeStaffYearWelcome(session: SessionContext) {
  const audience = celebrationAudience(session.role)
  if (audience !== 'admin' && audience !== 'teacher') {
    throw forbidden('This welcome is for administrators and teachers')
  }
  const calendar = await ensureCurrentAcademicCalendar()
  await getAdminDb()
    .collection('users')
    .doc(session.uid)
    .set({ promotionWelcomeSeenYearId: calendar.year.id }, { merge: true })
  return { ok: true as const }
}
