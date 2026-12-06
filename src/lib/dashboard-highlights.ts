import {
  schoolStageForLevel,
  standingForResult,
  type AcademicLevelName,
  type ResultStanding,
} from '@/lib/academic-performance'
import { EDUCATION_LEVELS, resolveEducationLevelId } from '@/lib/education-levels'
import {
  gradeFromPercent,
  unitFromPercent,
  unitNumberFromLabel,
  DEFAULT_PRIMARY_UNIT_BANDS,
  PREVIEW_FORM_1_4_BANDS,
  PREVIEW_FORM_5_6_BANDS,
} from '@/lib/grading'

const RELEASED = new Set(['APPROVED', 'PUBLISHED', 'LOCKED'])

export type BestStudentRow = {
  name: string
  className: string
  average: number
  grade: string
}

export type BestSubjectRow = {
  subject: string
  teacher: string
  passRate: number
  average: number
}

export type ClassBoardStudent = {
  name: string
  average: number
  grade: string
  as: number
  bs: number
  cs: number
}

export type ClassBoard = {
  className: string
  students: ClassBoardStudent[]
}

export type DashboardHighlights = {
  /** Number one in each class, ordered from the youngest class up to Form 6. */
  students: BestStudentRow[]
  /** Up to five learners per class, same order. */
  classBoards: ClassBoard[]
  subjects: BestSubjectRow[]
}

export function emptyDashboardHighlights(): DashboardHighlights {
  return { students: [], subjects: [], classBoards: [] }
}

type MarkRow = {
  assessmentId: string
  studentId: string
  score: number
  grade?: string | null
}

type AssessmentRow = {
  id: string
  type?: string
  classId?: string
  termId?: string
  subjectId?: string
  maxScore?: number
  status?: string
}

type ClassRow = { id: string; educationLevelId?: string; level?: string; name?: string }
type StudentRow = {
  id: string
  status?: string
  firstName?: string
  lastName?: string
  educationLevelId?: string
  classId?: string
}
type TermRow = { id: string; academicYearId: string; sequence: number; startDate?: string }
type YearRow = { id: string; startDate?: string }
type SubjectRow = { id: string; name?: string; teacherIds?: string[] }
type StaffRow = {
  id: string
  firstName?: string
  lastName?: string
  status?: string
  subjectIds?: string[]
}

type Scored = {
  rank: string
  stage: AcademicLevelName
  studentId: string
  classId?: string
  subjectId: string
  standing: ResultStanding
  percent: number
  grade?: string | null
}

function gradeLabel(stage: AcademicLevelName, percent: number): string {
  if (stage === 'Primary') return `${unitFromPercent(percent, DEFAULT_PRIMARY_UNIT_BANDS)} units`
  const bands = stage === 'A-Level' ? PREVIEW_FORM_5_6_BANDS : PREVIEW_FORM_1_4_BANDS
  return gradeFromPercent(percent, bands)
}

