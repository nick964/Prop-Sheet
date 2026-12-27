// Sample data for the local emulators only.
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { practice } from '../src/app/components/practice.ts'

export async function seed(projectId) {
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
  process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
  const app = initializeApp({ projectId })
  const sections = practice.map((part) => ({
    ...part, id: 's' + part.id, questions: part.questions.map((q) => ({ ...q, id: 'q' + q.id.replace('.', '-') })),
  }))
  const user = (email, displayName) => getAuth(app).createUser({ email, displayName, password: 'password' })
  const [admin] = await Promise.all([
    user('admin@example.test', 'Sample Admin'),
    user('player@example.test', 'Sample Player'),
    getFirestore(app).doc('live/questions').set({ sections }),
  ])
  await getAuth(app).setCustomUserClaims(admin.uid, { admin: true })
}
