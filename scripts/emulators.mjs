// Local Auth and Firestore. `npm run emulators` runs them for development; the
// tests start their own copy. Firestore's emulator is run straight from its jar
// because the Firebase CLI insists on Java 21 and the emulator doesn't.
import { spawn } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const PROJECT = 'demo-propsheet' // "demo-" projects can never reach real Firebase.

export async function startEmulators({ firestore, auth, hub, logging }) {
  const cache = path.join(homedir(), '.cache/firebase/emulators')
  const jar = readdirSync(cache).filter((f) => /^cloud-firestore-emulator.*\.jar$/.test(f)).sort().pop()
  if (!jar) throw new Error('Run `firebase setup:emulators:firestore` once first.')
  for (const port of [firestore, auth])
    if (await up(port)) throw new Error(`Port ${port} is already in use. Are the emulators already running?`)

  const dir = mkdtempSync(path.join(tmpdir(), 'propsheet-'))
  const ports = { auth: { port: auth }, ui: { enabled: false }, hub: { port: hub }, logging: { port: logging } }
  writeFileSync(path.join(dir, 'firebase.json'), JSON.stringify({ emulators: ports }))
  let output = ''
  const run = (command, args) => {
    // Each runs in its own process group, because `firebase` starts a child that outlives it.
    const child = spawn(command, args, { cwd: dir, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (d) => { output = (output + d).slice(-4000) })
    child.on('error', (error) => { output += error })
    return child
  }
  const rules = fileURLToPath(new URL('../firestore.rules', import.meta.url))
  const children = [
    run('java', ['-jar', path.join(cache, jar), '--port', String(firestore), '--rules', rules]),
    run('firebase', ['emulators:start', '--only', 'auth', '--project', PROJECT]),
  ]
  const stop = async () => {
    await Promise.all(children.map((c) => c.exitCode !== null || !c.pid ? null : new Promise((done) => {
      c.once('exit', done)
      process.kill(-c.pid, 'SIGTERM')
    })))
    for (const c of children) { c.stdout.destroy(); c.stderr.destroy() }
    rmSync(dir, { recursive: true, force: true })
  }
  for (let i = 0; !(await up(firestore) && await up(auth)); i++) {
    if (i > 120 || children.some((c) => c.exitCode !== null || !c.pid)) {
      await stop()
      throw new Error('The emulators did not start:\n' + output)
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  return stop
}

const up = (port) => fetch(`http://127.0.0.1:${port}`).then(() => true, () => false)

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stop = await startEmulators({ firestore: 8080, auth: 9099, hub: 4400, logging: 4500 })
  try {
    const { seed } = await import('./seed.mjs')
    await seed(PROJECT)
  } catch (error) {
    await stop()
    throw error
  }
  console.log('Emulators ready. Log in at http://localhost:3000/login as\n  admin@example.test  or  player@example.test   (password: password)\nData resets when you stop this.')
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => stop().then(() => process.exit()))
}
