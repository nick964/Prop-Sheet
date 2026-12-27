import 'server-only'
import { randomUUID } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import {
  NEW_GAME, rank, type Answers, type BoardMember, type GameState, type GroupBoard, type GroupInfo,
  type GroupPreview, type Leaderboard, type Me, type MyGroup, type Section,
} from '../game'
import { getBlob, putBlob } from './blob'
import { db } from './firebase'
import { HttpError, type Caller } from './http'

// Built for thousands of people doing the same thing at the same moment:
//  - Nothing here writes to a shared document when a player acts, only when an
//    admin does. Players write to their own documents.
//  - Kickoff freezes every pick into compressed snapshots. After that a group
//    page costs two reads however many people are in the group.
//  - An official answer is one write to live/game. Browsers listen to that and
//    score themselves. Only the global top 100 is worked out here.

const MAX_GROUPS = 50
const TOP = 100

type StoredMember = { uid: string; name: string; icon: string | null; admin: boolean; submitted: boolean; picks: Answers }
type StoredBoardMember = BoardMember & { uid: string }
type Entry = { name: string; icon: string | null; group: string; picks: Answers; submitted: true }

const live = (name: 'game' | 'questions' | 'leaderboard') => db().doc('live/' + name)
const groupRef = (id: string) => db().doc('groups/' + id)
const memberRef = (id: string, uid: string) => db().doc(`groups/${id}/members/${uid}`)
const userRef = (uid: string) => db().doc('users/' + uid)
const boardRef = (id: string) => db().doc('boards/' + id)

const toGame = (data?: FirebaseFirestore.DocumentData): GameState => ({ ...NEW_GAME, ...data })
const toGroup = (id: string, data: FirebaseFirestore.DocumentData): GroupInfo => ({
  id, name: data.name, description: data.description, venmoLink: data.venmoLink, groupCost: data.groupCost,
})
const checkId = (id: string) => {
  if (!/^[\w-]{1,64}$/.test(id)) throw new HttpError(404, 'Group not found.')
  return id
}

/** A small per-instance cache. Only ever holds data that can no longer change. */
class Frozen<T> {
  private map = new Map<string, Promise<T>>()
  constructor(private max: number) {}
  get(key: string, load: () => Promise<T>) {
    const hit = this.map.get(key)
    if (hit) return hit
    const value = load()
    this.map.set(key, value)
    value.catch(() => this.map.delete(key))
    if (this.map.size > this.max) this.map.delete(this.map.keys().next().value!)
    return value
  }
}
const boards = new Frozen<StoredBoardMember[]>(300)
const snapshots = new Frozen<Entry[]>(1)

// ---- Players ----

export async function getMe(user: Caller) {
  const snap = await userRef(user.uid).get()
  const groupIds: string[] = snap.get('groupIds') ?? []
  const changed = !snap.exists || snap.get('name') !== user.name || snap.get('icon') !== user.icon
  if (changed) {
    // Names and photos are copied onto member records, so keep the copies in step.
    const batch = db().batch()
    batch.set(userRef(user.uid), { name: user.name, icon: user.icon, email: user.email }, { merge: true })
    if (groupIds.length) {
      const mine = await db().getAll(...groupIds.map(id => memberRef(id, user.uid)))
      for (const m of mine) if (m.exists) batch.update(m.ref, { name: user.name, icon: user.icon })
    }
    await batch.commit()
  }
  return { groups: await myGroups(user.uid, groupIds) } satisfies Me
}

async function myGroups(uid: string, ids: string[]): Promise<MyGroup[]> {
  if (!ids.length) return []
  const [docs, counts] = await Promise.all([
    db().getAll(...ids.flatMap(id => [groupRef(id), memberRef(id, uid)])),
    // Counted on demand: a counter on the group would be a hotspot while a big group fills up.
    Promise.all(ids.map(id => groupRef(id).collection('members').count().get())),
  ])
  return ids.flatMap((id, i) => {
    const [group, member] = [docs[i * 2], docs[i * 2 + 1]]
    if (!group.exists || !member.exists) return []
    return [{
      ...toGroup(id, group.data()!), admin: member.get('admin'), picks: member.get('picks'),
      submitted: member.get('submitted'), memberCount: counts[i].data().count,
    }]
  })
}

const newMember = (user: Caller, admin: boolean) => ({
  uid: user.uid, name: user.name, icon: user.icon, admin, submitted: false, picks: {},
} satisfies StoredMember)

function addToUser(tx: FirebaseFirestore.Transaction, user: Caller, id: string) {
  tx.set(userRef(user.uid), {
    name: user.name, icon: user.icon, email: user.email, groupIds: FieldValue.arrayUnion(id),
  }, { merge: true })
}

function checkRoom(snap: FirebaseFirestore.DocumentSnapshot) {
  if ((snap.get('groupIds') ?? []).length >= MAX_GROUPS) throw new HttpError(409, `You can be in at most ${MAX_GROUPS} groups.`)
}

