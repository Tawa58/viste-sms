import { describe, expect, it } from 'vitest'
import { planYearPromotion, promotedClassName } from '@/lib/year-promotion'

const year = 'ay-2025'

function student(id: string, classId: string, lastPromotionYearId?: string) {
  return {
    id,
    firstName: 'A',
    lastName: id,
    status: 'ACTIVE',
    classId,
    lastPromotionYearId,
  }
}

describe('planYearPromotion', () => {
  it('moves Form 1 Eagle into the existing Form 2 Eagle class', () => {
    const plan = planYearPromotion({
      academicYearId: year,
      students: [student('s1', 'c1')],
      classes: [
        { id: 'c1', name: 'Form 1 Eagle', educationLevelId: 'form-1' },
        { id: 'c2', name: 'Form 2 Eagle', educationLevelId: 'form-2' },
      ],
    })
    expect(plan.moves[0]).toMatchObject({
      action: 'PROMOTE',
      toClassId: 'c2',
      toClassName: 'Form 2 Eagle',
      createsClass: false,
    })
    expect(plan.classesToCreate).toEqual([])
  })

  it('names the next class Form 2 Eagle when that class does not exist yet', () => {
    expect(promotedClassName('Form 1 Eagle', 'form-1', 'form-2')).toBe('Form 2 Eagle')
    const plan = planYearPromotion({
      academicYearId: year,
      students: [student('s1', 'c1')],
      classes: [{ id: 'c1', name: 'Form 1 Eagle', educationLevelId: 'form-1', subjectIds: ['eng'] }],
    })
    expect(plan.moves[0]).toMatchObject({
      action: 'PROMOTE',
      toClassName: 'Form 2 Eagle',
      createsClass: true,
    })
    expect(plan.classesToCreate[0]).toMatchObject({
      name: 'Form 2 Eagle',
      educationLevelId: 'form-2',
      subjectIds: ['eng'],
    })
  })

  it('keeps the stream token from Grade 7 into Form 1 and from ECD B into Grade 1', () => {
    const plan = planYearPromotion({
      academicYearId: year,
      students: [student('g', 'g7'), student('e', 'ecd')],
      classes: [
        { id: 'g7', name: 'Grade 7 Blue', educationLevelId: 'grade-7' },
        { id: 'f1', name: 'Form 1 Blue', educationLevelId: 'form-1' },
        { id: 'ecd', name: 'ECD B Lions', educationLevelId: 'ecd-b' },
        { id: 'gr', name: 'Grade 1 Lions', educationLevelId: 'grade-1' },
      ],
    })
    expect(plan.moves.find((m) => m.studentId === 'g')).toMatchObject({ toClassId: 'f1' })
    expect(plan.moves.find((m) => m.studentId === 'e')).toMatchObject({ toClassId: 'gr' })
  })

  it('finishes Form 6 without deleting the learner', () => {
    const plan = planYearPromotion({
      academicYearId: year,
      students: [student('s1', 'f6')],
      classes: [{ id: 'f6', name: 'Form 6 Eagle', educationLevelId: 'form-6' }],
    })
    expect(plan.moves[0].action).toBe('GRADUATE')
    expect(plan.moves[0].fromClassId).toBe('f6')
  })

  it('turns Form 1A into Form 2A and ECD A into ECD B', () => {
    expect(promotedClassName('Form 1A', 'form-1', 'form-2')).toBe('Form 2A')
    expect(promotedClassName('ECD A', 'ecd-a', 'ecd-b')).toBe('ECD B')
  })

  it('does not move a learner twice in the same academic year', () => {
    const plan = planYearPromotion({
      academicYearId: year,
      students: [student('s1', 'c2', year)],
      classes: [
        { id: 'c1', name: 'Form 1 Eagle', educationLevelId: 'form-1' },
        { id: 'c2', name: 'Form 2 Eagle', educationLevelId: 'form-2' },
      ],
    })
    expect(plan.moves[0].action).toBe('SKIP')
  })
})
