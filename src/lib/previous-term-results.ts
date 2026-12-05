export interface PreviousTermSubject {
  subject: string
  score: number
  maxScore: number
  grade: string
  breakdown?: string
}

export interface PreviousTermSheet {
  academicYearId: string
  academicYearName: string
  yearSort: string
  termId: string
  termName: string
  termSequence: number
  classId: string
  className: string
  subjects: PreviousTermSubject[]
}

const STUDENT_RELEASED = new Set(['PUBLISHED', 'LOCKED'])
const STAFF_VISIBLE = new Set(['APPROVED', 'PUBLISHED', 'LOCKED'])

export function buildPreviousTermResults(input: {
  currentClassId: string
  releasedOnly: boolean
  marks: { assessmentId: string; score: number; grade: string; breakdown?: string }[]
  assessments: {
    id: string
    type: string
    classId?: string
    termId?: string
    subjectId: string
    maxScore: number
    status?: string
    name: string
  }[]
  subjects: { id: string; name: string }[]
  classes: { id: string; name: string }[]
  terms: { id: string; name: string; sequence: number; academicYearId: string }[]
  years: { id: string; name: string; startDate: string }[]
}): PreviousTermSheet[] {
  const markByAssessment = new Map(input.marks.map((mark) => [mark.assessmentId, mark]))
  const subjectName = new Map(input.subjects.map((subject) => [subject.id, subject.name]))
  const className = new Map(input.classes.map((cls) => [cls.id, cls.name]))
  const termById = new Map(input.terms.map((term) => [term.id, term]))
  const yearById = new Map(input.years.map((year) => [year.id, year]))
  const grouped = new Map<string, PreviousTermSheet>()

  for (const assessment of input.assessments) {
    if (assessment.type !== 'TERMLY') continue
    const classId = assessment.classId
    if (!classId || classId === input.currentClassId) continue
    const allowed = input.releasedOnly ? STUDENT_RELEASED : STAFF_VISIBLE
    if (assessment.status && !allowed.has(assessment.status)) continue
    if (input.releasedOnly && !assessment.status) continue
    const mark = markByAssessment.get(assessment.id)
    if (!mark) continue
    const term = assessment.termId ? termById.get(assessment.termId) : undefined
    const year = term ? yearById.get(term.academicYearId) : undefined
    const academicYearId = term?.academicYearId || 'unknown-year'
    const termId = term?.id || assessment.termId || 'unknown-term'
    const key = `${academicYearId}:${termId}:${classId}`
    const sheet = grouped.get(key) ?? {
      academicYearId,
      academicYearName: year?.name || 'Earlier year',
      yearSort: year?.startDate || '0000',
      termId,
      termName: term?.name || 'End of term',
      termSequence: term?.sequence || 99,
      classId,
      className: className.get(classId) || 'Previous class',
      subjects: [],
    }
    sheet.subjects.push({
      subject: subjectName.get(assessment.subjectId) || assessment.name || 'Subject',
      score: mark.score,
      maxScore: assessment.maxScore,
      grade: mark.grade,
      breakdown: mark.breakdown,
    })
    grouped.set(key, sheet)
  }

  return [...grouped.values()]
    .map((sheet) => ({
      ...sheet,
      subjects: [...sheet.subjects].sort((a, b) => a.subject.localeCompare(b.subject)),
    }))
    .sort(
      (a, b) =>
        a.yearSort.localeCompare(b.yearSort) ||
        a.academicYearName.localeCompare(b.academicYearName) ||
        a.termSequence - b.termSequence ||
        a.className.localeCompare(b.className),
    )
}

export interface PreviousResultsView {
  studentId: string
  studentNumber: string
  studentName: string
  currentClassName: string
  locked: boolean
  years: {
    academicYearId: string
    academicYearName: string
    terms: PreviousTermSheet[]
  }[]
}

export function groupPreviousYears(sheets: PreviousTermSheet[]) {
  const years: {
    academicYearId: string
    academicYearName: string
    terms: PreviousTermSheet[]
  }[] = []
  for (const sheet of sheets) {
    const current = years[years.length - 1]
    if (!current || current.academicYearId !== sheet.academicYearId) {
      years.push({
        academicYearId: sheet.academicYearId,
        academicYearName: sheet.academicYearName,
        terms: [sheet],
      })
    } else {
      current.terms.push(sheet)
    }
  }
  return years
}
