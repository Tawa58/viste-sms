import { gradeFromPercent, unitFromPercent, unitNumberFromLabel, DEFAULT_PRIMARY_UNIT_BANDS, PREVIEW_FORM_1_4_BANDS, PREVIEW_FORM_5_6_BANDS } from '@/lib/grading'
import { resolveEducationLevelId } from '@/lib/education-levels'

export const ACADEMIC_LEVELS = ['Primary', 'High school', 'A-Level'] as const

export type AcademicLevelName = (typeof ACADEMIC_LEVELS)[number]

export type ResultStanding = 'credit' | 'pass' | 'fail'

export type AcademicLevelRow = {
  level: AcademicLevelName
  credit: number
  pass: number
  fail: number
}

const RELEASED = new Set(['APPROVED', 'PUBLISHED', 'LOCKED'])
const CREDIT_LETTERS = new Set(['A', 'B', 'C'])
const PASS_LETTERS = new Set(['D', 'E'])
const FAIL_LETTERS = new Set(['U', 'F', 'O'])

export function schoolStageForLevel(raw: string | undefined | null): AcademicLevelName | null {
  const id = resolveEducationLevelId(raw)
  if (!id) return null
  if (/^grade-[1-7]$/.test(id)) return 'Primary'
  if (id === 'form-5' || id === 'form-6') return 'A-Level'
  if (id === 'form-1' || id === 'form-2' || id === 'form-3' || id === 'form-4') return 'High school'
  return null
}

export function standingForResult(
  stage: AcademicLevelName,
  grade: string | undefined | null,
  score = 0,
  maxScore = 100,
): ResultStanding | null {
  const fromLabel = standingFromLabel(stage, grade)
  if (fromLabel) return fromLabel
  if (!(maxScore > 0) && !(score > 0)) return null
  const percent = Math.max(0, Math.min(100, (Math.max(0, score) / (maxScore > 0 ? maxScore : 100)) * 100))
  const derived =
    stage === 'Primary'
      ? String(unitFromPercent(percent, DEFAULT_PRIMARY_UNIT_BANDS))
      : gradeFromPercent(percent, stage === 'A-Level' ? PREVIEW_FORM_5_6_BANDS : PREVIEW_FORM_1_4_BANDS)
  return standingFromLabel(stage, derived)
}

function standingFromLabel(stage: AcademicLevelName, grade: string | undefined | null): ResultStanding | null {
  const unit = unitNumberFromLabel(grade)
  if (stage === 'Primary' && unit != null) {
    if (unit >= 7) return 'credit'
    if (unit >= 4) return 'pass'
    return 'fail'
  }
  const letter = (grade ?? '').trim().toUpperCase().replace(/[^A-Z]/g, '')
  if (!letter) return null
  if (CREDIT_LETTERS.has(letter)) return 'credit'
  if (PASS_LETTERS.has(letter)) return 'pass'
  if (FAIL_LETTERS.has(letter)) return 'fail'
  return null
}

function rollup(standings: ResultStanding[]): ResultStanding | null {
  if (standings.length === 0) return null
  let credit = 0
  let pass = 0
  let fail = 0
  for (const standing of standings) {
    if (standing === 'credit') credit += 1
    else if (standing === 'pass') pass += 1
    else fail += 1
  }
  if (fail > credit + pass) return 'fail'
  if (credit > 0 && credit >= pass) return 'credit'
  return 'pass'
}

export function emptyAcademicLevels(): AcademicLevelRow[] {
  return ACADEMIC_LEVELS.map((level) => ({ level, credit: 0, pass: 0, fail: 0 }))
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
  maxScore?: number
  status?: string
}

type ClassRow = { id: string; educationLevelId?: string; level?: string; name?: string }
type StudentRow = { id: string; status?: string; educationLevelId?: string; classId?: string }
type TermRow = { id: string; academicYearId: string; sequence: number; startDate?: string }
type YearRow = { id: string; startDate?: string }

/** One row per stage. Each active learner is counted once from the latest released term. */
export function summarizeAcademicPerformance(input: {
  marks: MarkRow[]
  assessments: AssessmentRow[]
  classes: ClassRow[]
  students: StudentRow[]
  terms: TermRow[]
  years: YearRow[]
}): AcademicLevelRow[] {
  const rows = emptyAcademicLevels()
  const byLevel = new Map(rows.map((row) => [row.level, row]))
  const assessmentById = new Map(input.assessments.map((row) => [row.id, row]))
  const classById = new Map(input.classes.map((row) => [row.id, row]))
  const studentById = new Map(input.students.map((row) => [row.id, row]))
  const termById = new Map(input.terms.map((row) => [row.id, row]))
  const yearStart = new Map(input.years.map((row) => [row.id, row.startDate || '']))

  const ranked: { rank: string; stage: AcademicLevelName; studentId: string; standing: ResultStanding }[] = []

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
    const term = assessment.termId ? termById.get(assessment.termId) : undefined
    const start = term ? yearStart.get(term.academicYearId) || term.startDate || '0000' : '0000'
    const sequence = String(term?.sequence ?? 0).padStart(2, '0')
    ranked.push({ rank: `${start}:${sequence}`, stage, studentId: mark.studentId, standing })
  }

  if (ranked.length === 0) return rows
  const latest = ranked.reduce((best, row) => (row.rank > best ? row.rank : best), ranked[0]?.rank ?? '')
  const grouped = new Map<string, ResultStanding[]>()
  for (const row of ranked) {
    if (row.rank !== latest) continue
    const key = `${row.stage}:${row.studentId}`
    const list = grouped.get(key) ?? []
    list.push(row.standing)
    grouped.set(key, list)
  }
  for (const [key, standings] of grouped) {
    const stage = key.slice(0, key.indexOf(':')) as AcademicLevelName
    const overall = rollup(standings)
    const bucket = byLevel.get(stage)
    if (!overall || !bucket) continue
    bucket[overall] += 1
  }
  return rows
}
