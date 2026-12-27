'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/lib/api'
import { useSession } from '@/lib/auth'
import GameStatus from './GameStatus'

/** Joins the invited group, then opens its prop sheet. Joining twice is harmless. */
export default function SignedUpForm() {
  const router = useRouter()
  const { user } = useSession()
  const uid = user?.id
  const groupId = useSearchParams().get('groupid') || ''
  const [error, setError] = useState('')
  useEffect(() => {
    if (!uid) return
    if (!groupId) {
      router.replace('/profile')
      return
    }
    const id = encodeURIComponent(groupId)
    api(`groups/${id}/join`, { method: 'POST' }).then(
      () => router.replace('/submit/' + id),
      (error) => setError(error.message),
    )
  }, [groupId, router, uid])
  if (!uid) return <GameStatus />
  return (
    <div className="page">
      <div className="panel message">
        {error ? (
          <>
            <h2>Couldn’t join the group</h2>
            <p>{error}</p>
            <Link href="/profile" className="action">
              My groups
            </Link>
          </>
        ) : (
          'Joining your group…'
        )}
      </div>
    </div>
  )
}
