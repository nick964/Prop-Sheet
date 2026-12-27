// npm run make-admin -- someone@example.com        (add --remove to undo)
// Uses FIREBASE_SERVICE_ACCOUNT from .env.local. They need to log out and back in.
import { cert, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

const [email, flag] = process.argv.slice(2)
if (!email) throw new Error('Usage: npm run make-admin -- someone@example.com [--remove]')
const key = process.env.FIREBASE_SERVICE_ACCOUNT
if (!key && !process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Set FIREBASE_SERVICE_ACCOUNT in .env.local first.')
const auth = getAuth(initializeApp(key ? { credential: cert(JSON.parse(key)) } : { projectId: 'demo-propsheet' }))
const { uid } = await auth.getUserByEmail(email)
await auth.setCustomUserClaims(uid, { admin: flag !== '--remove' })
console.log(`${email} is ${flag === '--remove' ? 'no longer' : 'now'} an admin.`)
