'use client'

import Link from 'next/link'
import { FiUsers } from 'react-icons/fi'
import { usePathname } from 'next/navigation'

export default function NotLoggedInComponent() {
  const path = usePathname()
  const intent =
    path === '/profile'
      ? 'see your groups and submit your picks'
      : path === '/global-leaderboard'
        ? 'see the global leaderboard'
        : path === '/create-group'
          ? 'create a group and invite friends'
          : 'continue'
  return (
    <div className="page">
      <div className="panel message">
        <FiUsers />
        <h2>Play with friends</h2>
        <p>Log in to {intent}.</p>
        <Link href={'/login?next=' + encodeURIComponent(path)} className="action">
          Log in
        </Link>
        <Link href="/signup" className="action secondary">
          Sign up
        </Link>
      </div>
    </div>
  )
}
