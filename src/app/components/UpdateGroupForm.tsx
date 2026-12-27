'use client'

import { useParams, useRouter } from 'next/navigation'
import { api, useApi } from '@/lib/api'
import type { Me } from '@/lib/game'
import GameStatus from './GameStatus'
import GroupFields from './GroupFields'

export default function UpdateGroupForm() {
  const router = useRouter()
  const { groupId } = useParams<{ groupId: string }>()
  const { data, error, reload } = useApi<Me>('me')
  if (!data) return <GameStatus error={error} retry={reload} />
  const group = data.groups.find((g) => g.id === groupId && g.admin)
  if (!group) return <GameStatus error={{ message: 'Only the group admin can edit this group.' }} retry={reload} />
  return (
    <GroupFields
      initial={group}
      label="Save changes"
      save={async (body) => {
        await api('groups/' + groupId, { method: 'PATCH', body })
        router.push('/profile')
      }}
    />
  )
}
