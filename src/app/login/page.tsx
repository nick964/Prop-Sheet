import { Suspense } from 'react'
import LoginForm from '../components/LoginForm'

export const metadata = { title: 'Log in | PropSheet' }

export default function Page() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
