import { describe, expect, it } from 'vitest'
import { schoolStageForLevel, standingForResult, summarizeAcademicPerformance } from '@/lib/academic-performance'

describe('academic performance stages', () => {
  it('splits primary, high school, and A-Level', () => {
    expect(schoolStageForLevel('grade-4')).toBe('Primary')
    expect(schoolStageForLevel('Form 2 Eagle')).toBe('High school')
    expect(schoolStageForLevel('form-6')).toBe('A-Level')
    expect(schoolStageForLevel('ecd-a')).toBeNull()
  })

  it('reads credit, pass, and fail on each scale', () => {
    expect(standingForResult('Primary', '8 units')).toBe('credit')
    expect(standingForResult('Primary', '5')).toBe('pass')
    expect(standingForResult('Primary', '2 units')).toBe('fail')
    expect(standingForResult('High school', 'A')).toBe('credit')
    expect(standingForResult('High school', 'D')).toBe('pass')
    expect(standingForResult('High school', 'U')).toBe('fail')
    expect(standingForResult('A-Level', 'E')).toBe('pass')
    expect(standingForResult('A-Level', 'F')).toBe('fail')
    expect(standingForResult('A-Level', 'O')).toBe('fail')
  })

  it('counts each active learner once from the latest released term', () => {
    const rows = summarizeAcademicPerformance({
      years: [{ id: 'ay-2026', startDate: '2026-09-01' }],
      terms: [
        { id: 't1', academicYearId: 'ay-2026', sequence: 1, startDate: '2026-09-01' },
        { id: 't-old', academicYearId: 'ay-2025', sequence: 3, startDate: '2026-05-01' },
      ],
      classes: [
        { id: 'g4', educationLevelId: 'grade-4', name: 'Grade 4' },
        { id: 'f2', name: 'Form 2 Eagle' },
        { id: 'f5', educationLevelId: 'form-5', name: 'Form 5' },
      ],
      students: [
        { id: 'p-credit', status: 'ACTIVE' },
        { id: 'p-fail', status: 'ACTIVE' },
        { id: 'h-pass', status: 'ACTIVE' },
        { id: 'a-fail', status: 'ACTIVE' },
        { id: 'left', status: 'WITHDRAWN' },
      ],
      assessments: [
        { id: 'old', type: 'TERMLY', classId: 'g4', termId: 't-old', status: 'PUBLISHED', maxScore: 100 },
        { id: 'pri', type: 'TERMLY', classId: 'g4', termId: 't1', status: 'PUBLISHED', maxScore: 100 },
        { id: 'high', type: 'TERMLY', classId: 'f2', termId: 't1', status: 'LOCKED', maxScore: 100 },
        { id: 'alevel', type: 'TERMLY', classId: 'f5', termId: 't1', status: 'APPROVED', maxScore: 100 },
        { id: 'daily', type: 'DAILY', classId: 'f2', termId: 't1', status: 'PUBLISHED', maxScore: 10 },
      ],
      marks: [
        { assessmentId: 'old', studentId: 'p-credit', score: 20, grade: '2' },
        { assessmentId: 'pri', studentId: 'p-credit', score: 90, grade: '9' },
        { assessmentId: 'pri', studentId: 'p-credit', score: 84, grade: '8' },
        { assessmentId: 'pri', studentId: 'p-fail', score: 15, grade: '1' },
        { assessmentId: 'pri', studentId: 'p-fail', score: 22, grade: '2' },
        { assessmentId: 'high', studentId: 'h-pass', score: 55, grade: 'D' },
        { assessmentId: 'high', studentId: 'h-pass', score: 48, grade: 'E' },
        { assessmentId: 'alevel', studentId: 'a-fail', score: 18, grade: 'O' },
        { assessmentId: 'alevel', studentId: 'a-fail', score: 25, grade: 'F' },
        { assessmentId: 'daily', studentId: 'h-pass', score: 2, grade: 'U' },
        { assessmentId: 'pri', studentId: 'left', score: 10, grade: '1' },
      ],
    })

    expect(rows).toEqual([
      { level: 'Primary', credit: 1, pass: 0, fail: 1 },
      { level: 'High school', credit: 0, pass: 1, fail: 0 },
      { level: 'A-Level', credit: 0, pass: 0, fail: 1 },
    ])
  })
})
