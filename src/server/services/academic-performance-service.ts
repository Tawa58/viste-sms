import 'server-only'

import {
  emptyAcademicLevels,
  summarizeAcademicPerformance,
  type AcademicLevelRow,
} from '@/lib/academic-performance'
import { remember } from '@/server/http/memo'
import { queryAllCollection } from '@/server/repositories/firestore-repo'
import type { AcademicYear, Assessment, Mark, SchoolClass, Student, Term } from '@/types'

export async function loadAcademicLevelPerformance(): Promise<AcademicLevelRow[]> {
  return remember('dashboard:academic-levels', 60_000, async () => {
    try {
      const [students, classes, assessments, marks, terms, years] = await Promise.all([
        queryAllCollection<Student>('students', { max: 3000 }),
        queryAllCollection<SchoolClass>('classes', { max: 400 }),
        queryAllCollection<Assessment>('assessments', { max: 2000 }),
        queryAllCollection<Mark>('marks', { max: 5000 }),
        queryAllCollection<Term>('terms', { max: 40 }),
        queryAllCollection<AcademicYear>('academicYears', { max: 20 }),
      ])
      return summarizeAcademicPerformance({
        marks,
        assessments,
        classes,
        students,
        terms,
        years,
      })
    } catch (err) {
      console.error('[dashboard] academic performance', err)
      return emptyAcademicLevels()
    }
  })
}
