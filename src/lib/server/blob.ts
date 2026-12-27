import 'server-only'
import { gunzipSync, gzipSync } from 'node:zlib'
import type { DocumentReference } from 'firebase-admin/firestore'
import { db } from './firebase'

// Packs a large read-only value into as few documents as possible. Thousands of
// entries compress to one or two reads instead of one read each.
const MAX = 900_000 // Firestore documents stop at 1 MiB.

type Stored = { lockId: string; parts: number; data: Buffer }

export function pack(value: unknown) {
  const bytes = gzipSync(JSON.stringify(value))
  const chunks: Buffer[] = []
  for (let i = 0; i < bytes.length; i += MAX) chunks.push(bytes.subarray(i, i + MAX))
  return chunks
}

const partRef = (ref: DocumentReference, lockId: string, i: number) => ref.collection('parts').doc(`${lockId}-${i}`)

type Writer = (ref: DocumentReference, data: FirebaseFirestore.DocumentData) => Promise<unknown>

/** Extra parts are written first, so a reader never sees a main document whose parts are missing. */
export async function putBlob(ref: DocumentReference, lockId: string, value: unknown, write: Writer = (r, d) => r.set(d)) {
  const [first, ...rest] = pack(value)
  await Promise.all(rest.map((data, i) => write(partRef(ref, lockId, i), { data })))
  await write(ref, { lockId, parts: rest.length, data: first } satisfies Stored)
}

/** Null when nothing has been stored for this lock. */
export async function getBlob<T>(ref: DocumentReference, lockId: string): Promise<T | null> {
  const main = (await ref.get()).data() as Stored | undefined
  if (main?.lockId !== lockId) return null
  const refs = Array.from({ length: main.parts }, (_, i) => partRef(ref, lockId, i))
  const rest = refs.length ? await db().getAll(...refs) : []
  if (rest.some(part => !part.exists)) return null
  return JSON.parse(gunzipSync(Buffer.concat([main.data, ...rest.map(part => part.get('data') as Buffer)])).toString())
}