function mean(values: number[]): number {
  if (values.length === 0) return 0
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

/** Top learners and strongest passed subjects from the latest released term. */
export function summarizeDashboardHighlights(input: {
  marks: MarkRow[]
  assessments: AssessmentRow[]
  classes: ClassRow[]
  students: StudentRow[]
  terms: TermRow[]
  years: YearRow[]
  subjects: SubjectRow[]
  staff: StaffRow[]
}): DashboardHighlights {
  const assessmentById = new Map(input.assessments.map((row) => [row.id, row]))
  const classById = new Map(input.classes.map((row) => [row.id, row]))
  const studentById = new Map(input.students.map((row) => [row.id, row]))
  const subjectById = new Map(input.subjects.map((row) => [row.id, row]))
  const termById = new Map(input.terms.map((row) => [row.id, row]))
  const yearStart = new Map(input.years.map((row) => [row.id, row.startDate || '']))

  const scored: Scored[] = []
  for (const mark of input.marks) {
    const assessment = assessmentById.get(mark.assessmentId)
    if (!assessment) continue
    if ((assessment.type || '').toUpperCase() !== 'TERMLY') continue
    if (!RELEASED.has((assessment.status || '').toUpperCase())) continue
    const student = studentById.get(mark.studentId)
    if (!student || student.status !== 'ACTIVE') continue
    const cls = assessment.classId ? classById.get(assessment.classId) : undefined
    const stage = schoolStageForLevel(
      cls?.educationLevelId || cls?.level || cls?.name || student.educationLevelId,
    )
    if (!stage) continue
    const standing = standingForResult(stage, mark.grade, mark.score, assessment.maxScore ?? 100)
    if (!standing) continue
    const maxScore = assessment.maxScore && assessment.maxScore > 0 ? assessment.maxScore : 100
    const percent = Math.max(0, Math.min(100, (Math.max(0, mark.score) / maxScore) * 100))
    const term = assessment.termId ? termById.get(assessment.termId) : undefined
    const start = term ? yearStart.get(term.academicYearId) || term.startDate || '0000' : '0000'
    const sequence = String(term?.sequence ?? 0).padStart(2, '0')
    scored.push({
      rank: `${start}:${sequence}`,
      stage,
      studentId: mark.studentId,
      classId: assessment.classId || student.classId,
      subjectId: assessment.subjectId || '',
      standing,
      percent,
      grade: mark.grade,
    })
  }

  if (scored.length === 0) return emptyDashboardHighlights()
  const latest = scored.reduce((best, row) => (row.rank > best ? row.rank : best), scored[0]?.rank ?? '')
  const current = scored.filter((row) => row.rank === latest)

  const byStudent = new Map<string, Scored[]>()
  const bySubject = new Map<string, Scored[]>()
  for (const row of current) {
    const students = byStudent.get(row.studentId) ?? []
    students.push(row)
    byStudent.set(row.studentId, students)
    if (!row.subjectId) continue
    const subjects = bySubject.get(row.subjectId) ?? []
    subjects.push(row)
    bySubject.set(row.subjectId, subjects)
  }

  const classBoards = classBoardsFrom(byStudent, studentById, classById)
  const students: BestStudentRow[] = classBoards.map((board) => {
    const top = board.students[0]
    return {
      name: top?.name || 'Learner',
      className: board.className,
      average: top?.average ?? 0,
      grade: top?.grade || '',
    }
  })

  const subjects: BestSubjectRow[] = [...bySubject.entries()]
    .map(([subjectId, rows]) => {
      const passed = rows.filter((row) => row.standing !== 'fail').length
      const passRate = Math.round((passed / rows.length) * 100)
      return {
        subjectId,
        subject: subjectById.get(subjectId)?.name || 'Subject',
        teacher: teacherLabel(subjectId, subjectById.get(subjectId), input.staff),
        passRate,
        passed,
        average: mean(rows.map((row) => row.percent)),
      }
    })
    .filter((row) => row.passRate > 0)
    .sort((a, b) => b.passRate - a.passRate || b.passed - a.passed || b.average - a.average)
    .slice(0, 5)
    .map(({ subject, teacher, passRate, average }) => ({ subject, teacher, passRate, average }))

  return { students, classBoards, subjects }
}

function classBoardsFrom(
  byStudent: Map<string, Scored[]>,
  studentById: Map<string, StudentRow>,
  classById: Map<string, ClassRow>,
): ClassBoard[] {
  type Bucket = { className: string; classOrder: number; students: ClassBoardStudent[] }
  const buckets = new Map<string, Bucket>()

  for (const [studentId, rows] of byStudent) {
    const student = studentById.get(studentId)
    const classId = rows.find((row) => row.classId)?.classId || student?.classId || 'unknown'
    const cls = classById.get(classId)
    const className = cls?.name || 'Class not set'
    const stageCounts = new Map<AcademicLevelName, number>()
    for (const row of rows) stageCounts.set(row.stage, (stageCounts.get(row.stage) ?? 0) + 1)
    const stage = [...stageCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'High school'
    const average = mean(rows.map((row) => row.percent))
    const letters = { as: 0, bs: 0, cs: 0 }
    for (const row of rows) {
      const letter = abcLetter(row.stage, row.grade, row.percent)
      if (letter === 'A') letters.as += 1
      else if (letter === 'B') letters.bs += 1
      else if (letter === 'C') letters.cs += 1
    }
    const bucket = buckets.get(classId) ?? {
      className,
      classOrder: classOrder(cls, className),
      students: [],
    }
    bucket.students.push({
      name: [student?.firstName, student?.lastName].filter(Boolean).join(' ').trim() || 'Learner',
      average,
      grade: gradeLabel(stage, average),
      ...letters,
    })
    buckets.set(classId, bucket)
  }

  return [...buckets.values()]
    .sort((a, b) => a.classOrder - b.classOrder || a.className.localeCompare(b.className))
    .map((bucket) => ({
      className: bucket.className,
      students: bucket.students
        .sort((a, b) => b.average - a.average || a.name.localeCompare(b.name))
        .slice(0, 5)
        .map(({ name, average, grade, as, bs, cs }) => ({ name, average, grade, as, bs, cs })),
    }))
}

function classOrder(cls: ClassRow | undefined, className: string): number {
  const id = resolveEducationLevelId(cls?.educationLevelId || cls?.level || cls?.name || className)
  const sequence = EDUCATION_LEVELS.find((level) => level.id === id)?.sequence
  return sequence ?? 99
}

function abcLetter(
  stage: AcademicLevelName,
  grade: string | null | undefined,
  percent: number,
): 'A' | 'B' | 'C' | null {
  const unit = unitNumberFromLabel(grade)
  if (stage === 'Primary' && unit != null) {
    if (unit >= 9) return 'A'
    if (unit === 8) return 'B'
    if (unit === 7) return 'C'
    return null
  }
  const letter = (grade ?? '').trim().toUpperCase().replace(/[^A-Z]/g, '')
  if (letter === 'A' || letter === 'B' || letter === 'C') return letter
  if (stage === 'Primary') {
    const derived = unitFromPercent(percent, DEFAULT_PRIMARY_UNIT_BANDS)
    if (derived >= 9) return 'A'
    if (derived === 8) return 'B'
    if (derived === 7) return 'C'
    return null
  }
  const derived = gradeFromPercent(
    percent,
    stage === 'A-Level' ? PREVIEW_FORM_5_6_BANDS : PREVIEW_FORM_1_4_BANDS,
  )
  if (derived === 'A' || derived === 'B' || derived === 'C') return derived
  return null
}

function teacherLabel(
  subjectId: string,
  subject: SubjectRow | undefined,
  staff: StaffRow[],
): string {
  const assigned = new Set(subject?.teacherIds ?? [])
  const names: string[] = []
  for (const member of staff) {
    if (member.status && member.status !== 'ACTIVE') continue
    const teaches =
      assigned.has(member.id) || (member.subjectIds ?? []).includes(subjectId)
    if (!teaches) continue
    const name = [member.firstName, member.lastName].filter(Boolean).join(' ').trim()
    if (name && !names.includes(name)) names.push(name)
  }
  if (names.length === 0) return 'Teacher not assigned'
  if (names.length <= 2) return names.join(', ')
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`
}
