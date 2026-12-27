import { beforeEach, describe, expect, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/server/firebase'
import { ok, reset, server, sheet, signIn, signUp } from './helpers'

const picks = { toss: 'Heads', anthem: 'O', mvp: 'Kicker' }
let nick: string, ann: string, bob: string

beforeEach(async () => {
  await reset()
  ;[nick, ann, bob] = await Promise.all([signUp('Nick', true), signUp('Ann'), signUp('Bob')])
  await ok(server.sheet(nick, sheet))
})

const newGroup = async (token: string, name = 'Ann’s pool') => (await ok(server.create(token, { name }))).id as string

describe('permissions', () => {
  it('requires a valid login', async () => {
    expect((await server.me(null)).status).toBe(401)
    expect((await server.me('forged')).status).toBe(401)
  })
  it('keeps admin actions to admins', async () => {
    expect((await server.state(ann, { started: true })).status).toBe(403)
    expect((await server.answers(ann, { toss: 'Heads' })).status).toBe(403)
    expect((await server.sheet(ann, sheet)).status).toBe(403)
    expect((await server.state(null, { started: true })).status).toBe(401)
  })
  it('keeps group settings to the group admin', async () => {
    const id = await newGroup(ann)
    expect((await server.update(bob, id, { name: 'Hacked' })).status).toBe(404)
    await ok(server.join(bob, id))
    expect((await server.update(bob, id, { name: 'Hacked' })).status).toBe(403)
    expect((await server.remove(bob, id)).status).toBe(403)
    await ok(server.update(ann, id, { name: 'Renamed', venmoLink: 'ann-1', groupCost: 5 }))
    expect((await ok(server.board(bob, id))).group).toMatchObject({ name: 'Renamed', venmoLink: '@ann-1', groupCost: 5 })
  })
  it('hides groups from people who are not in them', async () => {
    const id = await newGroup(ann)
    expect((await server.board(bob, id)).status).toBe(404)
    expect((await server.submit(bob, id, picks)).status).toBe(404)
    expect(await ok(server.preview(id))).toEqual({ id, name: 'Ann’s pool', description: '', admin: 'Ann' })
  })
  it('lets browsers read only the live documents', async () => {
    const env = await initializeTestEnvironment({ projectId: 'demo-propsheet', firestore: { host: '127.0.0.1', port: 18080 } })
    const id = await newGroup(ann)
    await ok(server.state(nick, { started: true }))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore() as any, 'live/leaderboard')))
    await assertSucceeds(getDoc(doc(env.authenticatedContext('x').firestore() as any, 'live/leaderboard')))
    for (const store of [env.unauthenticatedContext().firestore(), env.authenticatedContext('x', { admin: true }).firestore()]) {
      await assertSucceeds(getDoc(doc(store as any, 'live/questions')))
      await assertFails(getDoc(doc(store as any, 'groups/' + id)))
      await assertFails(getDocs(collection(store as any, 'users')))
      await assertFails(getDocs(collection(store as any, `groups/${id}/members`)))
      await assertFails(setDoc(doc(store as any, 'live/game'), { started: true }))
    }
    await env.cleanup()
  })
})