export async function createGroup(user: Caller, input: Omit<GroupInfo, 'id'>) {
  const ref = db().collection('groups').doc() // Random id, which doubles as the invite code.
  await db().runTransaction(async tx => {
    const [game, me] = await tx.getAll(live('game'), userRef(user.uid))
    if (toGame(game.data()).started) throw new HttpError(409, 'The game has started, so new groups are closed.')
    checkRoom(me)
    tx.create(ref, { ...input, createdAt: FieldValue.serverTimestamp() })
    tx.create(memberRef(ref.id, user.uid), newMember(user, true))
    addToUser(tx, user, ref.id)
  })
  return { ...input, id: ref.id }
}

/** What an invite link shows before joining. Knowing the id is the invitation. */
export async function previewGroup(id: string): Promise<GroupPreview> {
  const group = await groupRef(checkId(id)).get()
  if (!group.exists) throw new HttpError(404, 'Group not found.')
  const admins = await group.ref.collection('members').where('admin', '==', true).limit(1).get()
  return { id, name: group.get('name'), description: group.get('description'), admin: admins.docs[0]?.get('name') ?? '' }
}

export async function joinGroup(user: Caller, id: string) {
  checkId(id)
  await db().runTransaction(async tx => {
    const [game, group, member, me] = await tx.getAll(live('game'), groupRef(id), memberRef(id, user.uid), userRef(user.uid))
    if (!group.exists) throw new HttpError(404, 'Group not found.')
    if (member.exists) return
    if (toGame(game.data()).started) throw new HttpError(409, 'The game has started, so this group is closed.')
    checkRoom(me)
    tx.create(member.ref, newMember(user, false))
    addToUser(tx, user, id)
  })
}

async function requireGroupAdmin(user: Caller, id: string) {
  const member = await memberRef(checkId(id), user.uid).get()
  if (!member.exists) throw new HttpError(404, 'Group not found.')
  if (!member.get('admin')) throw new HttpError(403, 'Only the group admin can do that.')
}

export async function updateGroup(user: Caller, id: string, input: Omit<GroupInfo, 'id'>) {
  await requireGroupAdmin(user, id)
  await groupRef(id).update({ ...input })
}

export async function deleteGroup(user: Caller, id: string) {
  await requireGroupAdmin(user, id)
  const members = await groupRef(id).collection('members').select().get()
  const writer = db().bulkWriter()
  for (const m of members.docs) writer.set(userRef(m.id), { groupIds: FieldValue.arrayRemove(id) }, { merge: true })
  await writer.close()
  await Promise.all([db().recursiveDelete(groupRef(id)), db().recursiveDelete(boardRef(id))])
}

export async function submitPicks(user: Caller, id: string, picks: Answers) {
  checkId(id)
  // Reading the game inside the transaction is what makes kickoff a hard stop:
  // a submission racing the lock either lands before it or is rejected.
  await db().runTransaction(async tx => {
    const [game, sheet, member] = await tx.getAll(live('game'), live('questions'), memberRef(id, user.uid))
    if (!member.exists) throw new HttpError(404, 'Join this group before submitting picks.')
    if (toGame(game.data()).started) throw new HttpError(409, 'Kickoff has passed. Picks are closed.')
    if (member.get('submitted')) throw new HttpError(409, 'You’ve already submitted picks for this group.')
    const sections: Section[] = sheet.get('sections') ?? []
    const questions = sections.flatMap(s => s.questions)
    if (!questions.length) throw new HttpError(409, 'There are no props to answer yet.')
    const clean: Answers = {}
    for (const q of questions) {
      const pick = picks[q.id]
      if (!pick) throw new HttpError(400, `Make a pick for “${q.text}”.`)
      if (q.options.length && !q.options.includes(pick)) throw new HttpError(409, 'The prop sheet has changed. Reload and check your picks.')
      clean[q.id] = pick
    }
    tx.update(member.ref, { picks: clean, submitted: true })
  })
}

export async function getBoard(user: Caller, id: string): Promise<GroupBoard> {
  const [game, group] = await db().getAll(live('game'), groupRef(checkId(id)))
  if (!group.exists) throw new HttpError(404, 'Group not found.')
  const { lockId } = toGame(game.data())
  const members = lockId
    ? await boards.get(`${id}:${lockId}`, async () => await getBlob<StoredBoardMember[]>(boardRef(id), lockId) ?? buildBoard(id, lockId))
    : await readMembers(id)
  const index = members.findIndex(m => m.uid === user.uid)
  if (index < 0) throw new HttpError(404, 'Group not found.')
  const me = members[index]
  return {
    group: toGroup(id, group.data()!), lockId,
    me: { index, submitted: me.submitted, picks: me.picks },
    members: members.map(m => ({
      name: m.name, icon: m.icon, admin: m.admin, submitted: m.submitted,
      picks: lockId ? m.picks : {}, // Nobody sees anyone else's picks before kickoff.
    })),
  }
}

