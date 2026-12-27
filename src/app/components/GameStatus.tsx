'use client'

import { FiAlertCircle } from 'react-icons/fi'
import { useSession } from '@/lib/auth'
import NotLoggedInComponent from './NotLoggedInComponent'

/** What a page shows until its data is ready. */
export default function GameStatus({ error, retry }: { error?: { message: string } | boolean; retry?: () => void }) {
  const { user, loading } = useSession()
  if (!user && !loading) return <NotLoggedInComponent />
  return (
    <div className="page">
      {error ? (
        <div className="panel message" role="alert">
          <FiAlertCircle />
          <h2>Couldn’t load this page</h2>
          <p>{typeof error === 'object' ? error.message : 'Check your connection and try again.'}</p>
          <button className="action" onClick={retry ?? (() => window.location.reload())}>
            Try again
          </button>
        </div>
      ) : (
        <div className="text-center" role="status">
          Loading…
        </div>
      )}
    </div>
  )
}
