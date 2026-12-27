// npm run test:load. Exercises kickoff and scoring at Super Bowl size against
// the emulator. Timings show how the work grows, not production latency.
import { expect, it } from 'vitest'
import { rank, type Section } from '@/lib/game'
import { pack } from '@/lib/server/blob'
import { db } from '@/lib/server/firebase'
import type { Caller } from '@/lib/server/http'
import { getBoard, saveSheet, setAnswers, setState, submitPicks } from '@/lib/server/pool'
import { reset } from './helpers'

const GROUPS = 2000, PER_GROUP = 5, PROPS = 40, RUSH = 500
const sections: Section[] = [{ id: 's', name: 'Props', questions: Array.from({ length: PROPS }, (_, i) => ({
  id: 'question' + i, text: 'Prop number ' + i, questionType: 'radio', lineValue: null, options: ['Y', 'N'],
})) }]
const random = () => Object.fromEntries(sections[0].questions.map(q => [q.id, Math.random() < 0.5 ? 'Y' : 'N']))
const user = (uid: string): Caller => ({ uid, name: 'Player ' + uid, email: '', icon: null, admin: false })
const report: Record<string, string> = {}
async function time<T>(label: string, run: () => Promise<T>) {
  const start = performance.now()
  const value = await run()
  report[label] = Math.round(performance.now() - start) + ' ms'
  return value
}
async function each<T>(list: T[], run: (item: T) => Promise<unknown>) {
  const times: number[] = []
  await Promise.all(list.map(async item => { const t = performance.now(); await run(item); times.push(performance.now() - t) }))
  times.sort((a, b) => a - b)
  return `p50 ${Math.round(times[times.length / 2 | 0])} ms, p95 ${Math.round(times[times.length * .95 | 0])} ms`
}

it('handles 10,000 entries', { timeout: 110_000 }, async () => {
  await reset()
  await saveSheet(sections)
  const writer = db().bulkWriter({ throttling: false })
  const rush: [string, string][] = []
  for (let g = 0; g < GROUPS; g++) {
    writer.set(db().doc('groups/g' + g), { name: 'Group ' + g, description: '', venmoLink: '', groupCost: 0 })
    for (let m = 0; m < PER_GROUP; m++) {
      const uid = `u${g}-${m}`, late = rush.length < RUSH && m === 0
      if (late) rush.push(['g' + g, uid])
      writer.set(db().doc(`groups/g${g}/members/${uid}`), {
        uid, name: 'Player ' + uid, icon: 'https://lh3.googleusercontent.com/a/' + uid.repeat(8), admin: m === 0,
        submitted: !late, picks: late ? {} : random(),
      })
    }
  }
  await writer.close()

  report[`${RUSH} people submitting at once`] = await each(rush, ([g, uid]) => submitPicks(user(uid), g, random()))
  await time('kickoff: freeze every pick', () => setState({ started: true }))
  report['200 group pages at once'] = await each(rush.slice(0, 200), ([g, uid]) => getBoard(user(uid), g))
  const answers: Record<string, string> = {}
  for (let i = 0; i < 5; i++) {
    answers['question' + i] = 'Y'
    await time(`official answer ${i + 1}`, () => setAnswers(answers))
  }
  const top = (await db().doc('live/leaderboard').get()).data()!
  expect(top.total).toBe(GROUPS * PER_GROUP)
  expect(top.entries).toHaveLength(100)
  expect(top.histogram.reduce((a: number, b: number) => a + b)).toBe(GROUPS * PER_GROUP)

  const crowd = Array.from({ length: 1000 }, (_, i) => ({ name: 'P' + i, picks: random(), submitted: true }))
  await time('phone scoring a 1,000 person group', async () => rank(crowd, answers))
  const lock = (await db().doc('live/game').get()).get('lockId')
  const snapshot = (await db().doc('snapshots/' + lock).get()).data()!
  report['documents holding all 10,000 entries'] = String(1 + snapshot.parts)
  report['live/game size'] = JSON.stringify((await db().doc('live/game').get()).data()).length + ' bytes'
  report['live/leaderboard size'] = Math.round(JSON.stringify(top).length / 1024) + ' KB'
  report['1,000 person group, compressed'] = Math.round(pack(crowd).reduce((n, b) => n + b.length, 0) / 1024) + ' KB'
  process.stdout.write('\n' + Object.entries(report).map(([k, v]) => k.padEnd(42) + v).join('\n') + '\n')
})
