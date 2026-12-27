import { Suspense } from 'react'
import SignUpForm from '../components/SignUpForm'

export const metadata = { title: 'Sign up | PropSheet' }

export default function Page() {
  return (
    <Suspense>
      <SignUpForm />
    </Suspense>
  )
}
