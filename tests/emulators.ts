import { PROJECT, startEmulators } from '../scripts/emulators.mjs'

export default async function setup() {
  Object.assign(process.env, {
    FIRESTORE_EMULATOR_HOST: '127.0.0.1:18080', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:19099',
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: PROJECT,
  })
  return startEmulators({ firestore: 18080, auth: 19099, hub: 14400, logging: 14500 })
}
