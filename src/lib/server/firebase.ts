import 'server-only'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

function start() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  if (process.env.FIRESTORE_EMULATOR_HOST) return initializeApp({ projectId })
  const key = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!key) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set. See .env.example.')
  return initializeApp({ credential: cert(JSON.parse(key)), projectId })
}

// Created on first use, so `next build` does not need credentials.
function app() {
  return getApps()[0] ?? start()
}

export const db = () => getFirestore(app())
export const auth = () => getAuth(app())
