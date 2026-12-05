import 'server-only'

import { getAdminDb } from '@/lib/firebase/admin'
import { resolveEducationLevelId } from '@/lib/education-levels'
import { writeAuditLog } from '@/server/audit/logger'
import type { SessionContext } from '@/server/auth/session'
import { requirePermission, sessionHasPermission } from '@/server/authorization/permissions'
import { newId, queryAllCollection } from '@/server/repositories/firestore-repo'
import { ensureCurrentAcademicCalendar } from '@/server/services/academic-calendar-service'
import { createClass } from '@/server/services/classes-service'
import {
  normalizeClassKey,
  planYearPromotion,
  type PromotionMove,
  type YearPromotionPlan,
} from '@/lib/year-promotion'
import type { ClassTransfer, SchoolClass, Stream, Student } from '@/types'

export interface YearPromotionResult extends YearPromotionPlan {
  academicYearName: string
  dryRun: boolean
  promoted: number
  graduated: number
  skipped: number
  unmatched: number
}

function counts(moves: PromotionMove[]) {
  return {
    promoted: moves.filter((m) => m.action === 'PROMOTE').length,
    graduated: moves.filter((m) => m.action === 'GRADUATE').length,
    skipped: moves.filter((m) => m.action === 'SKIP').length,
    unmatched: moves.filter((m) => m.action === 'UNMATCHED').length,
  }
}

async function loadPlan(session: SessionContext): Promise<{
  plan: YearPromotionPlan
  yearName: string
  students: Student[]
  classes: SchoolClass[]
  streams: Stream[]
}> {
  requirePermission(session, 'settings.manage')
  const [calendar, students, classes, streams] = await Promise.all([
    ensureCurrentAcademicCalendar(),
    queryAllCollection<Student>('students', { max: 3000 }),
    queryAllCollection<SchoolClass>('classes', { max: 400 }),
    queryAllCollection<Stream>('streams', { max: 500 }),
  ])
  const plan = planYearPromotion({
    academicYearId: calendar.year.id,
    students,
    classes,
  })
  return { plan, yearName: calendar.year.name, students, classes, streams }
}

function streamFor(streams: Stream[], classId: string) {
  return streams.find((stream) => stream.classId === classId) ?? null
}

