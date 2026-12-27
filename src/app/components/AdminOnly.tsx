'use client'

import { useSession } from '@/lib/auth'
import GameStatus from './GameStatus'

/** Hides admin screens. The API makes its own check on every request. */
export default function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user } = useSession()
  if (!user) return <GameStatus />
  if (!user.admin)
    return (
      <div className="page">
        <h1>Admin access required</h1>
      </div>
    )
  return children
}
