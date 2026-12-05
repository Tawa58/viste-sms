import type { UserRole } from '@/types'

export type CelebrationAudience = 'admin' | 'teacher' | 'student'

export function celebrationAudience(role: UserRole | string | null | undefined): CelebrationAudience | null {
  if (role === 'SUPER_ADMIN' || role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL') return 'admin'
  if (role === 'TEACHER') return 'teacher'
  if (role === 'STUDENT') return 'student'
  return null
}

export function celebrationCopy(audience: CelebrationAudience, className?: string) {
  if (audience === 'admin') {
    return {
      title: 'Welcome to a new year',
      body: 'Your learners have moved into their next classes. Lead them well this year.',
      note: 'Student numbers stay the same, and each profile keeps last year’s term results.',
    }
  }
  if (audience === 'teacher') {
    return {
      title: 'Welcome to a new year',
      body: 'Your class has moved up. Teach your best this year.',
      note: 'Student numbers stay the same. Last year’s term results stay on each learner’s profile.',
    }
  }
  const classLabel = className ? `, ${className}` : ''
  return {
    title: 'Welcome to a new year',
    body: `Perform your best in your new class${classLabel}.`,
    note: 'Your student number stays the same.',
  }
}
