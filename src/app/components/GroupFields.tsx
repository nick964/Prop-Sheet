'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Alert, Card, Col, Row } from 'react-bootstrap'
import { ErrorMessage, Field, Form, Formik } from 'formik'
import * as Yup from 'yup'
import type { GroupInfo } from '@/lib/game'
import styles from './Forms.module.css'

type Values = Omit<GroupInfo, 'id'>

const validationSchema = Yup.object({
  name: Yup.string()
    .trim()
    .required('A group name is required')
    .min(3, 'Group name must be at least 3 characters')
    .max(50, 'Group name must not exceed 50 characters'),
  description: Yup.string().trim().max(500, 'Description must not exceed 500 characters'),
  venmoLink: Yup.string().trim().matches(/^@?[\w-]*$/, 'Invalid Venmo username format'),
  groupCost: Yup.number().typeError('Enter an amount').min(0, 'Entry fee cannot be negative'),
})

/** The form behind both “Create a group” and “Edit group”. */
export default function GroupFields({ initial, label, save }: {
  initial?: Values
  label: string
  save: (values: Values) => Promise<unknown>
}) {
  const [error, setError] = useState('')
  const field = (name: string, label: string, props: object, hint?: string) => (
    <div className={styles.formGroup}>
      <label htmlFor={name} className={styles.formLabel}>
        {label}
      </label>
      <Field id={name} name={name} className={styles.formInput} {...props} />
      {hint && <small className="text-muted">{hint}</small>}
      <ErrorMessage name={name} component="div" className={styles.errorMessage} />
    </div>
  )
  return (
    <Row className="justify-content-center">
      <Col md={8} lg={6}>
        <Card className={styles.formCard}>
          <Card.Body>
            {error && <Alert variant="danger">{error}</Alert>}
            <Formik
              initialValues={{
                name: initial?.name ?? '',
                description: initial?.description ?? '',
                venmoLink: initial?.venmoLink ?? '',
                groupCost: initial?.groupCost ? String(initial.groupCost) : '',
              }}
              validationSchema={validationSchema}
              onSubmit={async (values) => {
                setError('')
                try {
                  await save({ ...values, groupCost: Number(values.groupCost) || 0 })
                } catch (error) {
                  setError((error as Error).message)
                }
              }}
            >
              {({ isSubmitting }) => (
                <Form>
                  {field('name', 'Group name', { type: 'text' })}
                  {field('description', 'Description (optional)', { as: 'textarea', rows: 3 })}
                  {field('venmoLink', 'Venmo username (optional)', { type: 'text', placeholder: '@username' },
                    'Members see a link to pay you. PropSheet never handles money.')}
                  {field('groupCost', 'Entry fee (optional)', { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' })}
                  <div className="d-flex gap-2">
                    <Link href="/profile" className="action secondary w-100">
                      Cancel
                    </Link>
                    <button type="submit" className="action w-100" disabled={isSubmitting}>
                      {isSubmitting ? 'Saving…' : label}
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  )
}
