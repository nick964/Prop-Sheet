import { expect } from 'vitest'
import * as me from '@/app/api/me/route'
import * as groups from '@/app/api/groups/route'
import * as group from '@/app/api/groups/[id]/route'
import * as join from '@/app/api/groups/[id]/join/route'
import * as picks from '@/app/api/groups/[id]/picks/route'
import * as board from '@/app/api/groups/[id]/board/route'
import * as state from '@/app/api/admin/state/route'
import * as answers from '@/app/api/admin/answers/route'
import * as questions from '@/app/api/admin/questions/route'
import { auth } from '@/lib/server/firebase'
import type { Section } from '@/lib/game'

const AUTH = 'http://127.0.0.1:19099'
const PROJECT = 'demo-propsheet'

export async function reset() {
  await Promise.all([
    fetch(`http://127.0.0.1:18080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' }),
    fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } }),
  ])
}

const address = (name: string) => name.toLowerCase().replace(/\W/g, '') + '@example.test'

export async function signUp(name: string, admin = false) {
  const email = address(name)
  const user = await auth().createUser({ email, password: 'secret-123', displayName: name })
  if (admin) await auth().setCustomUserClaims(user.uid, { admin: true })
  return signIn(name)
}

export async function signIn(name: string) {
  const email = address(name)
  const response = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'secret-123', returnSecureToken: true }),
  })
  return (await response.json()).idToken as string
}

type Handler = (request: Request, context: any) => Promise<Response>
async function call(handler: Handler, token: string | null, body?: unknown, id = '') {
  const response = await handler(new Request('http://test/', {
    method: body === undefined ? 'GET' : 'POST',
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  }), { params: Promise.resolve({ id }) })
  return { status: response.status, json: await response.json() }
}

export const server = {
  me: (t: string | null) => call(me.GET, t),
  create: (t: string | null, body: unknown) => call(groups.POST, t, body),
  preview: (id: string) => call(group.GET, null, undefined, id),
  update: (t: string, id: string, body: unknown) => call(group.PATCH, t, body, id),
  remove: (t: string, id: string) => call(group.DELETE, t, undefined, id),
  join: (t: string, id: string) => call(join.POST, t, {}, id),
  submit: (t: string, id: string, p: object) => call(picks.POST, t, { picks: p }, id),
  board: (t: string, id: string) => call(board.GET, t, undefined, id),
  state: (t: string | null, body: unknown) => call(state.POST, t, body),
  answers: (t: string | null, a: object) => call(answers.POST, t, { answers: a }),
  sheet: (t: string | null, sections: Section[]) => call(questions.PUT, t, { sections }),
}

export async function ok(result: Promise<{ status: number; json: any }>) {
  const { status, json } = await result
  expect(json.error).toBeUndefined()
  expect(status).toBe(200)
  return json
}

export const sheet: Section[] = [
  { id: 's1', name: 'Pregame', questions: [
    { id: 'toss', text: 'Coin toss?', questionType: 'radio', lineValue: null, options: ['Heads', 'Tails'] },
    { id: 'anthem', text: 'Anthem length', questionType: 'radio', lineValue: 120.5, options: ['O', 'U'] },
  ] },
  { id: 's2', name: 'Fun', questions: [{ id: 'mvp', text: 'MVP?', questionType: 'text', lineValue: null, options: [] }] },
]
