'use client'

import { useParams } from 'next/navigation'
import { useBoard } from '@/lib/api'
import { useLive } from '@/lib/live'
import GameStatus from './GameStatus'
import LiveTracking from './LiveTrackingComponent'

export default function TrackPage() {
  const { groupId } = useParams<{ groupId: string }>()
  const game = useLive('game')
  const sheet = useLive('questions')
  const board = useBoard(groupId, game.data?.lockId)
  if (!board.data || !game.data || !sheet.data)
    return <GameStatus error={board.error || game.error || sheet.error} retry={board.error ? board.reload : undefined} />
  return (
    <div className="page">
      {(board.error || game.error) && <p role="alert">Scores may be outdated. Reconnecting…</p>}
      <LiveTracking board={board.data} game={game.data} sections={sheet.data.sections} />
    </div>
  )
}