export async function promoteStudentsToNextClass(
  session: SessionContext,
  dryRun: boolean,
  requestId?: string,
): Promise<YearPromotionResult> {
  const loaded = await loadPlan(session)
  const { yearName } = loaded
  let { plan, streams } = loaded
  const studentById = new Map(loaded.students.map((student) => [student.id, student]))
  const classById = new Map(loaded.classes.map((cls) => [cls.id, cls]))

  if (dryRun || plan.moves.every((move) => move.action !== 'PROMOTE' && move.action !== 'GRADUATE')) {
    return {
      ...plan,
      academicYearName: yearName,
      dryRun: true,
      ...counts(plan.moves),
    }
  }

  const canCreate = sessionHasPermission(session, 'classes.manage')
  const createdIds = new Map<string, string>()
  if (canCreate) {
    for (const spec of plan.classesToCreate) {
      const created = await createClass(
        session,
        {
          name: spec.name,
          educationLevelId: spec.educationLevelId,
          subjectIds: spec.subjectIds,
          capacity: spec.capacity,
          description: spec.description,
          status: 'ACTIVE',
        },
        requestId,
      )
      createdIds.set(`${spec.educationLevelId}:${normalizeClassKey(spec.name)}`, created.id)
      classById.set(created.id, created)
    }
    if (createdIds.size > 0) {
      streams = await queryAllCollection<Stream>('streams', { max: 500 })
    }
  }

  const today = new Date().toISOString().slice(0, 10)
  const moves: PromotionMove[] = []
  const writes: { collection: string; id: string; data: Record<string, unknown> }[] = []

  for (const move of plan.moves) {
    if (move.action === 'SKIP' || move.action === 'UNMATCHED') {
      moves.push(move)
      continue
    }
    const student = studentById.get(move.studentId)
    if (!student) {
      moves.push({ ...move, action: 'UNMATCHED', detail: 'Learner record was not found.' })
      continue
    }
    if (move.action === 'GRADUATE') {
      const transferId = newId('xfer')
      const transfer: ClassTransfer = {
        id: transferId,
        studentId: student.id,
        fromClassId: student.classId,
        toClassId: student.classId,
        fromStreamId: student.streamId,
        toStreamId: student.streamId,
        date: today,
        reason: 'Finished the final class',
        notes: `${move.fromClassName} results stay on this profile.`,
        transferredBy: session.uid,
        transferredByName: session.profile.name || session.profile.email || session.uid,
      }
      const next: Student = {
        ...student,
        studentNumber: student.studentNumber,
        admissionNumber: student.admissionNumber,
        status: 'GRADUATED',
        lastPromotionYearId: plan.academicYearId,
      }
      delete next.promotionWelcomeSeenYearId
      writes.push({ collection: 'classTransfers', id: transferId, data: { ...transfer } })
      writes.push({ collection: 'students', id: student.id, data: { ...next } })
      moves.push(move)
      continue
    }

    const createdId =
      move.createsClass && move.toLevelId && move.toClassName
        ? createdIds.get(`${move.toLevelId}:${normalizeClassKey(move.toClassName)}`)
        : undefined
    const toClassId = move.toClassId || createdId
    const toClass = toClassId ? classById.get(toClassId) : undefined
    if (!toClassId || !toClass) {
      moves.push({
        ...move,
        action: 'UNMATCHED',
        createsClass: false,
        detail: canCreate
          ? `${move.toClassName ?? 'The next class'} could not be created.`
          : `Create ${move.toClassName ?? 'the next class'} first, then move learners up.`,
      })
      continue
    }
    const toStream = streamFor(streams, toClassId)
    if (!toStream) {
      moves.push({
        ...move,
        action: 'UNMATCHED',
        detail: `${toClass.name} has no stream, so learners were not moved into it.`,
      })
      continue
    }
    const transferId = newId('xfer')
    const transfer: ClassTransfer = {
      id: transferId,
      studentId: student.id,
      fromClassId: student.classId,
      toClassId,
      fromStreamId: student.streamId,
      toStreamId: toStream.id,
      date: today,
      reason: 'End of year promotion',
      notes: `${move.fromClassName} → ${toClass.name}. Previous class results stay on this profile.`,
      transferredBy: session.uid,
      transferredByName: session.profile.name || session.profile.email || session.uid,
    }
    const next: Student = {
      ...student,
      studentNumber: student.studentNumber,
      admissionNumber: student.admissionNumber,
      classId: toClassId,
      streamId: toStream.id,
      educationLevelId:
        toClass.educationLevelId ||
        resolveEducationLevelId(toClass.level) ||
        student.educationLevelId,
      academicYearId: toClass.academicYearId || student.academicYearId,
      termId: toClass.termId || student.termId,
      lastPromotionYearId: plan.academicYearId,
    }
    delete next.promotionWelcomeSeenYearId
    writes.push({ collection: 'classTransfers', id: transferId, data: { ...transfer } })
    writes.push({ collection: 'students', id: student.id, data: { ...next } })
    moves.push({
      ...move,
      toClassId,
      toClassName: toClass.name,
      createsClass: Boolean(createdId),
      detail: `${move.fromClassName} becomes ${toClass.name}.`,
    })
  }

  const db = getAdminDb()
  for (let index = 0; index < writes.length; index += 400) {
    const batch = db.batch()
    for (const write of writes.slice(index, index + 400)) {
      batch.set(db.collection(write.collection).doc(write.id), write.data)
    }
    await batch.commit()
  }

  await writeAuditLog({
    actorId: session.uid,
    actorRole: session.role,
    action: 'students.promote_year',
    entityType: 'students',
    entityId: plan.academicYearId,
    requestId,
    metadata: counts(moves),
  })

  return {
    academicYearId: plan.academicYearId,
    academicYearName: yearName,
    classesToCreate: plan.classesToCreate.filter((spec) =>
      createdIds.has(`${spec.educationLevelId}:${normalizeClassKey(spec.name)}`),
    ),
    moves,
    dryRun: false,
    ...counts(moves),
  }
}

export const promoteStudentsToNextClassService = promoteStudentsToNextClass
