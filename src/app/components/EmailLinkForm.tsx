'use client'

import { useState } from 'react'
import { Formik, Form, Field, ErrorMessage } from 'formik'
import * as Yup from 'yup'
import { FiMail } from 'react-icons/fi'
import { sendSignInLinkToEmail } from 'firebase/auth'
import { clientAuth } from '@/lib/firebase'
import { linkEmail } from '@/lib/next'
import { authMessage } from './authMessage'
import styles from './Forms.module.css'

const validationSchema = Yup.object({
  email: Yup.string().trim().required('Email is required').email('Invalid email format'),
})

/** Emails a login link. It creates the account too, so there's no separate sign-up. */
export default function EmailLinkForm({ next, fail }: { next: string; fail: (message: string) => void }) {
  const [sentTo, setSentTo] = useState('')

  if (sentTo)
    return (
      <div className="text-center" role="status">
        <FiMail size={30} />
        <h2 className="h5 mt-2">Check your email</h2>
        <p>
          We sent a login link to <strong>{sentTo}</strong>. It works once. If it isn’t there in a minute, check spam.
        </p>
        <button type="button" className="action secondary" onClick={() => setSentTo('')}>
          Send again or change email
        </button>
      </div>
    )
  return (
    <Formik
      initialValues={{ email: '' }}
      validationSchema={validationSchema}
      onSubmit={async (values) => {
        const email = values.email.trim()
        fail('')
        try {
          await sendSignInLinkToEmail(clientAuth(), email, {
            url: `${window.location.origin}/welcome?next=${encodeURIComponent(next)}`,
            handleCodeInApp: true,
          })
          linkEmail.set(email)
          setSentTo(email)
        } catch (error) {
          fail(authMessage(error))
        }
      }}
    >
      {({ isSubmitting }) => (
        <Form>
          <div className={styles.formGroup}>
            <label htmlFor="link-email" className={styles.formLabel}>
              Email
            </label>
            <Field type="email" id="link-email" name="email" autoComplete="email" className={styles.formInput} />
            <ErrorMessage name="email" component="div" className={styles.errorMessage} />
          </div>
          <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
            {isSubmitting ? 'Sending…' : 'Email me a login link'}
          </button>
        </Form>
      )}
    </Formik>
  )
}
