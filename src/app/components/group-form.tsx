'use client'

import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { useSession } from '@/lib/auth'
import GameStatus from './GameStatus'
import GroupFields from './GroupFields'

export default function GroupForm() {
  const router = useRouter()
  const { user } = useSession()
  if (!user) return <GameStatus />
  return (
    <GroupFields
      label="Create group"
      save={async (body) => {
        await api('groups', { method: 'POST', body })
        router.push('/profile')
      }}
    />
  )
}
