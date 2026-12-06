import 'server-only'

import {
  emptyAcademicLevels,
  summarizeAcademicPerformance,
  type AcademicLevelRow,
} from '@/lib/academic-performance'
import {
  emptyDashboardHighlights,
  summarizeDashboardHighlights,
  type DashboardHighlights,
} from '@/lib/dashboard-highlights'
import { remember } from '@/server/http/memo'
import { queryAllCollection } from '@/server/repositories/firestore-repo'
import type { AcademicYear, Assessment, Mark, SchoolClass, Staff, Student, Subject, Term } from '@/types'

type AcademicBundle = {
  levels: AcademicLevelRow[]
  highlights: DashboardHighlights
}

async function loadAcademicBundle(): Promise<AcademicBundle> {
  return remember('dashboard:academic-bundle', 60_000, async () => {
    try {
      const [students, classes, assessments, marks, terms, years, subjects, staff] = await Promise.all([
        queryAllCollection<Student>('students', { max: 3000 }),
        queryAllCollection<SchoolClass>('classes', { max: 400 }),
        queryAllCollection<Assessment>('assessments', { max: 2000 }),
        queryAllCollection<Mark>('marks', { max: 5000 }),
        queryAllCollection<Term>('terms', { max: 40 }),
        queryAllCollection<AcademicYear>('academicYears', { max: 20 }),
        queryAllCollection<Subject>('subjects', { max: 400 }),
        queryAllCollection<Staff>('staff', { max: 400 }),
      ])
      const shared = { marks, assessments, classes, students, terms, years }
      return {
        levels: summarizeAcademicPerformance(shared),
        highlights: summarizeDashboardHighlights({ ...shared, subjects, staff }),
      }
    } catch (err) {
      console.error('[dashboard] academic performance', err)
      return { levels: emptyAcademicLevels(), highlights: emptyDashboardHighlights() }
    }
  })
}

export async function loadAcademicLevelPerformance(): Promise<AcademicLevelRow[]> {
  return (await loadAcademicBundle()).levels
}

export async function loadDashboardHighlights(): Promise<DashboardHighlights> {
  return (await loadAcademicBundle()).highlights
}
