'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useMemo } from 'react'
import { api, useApi } from '@/lib/api'
import { useSession } from '@/lib/auth'
import type { Me } from '@/lib/game'
import { useLive } from '@/lib/live'
import GameStatus from './GameStatus'
import SubmitForm from './SubmitForm'

export default function SubmitPage() {
  const router = useRouter()
  const { groupId } = useParams<{ groupId: string }>()
  const { user } = useSession()
  const me = useApi<Me>('me')
  const game = useLive('game')
  const sheet = useLive('questions')
  const sections = useMemo(() => sheet.data?.sections.filter((s) => s.questions.length > 0), [sheet.data])
  if (!user || !me.data || !game.data || !sections)
    return <GameStatus error={me.error || game.error || sheet.error} retry={me.error ? me.reload : undefined} />

  const group = me.data.groups.find((g) => g.id === groupId)
  const { started } = game.data
  if (!group || group.submitted || started || !sections.length) {
    const track = group && (group.submitted || started)
    return (
      <div className="page">
        <div className="message panel">
          <h2>
            {!group
              ? 'Join this group to play'
              : group.submitted
                ? 'Picks submitted'
                : started
                  ? 'Picks are closed'
                  : 'No props available yet'}
          </h2>
          {!group && <p>Ask someone in the group for the invite link.</p>}
          {group && !track && <p>You’re in {group.name}. Check back closer to kickoff to make your picks.</p>}
          <Link href={track ? '/track/' + groupId : '/profile'} className="action mt-3">
            {track ? 'Track results' : 'My groups'}
          </Link>
        </div>
      </div>
    )
  }
  const key = JSON.stringify([user.id, groupId])
  return (
    <SubmitForm
      key={key}
      data={sections}
      draftKey={key}
      groupName={group.name}
      onSubmit={async (picks) => {
        await api(`groups/${groupId}/picks`, { method: 'POST', body: { picks } })
        router.replace('/track/' + groupId)
      }}
    />
  )
}
