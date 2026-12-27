import { describe, expect, it } from 'vitest'
import { globalRank, rank, score } from '@/lib/game'

describe('scoring', () => {
  it('counts matching answers and ignores undecided props', () => {
    expect(score({ a: 'Y', b: 'N', c: 'O' }, { a: 'Y', b: 'Y' })).toBe(1)
    expect(score({}, { a: 'Y' })).toBe(0)
    expect(score({ a: '' }, { a: '' })).toBe(0)
  })
  it('shares ranks on ties and puts people without picks last', () => {
    const p = (name: string, a: string, b: string, submitted = true) => ({ name, submitted, picks: { a, b } })
    const out = rank([p('none', 'Y', 'Y', false), p('one', 'Y', 'N'), p('two', 'Y', 'Y'), p('uno', 'N', 'Y'), p('zero', 'N', 'N')], { a: 'Y', b: 'Y' })
    expect(out.map(e => [e.name, e.score, e.rank])).toEqual([['two', 2, 1], ['one', 1, 2], ['uno', 1, 2], ['zero', 0, 4], ['none', 0, null]])
  })
  it('finds a global rank from the histogram', () => {
    const board = { lockId: 'x', entries: [], total: 10, histogram: [4, 3, 2, 1] }
    expect([3, 2, 1, 0].map(s => globalRank(board, s))).toEqual([1, 2, 4, 7])
  })
})
