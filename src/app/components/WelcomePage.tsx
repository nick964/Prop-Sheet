'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Alert } from 'react-bootstrap'
import { isSignInWithEmailLink, signInWithEmailLink, updateProfile } from 'firebase/auth'
import { clientAuth } from '@/lib/firebase'
import { linkEmail, safeNext } from '@/lib/next'
import { authMessage } from './authMessage'
import styles from './Forms.module.css'

type Step = 'working' | 'email' | 'name' | 'invalid'

/** Where a login link lands. Finishes the login, and asks new players for their name. */
export default function WelcomePage() {
  const router = useRouter()
  const next = safeNext(useSearchParams().get('next'))
  const [step, setStep] = useState<Step>('working')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const started = useRef(false)

  async function finish(email: string) {
    try {
      const { user } = await signInWithEmailLink(clientAuth(), email, window.location.href)
      linkEmail.clear()
      if (user.displayName) router.replace(next)
      else setStep('name')
    } catch (error) {
      const code = (error as { code?: string }).code
      if (code === 'auth/invalid-action-code' || code === 'auth/expired-action-code') setStep('invalid')
      else {
        // Usually a different address from the one the link was sent to.
        setError(code === 'auth/invalid-email' ? 'That isn’t the email this link was sent to.' : authMessage(error))
        setStep('email')
      }
    }
  }

  useEffect(() => {
    if (started.current) return // Links work once, so never try twice.
    started.current = true
    const auth = clientAuth()
    auth.authStateReady().then(() => {
      const user = auth.currentUser
      const email = linkEmail.get()
      if (!isSignInWithEmailLink(auth, window.location.href)) setStep('invalid')
      // Reopening a used link while still logged in just carries on.
      else if (user && !email) {
        if (user.displayName) router.replace(next)
        else setStep('name')
      }
      // Opened on another device. Asking again stops a stolen link from working.
      else if (!email) setStep('email')
      else return finish(email)
    })
  })

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name) ?? '').trim()
    setBusy(true)
    setError('')
    if (step === 'email') await finish(text('email'))
    else {
      try {
        const user = clientAuth().currentUser!
        await updateProfile(user, { displayName: `${text('firstName')} ${text('lastName')}` })
        await user.getIdToken(true) // The first token was issued before the name was set.
        router.replace(next)
        return
      } catch (error) {
        setError(authMessage(error))
      }
    }
    setBusy(false)
  }

  if (step === 'working')
    return (
      <div className="page text-center" role="status">
        Logging you in…
      </div>
    )
  if (step === 'invalid')
    return (
      <div className="page">
        <div className="panel message">
          <h2>This link no longer works</h2>
          <p>Login links work once and expire after a while. Get a new one to continue.</p>
          <Link href={'/login?next=' + encodeURIComponent(next)} className="action">
            Get a new link
          </Link>
        </div>
      </div>
    )
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className={styles.formGroup}>
      <label htmlFor={name} className={styles.formLabel}>
        {label}
      </label>
      <input id={name} name={name} required className={styles.formInput} {...props} />
    </div>
  )
  return (
    <div className="page" style={{ maxWidth: 480 }}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>{step === 'name' ? 'What’s your name?' : 'Confirm your email'}</h1>
        <p className={styles.pageSubtitle}>
          {step === 'name' ? 'This is how you’ll appear in the standings.' : 'Enter the address this link was sent to.'}
        </p>
      </div>
      <form className={styles.formCard} onSubmit={submit}>
        {error && <Alert variant="danger">{error}</Alert>}
        {step === 'name' ? (
          <>
            {field('firstName', 'First name', { autoComplete: 'given-name', maxLength: 40, pattern: '.*\\S.*' })}
            {field('lastName', 'Last name', { autoComplete: 'family-name', maxLength: 39, pattern: '.*\\S.*' })}
          </>
        ) : (
          field('email', 'Email', { type: 'email', autoComplete: 'email' })
        )}
        <button type="submit" className={styles.submitButton} disabled={busy}>
          {busy ? 'One moment…' : 'Continue'}
        </button>
      </form>
    </div>
  )
}
