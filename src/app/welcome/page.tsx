import { Suspense } from 'react'
import WelcomePage from '../components/WelcomePage'

export const metadata = { title: 'Logging in | PropSheet' }

export default function Page() {
  return (
    <Suspense>
      <WelcomePage />
    </Suspense>
  )
}
