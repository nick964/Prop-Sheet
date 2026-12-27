import { Suspense } from 'react'
import SignedUpForm from '../components/SignedUpForm'

export const metadata = { title: 'Joining your group | PropSheet' }

export default function Page() {
  return (
    <Suspense>
      <SignedUpForm />
    </Suspense>
  )
}
