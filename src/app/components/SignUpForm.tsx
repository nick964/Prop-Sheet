'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Formik, Form, Field, ErrorMessage } from 'formik'
import { Container, Row, Col, Alert } from 'react-bootstrap'
import * as Yup from 'yup'
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { api } from '@/lib/api'
import { useSession } from '@/lib/auth'
import { clientAuth } from '@/lib/firebase'
import { safeNext } from '@/lib/next'
import type { GroupPreview } from '@/lib/game'
import { authMessage } from './authMessage'
import GameStatus from './GameStatus'
import EmailLinkForm from './EmailLinkForm'
import GoogleButton from './GoogleButton'
import styles from './Forms.module.css'

const validationSchema = Yup.object({
  firstName: Yup.string().trim().required('First name is required').max(40, 'First name is too long'),
  lastName: Yup.string().trim().required('Last name is required').max(39, 'Last name is too long'),
  email: Yup.string().required('Email is required').email('Invalid email format'),
  password: Yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
})
const fields = [
  { name: 'firstName', label: 'First name', type: 'text', autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last name', type: 'text', autoComplete: 'family-name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password' },
]

export default function SignUpForm() {
  const router = useRouter()
  const { user, loading } = useSession()
  const params = useSearchParams()
  const groupId = params.get('groupid') || ''
  const [group, setGroup] = useState<GroupPreview>()
  const [inviteError, setInviteError] = useState('')
  const [error, setError] = useState('')
  const [usePassword, setUsePassword] = useState(false)
  const [creating, setCreating] = useState(false)
  const next = safeNext(groupId ? '/signedup?groupid=' + groupId : params.get('next'))
  const loginNext = groupId ? '/signup?groupid=' + groupId : next
  const done = () => router.push(next)

  useEffect(() => {
    if (!groupId) return
    const controller = new AbortController()
    api<GroupPreview>('groups/' + encodeURIComponent(groupId), { signal: controller.signal }).then(setGroup, (error) => {
      if (!controller.signal.aborted) setInviteError(error.message)
    })
    return () => controller.abort()
  }, [groupId])

  if (loading) return <GameStatus />
  if (user && groupId && !creating) {
    return (
      <div className="page">
        <div className="panel message">
          {inviteError ? (
            <>
              <h2>Couldn’t open this invitation</h2>
              <p>{inviteError}</p>
            </>
          ) : group ? (
            <>
              <h2>Join {group.name}?</h2>
              <p>Group admin · {group.admin}</p>
              <button className="action" onClick={done}>
                Join group
              </button>
            </>
          ) : (
            <p>Loading invitation…</p>
          )}
          <Link href="/profile" className="action secondary">
            My groups
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.pageContainer}>
      <Container>
        <Row className="justify-content-center">
          <Col md={8} lg={6}>
            <div className={styles.pageHeader}>
              <h1 className={styles.pageTitle}>{group ? `Join ${group.name}` : 'Create your account'}</h1>
              <p className={styles.pageSubtitle}>
                {group
                  ? `${group.admin} invited you. Create an account to make your picks.`
                  : 'Create a group or join friends for game day.'}
              </p>
            </div>
            <div className={styles.formCard}>
              {(error || inviteError) && (
                <Alert variant="danger" className="mb-4">
                  {error || inviteError}
                </Alert>
              )}
              <div className={styles.signupLink}>
                Already registered?{' '}
                <Link href={'/login?next=' + encodeURIComponent(loginNext)}>
                  Log in
                </Link>
              </div>
              {!usePassword ? <EmailLinkForm next={next} fail={setError} /> : <Formik
                initialValues={{ firstName: '', lastName: '', email: '', password: '' }}
                validationSchema={validationSchema}
                onSubmit={async (values) => {
                  setError('')
                  setCreating(true)
                  try {
                    const { user } = await createUserWithEmailAndPassword(clientAuth(), values.email.trim(), values.password)
                    await updateProfile(user, { displayName: `${values.firstName.trim()} ${values.lastName.trim()}` })
                    await user.getIdToken(true) // The first token was issued before the name was set.
                    done()
                  } catch (error) {
                    setError(authMessage(error))
                    setCreating(false)
                  }
                }}
              >
                {({ isSubmitting }) => (
                  <Form>
                    {fields.map(({ name, label, ...field }) => (
                      <div className={styles.formGroup} key={name}>
                        <label htmlFor={name} className={styles.formLabel}>
                          {label}
                        </label>
                        <Field id={name} name={name} {...field} className={styles.formInput} />
                        <ErrorMessage name={name} component="div" className={styles.errorMessage} />
                      </div>
                    ))}
                    <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
                      {isSubmitting ? 'Creating your account…' : 'Create account'}
                    </button>
                  </Form>
                )}
              </Formik>}
              <div className={styles.signupLink}>
                <button type="button" onClick={() => { setUsePassword(!usePassword); setError('') }}>
                  {usePassword ? 'Email me a login link instead' : 'Use a password instead'}
                </button>
              </div>
              <GoogleButton done={done} fail={setError} />
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  )
}
