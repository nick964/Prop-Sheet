'use client'

import Link from 'next/link'
import { LuTrophy } from 'react-icons/lu'
import { useApi } from '@/lib/api'
import { useSession } from '@/lib/auth'
import { globalRank, score, type Me } from '@/lib/game'
import { useLive } from '@/lib/live'
import GameStatus from './GameStatus'
import GroupResults from './GroupResultsComponent'
import s from './Results.module.css'

export default function GlobalResults() {
  const { user } = useSession()
  return user ? <Leaderboard /> : <GameStatus />
}

function Leaderboard() {
  const game = useLive('game')
  const board = useLive('leaderboard')
  const me = useApi<Me>('me')
  if (!game.data || !board.data) return <GameStatus error={game.error || board.error} />
  const { started, ended, final, answers, lockId } = game.data
  const { entries, total } = board.data
  const scores = me.data?.groups.filter((g) => g.submitted).map((g) => score(g.picks, answers)) ?? []
  const best = scores.length ? Math.max(...scores) : null
  return (
    <div className="page">
      <h1>Global leaderboard</h1>
      {(game.error || board.error) && <p role="alert">Scores may be outdated. Reconnecting…</p>}
      {!started ? (
        <div className="panel message">
          <LuTrophy />
          <h2>Standings open at kickoff</h2>
          <p>Submit your group picks before the game starts.</p>
          <Link href="/profile" className="action">
            My groups
          </Link>
        </div>
      ) : board.data.lockId !== lockId ? (
        <p role="status">Locking everyone’s picks…</p>
      ) : (
        <>
          <p className={s.status}>
            {ended ? (final ? 'Final results' : 'Scoring in progress') : 'Live · Scores update instantly'}
            {best != null && ` · Your best entry: ${best} pts, #${globalRank(board.data, best).toLocaleString()} of ${total.toLocaleString()}`}
          </p>
          <GroupResults rows={entries.map((e) => ({ ...e, note: e.group }))} />
          {total > entries.length && <p className={s.status}>Showing the top {entries.length}.</p>}
        </>
      )}
    </div>
  )
}
