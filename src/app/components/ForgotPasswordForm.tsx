'use client'

import { useState } from 'react'
import { Formik, Form, Field, ErrorMessage } from 'formik'
import { Container, Row, Col, Alert } from 'react-bootstrap'
import * as Yup from 'yup'
import Link from 'next/link'
import { sendPasswordResetEmail } from 'firebase/auth'
import { clientAuth } from '@/lib/firebase'
import { authMessage } from './authMessage'
import styles from './Forms.module.css'

const validationSchema = Yup.object({
  email: Yup.string().required('Email is required').email('Invalid email format'),
})

export default function ForgotPasswordForm() {
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  return (
    <div className={styles.pageContainer}>
      <Container>
        <Row className="justify-content-center">
          <Col md={8} lg={6}>
            <div className={styles.pageHeader}>
              <h1 className={styles.pageTitle}>Reset password</h1>
              <p className={styles.pageSubtitle}>We’ll email you a link to choose a new one.</p>
            </div>
            <div className={styles.formCard}>
              {error && (
                <Alert variant="danger" className="mb-4">
                  {error}
                </Alert>
              )}
              {sent ? (
                <Alert variant="success">
                  <h4>Check your email</h4>
                  <p>If you signed up with that address, a reset link is on its way. Check your spam folder too.</p>
                </Alert>
              ) : (
                <Formik
                  initialValues={{ email: '' }}
                  validationSchema={validationSchema}
                  onSubmit={async ({ email }) => {
                    setError('')
                    try {
                      await sendPasswordResetEmail(clientAuth(), email.trim())
                      setSent(true)
                    } catch (error) {
                      // Don't reveal whether an address has an account.
                      if ((error as { code?: string }).code === 'auth/user-not-found') setSent(true)
                      else setError(authMessage(error))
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
                      <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
                        Send reset link
                      </button>
                    </Form>
                  )}
                </Formik>
              )}
              <div className={styles.signupLink}>
                Remember your password? <Link href="/login">Log in</Link>
              </div>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  )
}
