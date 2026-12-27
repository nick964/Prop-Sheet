import 'server-only'
import { NextResponse } from 'next/server'
import { ZodError, type ZodType } from 'zod'
import { auth } from './firebase'

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export type Caller = { uid: string; name: string; email: string; icon: string | null; admin: boolean }

export async function caller(request: Request): Promise<Caller> {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1]
  if (!token) throw new HttpError(401, 'Log in to continue.')
  try {
    const user = await auth().verifyIdToken(token)
    const email = user.email ?? ''
    return {
      uid: user.uid, email, admin: user.admin === true, icon: user.picture ?? null,
      name: String(user.name || email.split('@')[0] || 'Player').slice(0, 80),
    }
  } catch {
    throw new HttpError(401, 'Your session has expired. Log in again.')
  }
}

export async function admin(request: Request) {
  const user = await caller(request)
  if (!user.admin) throw new HttpError(403, 'Admin access required.')
  return user
}

export async function body<T>(request: Request, schema: ZodType<T>): Promise<T> {
  const json = await request.json().catch(() => { throw new HttpError(400, 'Invalid request.') })
  return schema.parse(json)
}

/** Turns thrown errors into JSON responses, without leaking internals. */
export function route<C>(handler: (request: Request, context: C) => Promise<unknown>) {
  return async (request: Request, context: C) => {
    try {
      return NextResponse.json(await handler(request, context) ?? { ok: true }, { headers: { 'Cache-Control': 'private, no-store' } })
    } catch (error) {
      if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status })
      if (error instanceof ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid request.' }, { status: 400 })
      console.error(error)
      return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
    }
  }
}
