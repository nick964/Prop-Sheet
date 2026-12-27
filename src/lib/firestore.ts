import { connectFirestoreEmulator, doc, getFirestore, onSnapshot } from 'firebase/firestore'
import { app, clientAuth, useEmulators } from './firebase'

clientAuth() // Firestore sends the login only if Auth is set up first.
const db = getFirestore(app)
if (useEmulators) connectFirestoreEmulator(db, '127.0.0.1', 8080)

export function follow(name: string, next: (value: object) => void, fail: () => void) {
  let last: string | undefined
  // Metadata changes matter when a document doesn't exist yet: the first event may be
  // a guess from cache, and the server confirming it is only a change of metadata.
  return onSnapshot(doc(db, 'live', name), { includeMetadataChanges: true }, snap => {
    if (!snap.exists() && snap.metadata.fromCache) return
    const value = snap.data() ?? {}
    const json = JSON.stringify(value)
    if (json === last) return
    last = json
    next(value)
  }, fail)
}
