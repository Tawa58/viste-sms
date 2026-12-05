import 'server-only'

import { formatMarkComponents } from '@/lib/exam-papers'
import {
  buildPreviousTermResults,
  groupPreviousYears,
  type PreviousResultsView,
} from '@/lib/previous-term-results'
import type { SessionContext } from '@/server/auth/session'
import { assertCanAccessStudent } from '@/server/authorization/isolation'
import { requirePermission } from '@/server/authorization/permissions'
import { forbidden, notFound } from '@/server/errors'
import { getDoc, queryAllCollection } from '@/server/repositories/firestore-repo'
import { isFeeCleared } from '@/server/services/finance-service'
import { getFeePolicy } from '@/server/services/school-settings-service'
import type {
  AcademicYear,
  Assessment,
  EcdChecklist,
  Mark,
  SchoolClass,
  Subject,
  Term,
} from '@/types'

async function resolveStudent(session: SessionContext, studentId?: string) {
  if (session.role === 'STUDENT') {
    const ownId = session.profile.studentId
    if (!ownId) throw forbidden('This login is not linked to a learner')
    return ownId
  }
  requirePermission(session, 'results.read')
  if (!studentId) throw notFound('Choose a learner')
  await assertCanAccessStudent(session, studentId)
  return studentId
}

export async function getPreviousTermResults(
  session: SessionContext,
  studentId?: string,
): Promise<PreviousResultsView> {
  const id = await resolveStudent(session, studentId)
  const student = await getDoc<import('@/types').Student>('students', id)
  if (!student) throw notFound('Learner not found')
  const currentClass = student.classId
    ? await getDoc<SchoolClass>('classes', student.classId)
    : null
  const releasedOnly = session.role === 'STUDENT' || session.role === 'PARENT'

  if (releasedOnly) {
    const policy = await getFeePolicy()
    if (policy.blockResultsWhenFeesOutstanding && !(await isFeeCleared(id))) {
      return {
        studentId: student.id,
        studentNumber: student.studentNumber,
        studentName: `${student.firstName} ${student.lastName}`.trim(),
        currentClassName: currentClass?.name || 'Current class',
        locked: true,
        years: [],
      }
    }
  }

  const [marks, classes, terms, years, subjects, checklists] = await Promise.all([
    queryAllCollection<Mark>('marks', {
      max: 2000,
      where: [{ field: 'studentId', op: '==', value: id }],
    }),
    queryAllCollection<SchoolClass>('classes', { max: 400 }),
    queryAllCollection<Term>('terms', { max: 200 }),
    queryAllCollection<AcademicYear>('academicYears', { max: 40 }),
    queryAllCollection<Subject>('subjects', { max: 400 }),
    queryAllCollection<EcdChecklist>('ecdChecklists', {
      max: 40,
      where: [{ field: 'studentId', op: '==', value: id }],
    }),
  ])

  const assessmentIds = [...new Set(marks.map((mark) => mark.assessmentId))]
  const assessments = (
    await Promise.all(assessmentIds.map((assessmentId) => getDoc<Assessment>('assessments', assessmentId)))
  ).filter((row): row is Assessment => Boolean(row))

  const sheets = buildPreviousTermResults({
    currentClassId: student.classId,
    releasedOnly,
    marks: marks.map((mark) => ({
      assessmentId: mark.assessmentId,
      score: mark.score,
      grade: mark.grade,
      breakdown: formatMarkComponents(mark.components) || undefined,
    })),
    assessments,
    subjects,
    classes,
    terms,
    years,
  })

  const ecdReleased = new Set(['PUBLISHED', 'LOCKED', 'APPROVED'])
  for (const sheet of checklists) {
    if (sheet.classId === student.classId) continue
    if (releasedOnly && sheet.status !== 'PUBLISHED' && sheet.status !== 'APPROVED') continue
    if (!releasedOnly && !ecdReleased.has(sheet.status)) continue
    const term = terms.find((row) => row.id === sheet.termId)
    const year = years.find((row) => row.id === (sheet.academicYearId || term?.academicYearId))
    const className = classes.find((row) => row.id === sheet.classId)?.name || 'Previous class'
    sheets.push({
      academicYearId: year?.id || term?.academicYearId || 'unknown-year',
      academicYearName: year?.name || 'Earlier year',
      yearSort: year?.startDate || '0000',
      termId: term?.id || sheet.termId,
      termName: term?.name || 'End of term',
      termSequence: term?.sequence || 99,
      classId: sheet.classId,
      className,
      subjects: [
        {
          subject: 'ECD development',
          score: 0,
          maxScore: 0,
          grade: sheet.overall || 'Recorded',
        },
      ],
    })
  }
  sheets.sort(
    (a, b) =>
      a.yearSort.localeCompare(b.yearSort) ||
      a.termSequence - b.termSequence ||
      a.className.localeCompare(b.className),
  )

  return {
    studentId: student.id,
    studentNumber: student.studentNumber,
    studentName: `${student.firstName} ${student.lastName}`.trim(),
    currentClassName: currentClass?.name || 'Current class',
    locked: false,
    years: groupPreviousYears(sheets),
  }
}

export async function acknowledgePromotionWelcome(session: SessionContext) {
  if (session.role !== 'STUDENT' || !session.profile.studentId) {
    throw forbidden('Only the learner can close this welcome')
  }
  const student = await getDoc<import('@/types').Student>('students', session.profile.studentId)
  if (!student?.lastPromotionYearId) return { ok: true as const }
  const { updateDoc } = await import('@/server/repositories/firestore-repo')
  await updateDoc('students', student.id, {
    promotionWelcomeSeenYearId: student.lastPromotionYearId,
  })
  return { ok: true as const }
}
