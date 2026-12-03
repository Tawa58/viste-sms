import { describe, expect, it } from 'vitest'
import { pickReleasedEcdChecklist } from '@/lib/ecd-checklist'

const aiden = {
  studentId: 'stu_aiden',
  termId: 'term-3',
  status: 'PUBLISHED',
  updatedAt: '2026-11-01T00:00:00.000Z',
  ratings: { 'lang-listen-1': 'A' },
}
const kunaishe = {
  studentId: 'stu_kunaishe',
  termId: 'term-3',
  status: 'PUBLISHED',
  updatedAt: '2026-11-02T00:00:00.000Z',
  ratings: { 'lang-listen-1': 'NY' },
}

describe('pickReleasedEcdChecklist', () => {
  it('returns only the requested learner’s released checklist', () => {
    const picked = pickReleasedEcdChecklist([kunaishe, aiden], 'stu_aiden', 'term-3')
    expect(picked?.ratings['lang-listen-1']).toBe('A')
    expect(picked?.studentId).toBe('stu_aiden')
  })

  it('does not fall back to another learner when this learner has no finished sheet', () => {
    expect(
      pickReleasedEcdChecklist(
        [kunaishe, { ...aiden, status: 'DRAFT' }],
        'stu_aiden',
        'term-3',
      ),
    ).toBeNull()
  })

  it('shows a completed checklist without a separate release', () => {
    expect(
      pickReleasedEcdChecklist(
        [{ ...kunaishe, status: 'COMPLETED' }],
        'stu_kunaishe',
        'term-3',
      )?.studentId,
    ).toBe('stu_kunaishe')
  })

  it('hides a denied checklist', () => {
    expect(
      pickReleasedEcdChecklist(
        [{ ...kunaishe, status: 'REJECTED' }],
        'stu_kunaishe',
        'term-3',
      ),
    ).toBeNull()
  })

  it('uses the latest released sheet when the current term has none', () => {
    const earlier = { ...aiden, termId: 'term-2', updatedAt: '2026-06-01T00:00:00.000Z' }
    const later = { ...aiden, termId: 'term-1', updatedAt: '2026-03-01T00:00:00.000Z' }
    expect(
      pickReleasedEcdChecklist([later, kunaishe, earlier], 'stu_aiden', 'term-3')?.termId,
    ).toBe('term-2')
  })
})
