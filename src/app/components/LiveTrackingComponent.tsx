import { useMemo, useState } from 'react'
import { FiCheckCircle, FiXCircle, FiClock } from 'react-icons/fi'
import { rank, type GameState, type GroupBoard, type Section } from '@/lib/game'
import { optionLabel } from './PickOptions'
import GroupResults from './GroupResultsComponent'
import s from './Results.module.css'

/** Works out every score on this device, so an official answer shows up as soon as it's entered. */
export default function LiveTracking({ board, game, sections }: { board: GroupBoard; game: GameState; sections: Section[] }) {
  const { group, me } = board
  const [standings, setStandings] = useState(!me.submitted)
  const ranked = useMemo(
    () => rank(board.members.map((m, i) => ({ ...m, me: i === board.me.index, picks: i === board.me.index ? board.me.picks : m.picks })), game.answers),
    [board, game.answers],
  )
  const mine = ranked.find((m) => m.me)!
  const { started, ended, answers } = game
  const final = ended && game.final
  const live = started && !ended
  const questions = sections.flatMap((part) => part.questions)
  // Until the frozen picks arrive, other people's scores aren't known.
  const ready = started && board.lockId === game.lockId

  return (
    <>
      <div className={s.identity}>
        <h1>{group.name}</h1>
      </div>
      {group.description && <p>{group.description}</p>}
      {(group.groupCost > 0 || group.venmoLink) && (
        <p>
          {group.groupCost > 0 && <>Entry fee ${group.groupCost} </>}
          {group.venmoLink && (
            <a href={'https://venmo.com/' + group.venmoLink.replace('@', '')} target="_blank" rel="noreferrer">
              Pay {group.venmoLink} on Venmo
            </a>
          )}
        </p>
      )}
      <section className={s.score}>
        <div role="status">
          {final
            ? 'Final results'
            : ended
              ? 'Scoring in progress'
              : live
                ? 'Live · Scores update instantly'
                : me.submitted
                  ? 'Picks locked · Waiting for kickoff'
                  : 'Waiting for kickoff'}
        </div>
        <span>
          <strong>{mine.score}</strong>Points
        </span>
        <span>
          <strong>{ready && mine.rank ? '#' + mine.rank : '—'}</strong>Group rank
        </span>
        <span>
          <strong>
            {questions.filter((q) => answers[q.id]).length}/{questions.length}
          </strong>
          Scored
        </span>
        {ready && mine.rank === 1 && mine.score > 0 && <div>{final ? 'You won your group!' : 'You’re in the lead!'}</div>}
      </section>
      <div className={s.tabs}>
        <button aria-pressed={!standings} onClick={() => setStandings(false)}>
          My picks
        </button>
        <button aria-pressed={standings} onClick={() => setStandings(true)}>
          {started ? 'Standings' : 'Members'}
        </button>
      </div>
      {standings ? (
        started && !ready ? (
          <p role="status">Locking everyone’s picks…</p>
        ) : (
          <GroupResults
            rows={ranked.map((m) => ({
              name: m.name, icon: m.icon, me: m.me, rank: started ? m.rank : null, score: started ? m.score : null,
              note: m.submitted ? 'Submitted' : started ? 'No entry' : 'Not submitted yet',
            }))}
          />
        )
      ) : !me.submitted ? (
        <p>No picks were submitted for this group.</p>
      ) : (
        sections.filter((part) => part.questions.length > 0).map((part) => (
          <section key={part.id}>
            <h2>{part.name}</h2>
            <div className={'panel ' + s.answers}>
              {part.questions.map((q) => {
                const pick = me.picks[q.id]
                const answer = answers[q.id]
                return (
                  <div key={q.id}>
                    <strong>
                      {q.text}
                      {q.lineValue != null && !['O', 'U'].includes(pick) && ' (' + q.lineValue + ')'}
                    </strong>
                    <span>{pick ? 'You picked ' + optionLabel(pick, q.lineValue) : 'No pick'}</span>
                    {!answer ? (
                      <span>
                        <FiClock />
                        Pending
                      </span>
                    ) : pick === answer ? (
                      <span className={s.hit}>
                        <FiCheckCircle />
                        Correct
                      </span>
                    ) : (
                      <span className={s.miss}>
                        <FiXCircle />
                        Result · {optionLabel(answer, q.lineValue)}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        ))
      )}
    </>
  )
}
