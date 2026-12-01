import { describe, expect, it } from 'vitest'
import { resolveResultsAccess } from '@/lib/fees'

describe('resolveResultsAccess', () => {
  it('opens results when the school has not saved this choice yet', () => {
    expect(resolveResultsAccess({})).toEqual({
      allowResultsWithUnpaidFees: true,
      blockResultsWhenFeesOutstanding: false,
    })
  })

  it('keeps results open when the school allows unpaid viewers', () => {
    expect(resolveResultsAccess({ allowResultsWithUnpaidFees: true })).toEqual({
      allowResultsWithUnpaidFees: true,
      blockResultsWhenFeesOutstanding: false,
    })
  })

  it('hides results when the school turns the lock back on', () => {
    expect(resolveResultsAccess({ allowResultsWithUnpaidFees: false })).toEqual({
      allowResultsWithUnpaidFees: false,
      blockResultsWhenFeesOutstanding: true,
    })
  })
})