describe('playing', () => {
  it('lists my groups and copies name changes', async () => {
    const id = await newGroup(ann)
    await ok(server.join(bob, id))
    await ok(server.join(bob, id)) // Joining twice is harmless.
    const { groups } = await ok(server.me(bob))
    expect(groups).toMatchObject([{ id, memberCount: 2, admin: false, submitted: false }])
    const { uid } = await auth().getUserByEmail('bob@example.test')
    await auth().updateUser(uid, { displayName: 'Robert' })
    await ok(server.me(await signIn('Bob')))
    expect((await ok(server.board(ann, id))).members.map((m: any) => m.name).sort()).toEqual(['Ann', 'Robert'])
  })
  it('validates picks and accepts them once', async () => {
    const id = await newGroup(ann)
    expect((await server.submit(ann, id, { toss: 'Heads' })).status).toBe(400)
    expect((await server.submit(ann, id, { ...picks, toss: 'Edge' })).status).toBe(409)
    await ok(server.submit(ann, id, { ...picks, extra: 'ignored' }))
    expect((await server.submit(ann, id, picks)).status).toBe(409)
    expect((await ok(server.board(ann, id))).me.picks).toEqual(picks)
  })
  it('hides other people’s picks until kickoff', async () => {
    const id = await newGroup(ann)
    await ok(server.join(bob, id))
    await ok(server.submit(bob, id, picks))
    const before = await ok(server.board(ann, id))
    expect(before.members.find((m: any) => m.name === 'Bob')).toMatchObject({ submitted: true, picks: {} })
    await ok(server.state(nick, { started: true }))
    const after = await ok(server.board(ann, id))
    expect(after.members.find((m: any) => m.name === 'Bob').picks).toEqual(picks)
  })
  it('works before anyone has submitted', async () => {
    const id = await newGroup(ann)
    await ok(server.state(nick, { started: true }))
    expect((await ok(server.board(ann, id))).members).toHaveLength(1)
  })
  it('closes everything at kickoff', async () => {
    const id = await newGroup(ann)
    await ok(server.state(nick, { started: true }))
    expect((await server.submit(ann, id, picks)).status).toBe(409)
    expect((await server.join(bob, id)).status).toBe(409)
    expect((await server.create(bob, { name: 'Late' })).status).toBe(409)
    expect((await server.sheet(nick, sheet)).status).toBe(409)
  })
  it('deletes a group that already has picks', async () => {
    const id = await newGroup(ann)
    await ok(server.join(bob, id))
    await ok(server.submit(bob, id, picks))
    await ok(server.remove(ann, id))
    expect((await ok(server.me(bob))).groups).toEqual([])
    expect((await db().collectionGroup('members').get()).size).toBe(0)
  })
})

describe('scoring', () => {
  it('publishes standings, and corrections move them', async () => {
    const id = await newGroup(ann)
    await ok(server.join(bob, id))
    await ok(server.submit(ann, id, picks))
    await ok(server.submit(bob, id, { ...picks, toss: 'Tails' }))
    await ok(server.state(nick, { started: true }))
    await ok(server.answers(nick, { toss: 'Tails', anthem: 'O' }))
    const board = async () => (await db().doc('live/leaderboard').get()).data()!
    expect((await board()).entries.map((e: any) => [e.name, e.score, e.rank])).toEqual([['Bob', 2, 1], ['Ann', 1, 2]])
    expect(await board()).toMatchObject({ total: 2, histogram: [0, 1, 1] })
    await ok(server.answers(nick, { toss: 'Heads', anthem: 'O' }))
    expect((await board()).entries[0].name).toBe('Ann')
    await ok(server.answers(nick, { toss: '' })) // Clearing an answer takes the points back.
    expect((await board()).histogram).toEqual([2])
    expect((await server.answers(nick, { toss: 'Edge' })).status).toBe(400)
  })
  it('takes a new snapshot if picks are reopened', async () => {
    const id = await newGroup(ann)
    await ok(server.state(nick, { started: true }))
    const first = (await ok(server.board(ann, id))).lockId
    await ok(server.state(nick, { started: false }))
    await ok(server.submit(ann, id, picks))
    await ok(server.state(nick, { started: true }))
    const board = await ok(server.board(ann, id))
    expect(board.lockId).not.toBe(first)
    expect(board.members[0].picks).toEqual(picks)
    expect((await db().doc('live/leaderboard').get()).get('total')).toBe(1)
  })
  it('never loses a pick that beat the kickoff lock', async () => {
    const id = await newGroup(ann)
    const tokens = await Promise.all(Array.from({ length: 25 }, (_, i) => signUp('P' + i)))
    await Promise.all(tokens.map(t => ok(server.join(t, id))))
    const submits = tokens.map(t => server.submit(t, id, picks))
    const lock = server.state(nick, { started: true })
    const accepted = (await Promise.all(submits)).filter(r => r.status === 200).length
    await ok(lock)
    const board = await ok(server.board(ann, id))
    expect(board.members.filter((m: any) => m.submitted)).toHaveLength(accepted)
  })
})
