import { describe, expect, it } from 'vitest'
import { summarizeDashboardHighlights } from '@/lib/dashboard-highlights'

const base = {
  years: [{ id: 'ay-2026', startDate: '2026-09-01' }],
  terms: [
    { id: 't1', academicYearId: 'ay-2026', sequence: 1, startDate: '2026-09-01' },
    { id: 't-old', academicYearId: 'ay-2025', sequence: 3, startDate: '2026-05-01' },
  ],
  classes: [
    { id: 'g6', name: 'Grade 6', educationLevelId: 'grade-6' },
    { id: 'f2', name: 'Form 2 Eagle', educationLevelId: 'form-2' },
  ],
  students: [
    { id: 's-high', status: 'ACTIVE', firstName: 'Tendai', lastName: 'Moyo', classId: 'f2' },
    { id: 's-mid', status: 'ACTIVE', firstName: 'Rudo', lastName: 'Ncube', classId: 'f2' },
    { id: 's-old', status: 'ACTIVE', firstName: 'Old', lastName: 'Result', classId: 'f2' },
    { id: 's-g6', status: 'ACTIVE', firstName: 'Tariro', lastName: 'Dube', classId: 'g6' },
  ],
  subjects: [
    { id: 'math', name: 'Mathematics', teacherIds: ['t-math'] },
    { id: 'eng', name: 'English' },
  ],
  staff: [
    { id: 't-math', firstName: 'Grace', lastName: 'Dube', status: 'ACTIVE', subjectIds: ['math'] },
    { id: 't-eng', firstName: 'Peter', lastName: 'Sibanda', status: 'ACTIVE', subjectIds: ['eng'] },
  ],
}

describe('dashboard highlights', () => {
  it('ranks the latest released term and names the subject teacher', () => {
    const rows = summarizeDashboardHighlights({
      ...base,
      assessments: [
        {
          id: 'a-math',
          type: 'TERMLY',
          status: 'PUBLISHED',
          classId: 'f2',
          termId: 't1',
          subjectId: 'math',
          maxScore: 100,
        },
        {
          id: 'a-eng',
          type: 'TERMLY',
          status: 'PUBLISHED',
          classId: 'f2',
          termId: 't1',
          subjectId: 'eng',
          maxScore: 100,
        },
        {
          id: 'a-old',
          type: 'TERMLY',
          status: 'PUBLISHED',
          classId: 'f2',
          termId: 't-old',
          subjectId: 'math',
          maxScore: 100,
        },
        {
          id: 'a-g6',
          type: 'TERMLY',
          status: 'PUBLISHED',
          classId: 'g6',
          termId: 't1',
          subjectId: 'math',
          maxScore: 100,
        },
      ],
      marks: [
        { assessmentId: 'a-math', studentId: 's-high', score: 90, grade: 'A' },
        { assessmentId: 'a-eng', studentId: 's-high', score: 80, grade: 'B' },
        { assessmentId: 'a-math', studentId: 's-mid', score: 55, grade: 'C' },
        { assessmentId: 'a-eng', studentId: 's-mid', score: 30, grade: 'U' },
        { assessmentId: 'a-old', studentId: 's-old', score: 99, grade: 'A' },
        { assessmentId: 'a-g6', studentId: 's-g6', score: 88, grade: '8' },
      ],
    })

    expect(rows.students.map((row) => `${row.className}:${row.name}`)).toEqual([
      'Grade 6:Tariro Dube',
      'Form 2 Eagle:Tendai Moyo',
    ])
    expect(rows.classBoards[1]?.students[0]).toMatchObject({ as: 1, bs: 1, cs: 0, average: 85 })
    expect(rows.classBoards[1]?.students.map((row) => row.name)).toEqual(['Tendai Moyo', 'Rudo Ncube'])
    expect(rows.subjects[0]).toMatchObject({
      subject: 'Mathematics',
      teacher: 'Grace Dube',
      passRate: 100,
    })
    expect(rows.subjects.map((row) => row.subject)).toContain('English')
  })
})
