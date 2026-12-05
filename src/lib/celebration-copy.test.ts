import { describe, expect, it } from 'vitest'
import { celebrationAudience, celebrationCopy } from '@/lib/celebration-copy'

describe('celebration copy', () => {
  it('gives each role its own message', () => {
    const admin = celebrationCopy('admin')
    const teacher = celebrationCopy('teacher')
    const student = celebrationCopy('student', 'Form 2 Eagle')
    expect(admin.body).toContain('Lead them well')
    expect(teacher.body).toContain('Teach your best')
    expect(student.body).toContain('Form 2 Eagle')
    expect(new Set([admin.body, teacher.body, student.body]).size).toBe(3)
  })

  it('maps signed-in roles to an audience', () => {
    expect(celebrationAudience('SCHOOL_ADMIN')).toBe('admin')
    expect(celebrationAudience('PRINCIPAL')).toBe('admin')
    expect(celebrationAudience('TEACHER')).toBe('teacher')
    expect(celebrationAudience('STUDENT')).toBe('student')
    expect(celebrationAudience('PARENT')).toBeNull()
    expect(celebrationAudience('REGISTRAR')).toBeNull()
  })
})
