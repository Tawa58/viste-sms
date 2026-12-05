import { describe, expect, it } from 'vitest'
import { buildPreviousTermResults } from '@/lib/previous-term-results'

const catalog = {
  subjects: [{ id: 'eng', name: 'English' }],
  classes: [
    { id: 'f1', name: 'Form 1 Eagle' },
    { id: 'f2', name: 'Form 2 Eagle' },
  ],
  terms: [
    { id: 't1', name: 'Term 1', sequence: 1, academicYearId: 'ay-2025' },
    { id: 't2', name: 'Term 2', sequence: 2, academicYearId: 'ay-2025' },
    { id: 't3', name: 'Term 3', sequence: 3, academicYearId: 'ay-2025' },
  ],
  years: [{ id: 'ay-2025', name: '2025/2026', startDate: '2025-09-01' }],
}

describe('buildPreviousTermResults', () => {
  it('keeps the three end-of-term results from the class the learner left', () => {
    const sheets = buildPreviousTermResults({
      currentClassId: 'f2',
      releasedOnly: false,
      marks: [
        { assessmentId: 'daily', score: 8, grade: 'A' },
        { assessmentId: 'monthly', score: 60, grade: 'C' },
        { assessmentId: 'term1', score: 70, grade: 'B' },
        { assessmentId: 'term3', score: 80, grade: 'A' },
        { assessmentId: 'current', score: 90, grade: 'A' },
      ],
      assessments: [
        { id: 'daily', type: 'DAILY', classId: 'f1', termId: 't1', subjectId: 'eng', maxScore: 10, status: 'PUBLISHED', name: 'Daily' },
        { id: 'monthly', type: 'MONTHLY', classId: 'f1', termId: 't1', subjectId: 'eng', maxScore: 100, status: 'PUBLISHED', name: 'Monthly' },
        { id: 'term1', type: 'TERMLY', classId: 'f1', termId: 't1', subjectId: 'eng', maxScore: 100, status: 'PUBLISHED', name: 'End of term' },
        { id: 'term3', type: 'TERMLY', classId: 'f1', termId: 't3', subjectId: 'eng', maxScore: 100, status: 'APPROVED', name: 'End of term' },
        { id: 'current', type: 'TERMLY', classId: 'f2', termId: 't2', subjectId: 'eng', maxScore: 100, status: 'PUBLISHED', name: 'End of term' },
      ],
      ...catalog,
    })
    expect(sheets.map((sheet) => sheet.termName)).toEqual(['Term 1', 'Term 3'])
    expect(sheets.every((sheet) => sheet.className === 'Form 1 Eagle')).toBe(true)
    expect(sheets[0]?.subjects[0]?.grade).toBe('B')
  })
})
