'use client'

import { useState } from 'react'
import { Formik, Form, Field, ErrorMessage } from 'formik'
import { Container, Row, Col, Alert } from 'react-bootstrap'
import * as Yup from 'yup'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { clientAuth } from '@/lib/firebase'
import { safeNext } from '@/lib/next'
import { authMessage } from './authMessage'
import EmailLinkForm from './EmailLinkForm'
import GoogleButton from './GoogleButton'
import styles from './Forms.module.css'

const validationSchema = Yup.object({
  email: Yup.string().required('Email is required').email('Invalid email format'),
  password: Yup.string().required('Password is required'),
})

export default function LoginForm() {
  const router = useRouter()
  const destination = safeNext(useSearchParams().get('next'))
  const signup = destination.startsWith('/signup?groupid=')
    ? destination
    : '/signup?next=' + encodeURIComponent(destination)
  const [error, setError] = useState('')
  const [usePassword, setUsePassword] = useState(false)
  const done = () => router.push(destination)

  return (
    <div className={styles.pageContainer}>
      <Container>
        <Row className="justify-content-center">
          <Col md={8} lg={6}>
            <div className={styles.pageHeader}>
              <h1 className={styles.pageTitle}>Welcome back</h1>
              <p className={styles.pageSubtitle}>Log in to make picks and track your groups.</p>
            </div>
            <div className={styles.formCard}>
              {error && (
                <Alert variant="danger" className="mb-4">
                  {error}
                </Alert>
              )}
              {!usePassword ? <EmailLinkForm next={destination} fail={setError} /> : <Formik
                initialValues={{ email: '', password: '' }}
                validationSchema={validationSchema}
                onSubmit={async ({ email, password }) => {
                  setError('')
                  try {
                    await signInWithEmailAndPassword(clientAuth(), email.trim(), password)
                    done()
                  } catch (error) {
                    setError(authMessage(error))
                  }
                }}
              >
                {({ isSubmitting }) => (
                  <Form>
                    <div className={styles.formGroup}>
                      <label htmlFor="email" className={styles.formLabel}>
                        Email
                      </label>
                      <Field type="email" id="email" name="email" autoComplete="email" className={styles.formInput} />
                      <ErrorMessage name="email" component="div" className={styles.errorMessage} />
                    </div>
                    <div className={styles.formGroup}>
                      <label htmlFor="password" className={styles.formLabel}>
                        Password
                      </label>
                      <Field
                        type="password"
                        id="password"
                        name="password"
                        autoComplete="current-password"
                        className={styles.formInput}
                      />
                      <ErrorMessage name="password" component="div" className={styles.errorMessage} />
                    </div>
                    <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
                      {isSubmitting ? 'Logging in…' : 'Log in'}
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
              <div className={styles.signupLink}>
                Don&apos;t have an account? <Link href={signup}>Sign up</Link>
              </div>
              {usePassword && (
                <div className={styles.signupLink}>
                  <Link href="/forgot-password">Forgot password?</Link>
                </div>
              )}
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  )
}