const toStored = (doc: FirebaseFirestore.DocumentSnapshot) => {
  const { uid, name, icon, admin, submitted, picks } = doc.data() as StoredMember
  return { uid, name, icon, admin, submitted, picks: submitted ? picks : {} } satisfies StoredBoardMember
}

async function readMembers(id: string): Promise<StoredBoardMember[]> {
  return (await groupRef(id).collection('members').get()).docs.map(toStored)
}

/** Normally done for every group at kickoff. This covers a group that was missed. */
async function buildBoard(id: string, lockId: string) {
  const members = await readMembers(id)
  await putBlob(boardRef(id), lockId, members)
  return members
}

// ---- Admin ----

export async function saveSheet(sections: Section[]) {
  await db().runTransaction(async tx => {
    if (toGame((await tx.get(live('game'))).data()).started) throw new HttpError(409, 'Props can’t be edited once the game has started.')
    tx.set(live('questions'), { sections })
  })
}

export async function setState(change: Partial<Pick<GameState, 'started' | 'ended' | 'final'>>) {
  const game = await db().runTransaction(async tx => {
    const now = toGame((await tx.get(live('game'))).data())
    const next = { ...now, ...change }
    // Reopening picks throws the frozen copy away, so the next kickoff takes a new one.
    if (next.started) next.lockId = now.lockId ?? randomUUID()
    else Object.assign(next, { lockId: null, ended: false, final: false })
    tx.set(live('game'), next)
    return next
  })
  // Picks are already locked at this point. If freezing fails, saving again retries it.
  await publishLeaderboard()
  return game
}

export async function setAnswers(answers: Answers) {
  const sheet: Section[] = (await live('questions').get()).get('sections') ?? []
  const questions = new Map(sheet.flatMap(s => s.questions).map(q => [q.id, q]))
  const clean: Answers = {}
  for (const [id, answer] of Object.entries(answers)) {
    const q = questions.get(id)
    if (!q) throw new HttpError(409, 'The prop sheet has changed. Reload and try again.')
    if (answer && q.options.length && !q.options.includes(answer)) throw new HttpError(400, `“${answer}” isn’t an option for “${q.text}”.`)
    if (answer) clean[id] = answer
  }
  // This one write updates every score on every phone.
  await db().runTransaction(async tx => {
    const now = toGame((await tx.get(live('game'))).data())
    tx.set(live('game'), { ...now, answers: clean })
  })
  await publishLeaderboard()
}

async function publishLeaderboard() {
  const { lockId } = toGame((await live('game').get()).data())
  const entries = lockId ? await getEntries(lockId) : []
  // Re-reads the game, so two quick saves can't leave older standings on top.
  await db().runTransaction(async tx => {
    const game = toGame((await tx.get(live('game'))).data())
    if (game.lockId !== lockId) return
    tx.set(live('leaderboard'), summarize(entries, game))
  })
}

export function summarize(entries: Entry[], { lockId, answers }: Pick<GameState, 'lockId' | 'answers'>): Leaderboard {
  const ranked = rank(entries, answers)
  const histogram: number[] = Array(Object.keys(answers).length + 1).fill(0)
  for (const e of ranked) histogram[e.score]++
  return {
    lockId, histogram, total: ranked.length,
    entries: ranked.slice(0, TOP).map(e => ({ name: e.name, icon: e.icon, group: e.group, score: e.score, rank: e.rank! })),
  }
}

const getEntries = (lockId: string) => snapshots.get(lockId, async () =>
  await getBlob<Entry[]>(db().doc('snapshots/' + lockId), lockId) ?? freeze(lockId))

/** Reads every pick once and packs it into one board per group plus one global snapshot. */
async function freeze(lockId: string) {
  const [groups, members] = await Promise.all([
    db().collection('groups').select('name').get(),
    db().collectionGroup('members').get(),
  ])
  const names = new Map(groups.docs.map(g => [g.id, g.get('name') as string]))
  const byGroup = new Map<string, StoredBoardMember[]>()
  for (const doc of members.docs) {
    const id = doc.ref.parent.parent!.id
    if (!names.has(id)) continue
    byGroup.set(id, [...byGroup.get(id) ?? [], toStored(doc)])
  }
  const writer = db().bulkWriter()
  const failures: unknown[] = []
  const write = (ref: FirebaseFirestore.DocumentReference, data: FirebaseFirestore.DocumentData) =>
    writer.set(ref, data).catch(error => { failures.push(error) })
  const pending = [...byGroup].map(([id, list]) => putBlob(boardRef(id), lockId, list, write))
  await writer.flush()
  await writer.close()
  await Promise.all(pending)
  if (failures.length) throw failures[0]

  const entries: Entry[] = [...byGroup].flatMap(([id, list]) => list.flatMap(m =>
    m.submitted ? [{ name: m.name, icon: m.icon, group: names.get(id)!, picks: m.picks, submitted: true as const }] : []))
  // Written last: its presence means the freeze finished.
  await putBlob(db().doc('snapshots/' + lockId), lockId, entries)
  return entries
}
