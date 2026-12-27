'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Form } from 'react-bootstrap'
import { api } from '@/lib/api'
import type { Answers, GameState, Section } from '@/lib/game'
import { useLive } from '@/lib/live'
import AdminOnly from './AdminOnly'
import GameStatus from './GameStatus'
import { optionLabel } from './PickOptions'
import s from './Admin.module.css'

const switches = [
  { name: 'started', label: 'Game started', hint: 'Locks everyone’s picks and opens the standings.' },
  { name: 'ended', label: 'Game over', hint: 'Shows “Scoring in progress” while you finish the answers.' },
  { name: 'final', label: 'Results are final', hint: 'Announces the winners.' },
] as const

export default function AdminPage() {
  return (
    <AdminOnly>
      <Control />
    </AdminOnly>
  )
}

function Control() {
  const game = useLive('game')
  const sheet = useLive('questions')
  if (!game.data || !sheet.data) return <GameStatus error={game.error || sheet.error} />
  return <Scoring game={game.data} sections={sheet.data.sections} />
}

function Scoring({ game, sections }: { game: GameState; sections: Section[] }) {
  // Only what's been changed here. Everything else follows the live game.
  const [edits, setEdits] = useState<Answers>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const questions = sections.flatMap((part) => part.questions)
  const value = (id: string) => edits[id] ?? game.answers[id] ?? ''
  const changes = questions.filter((q) => value(q.id).trim() !== (game.answers[q.id] ?? '')).length

  async function save(path: string, body: unknown, done: string) {
    setBusy(true)
    setMessage('')
    try {
      await api('admin/' + path, { method: 'POST', body })
      setMessage(done)
      return true
    } catch (error) {
      setMessage((error as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }
  async function saveAnswers() {
    const answers = Object.fromEntries(questions.map((q) => [q.id, value(q.id).trim()]).filter(([, answer]) => answer))
    if (await save('answers', { answers }, 'Answers saved')) setEdits({})
  }

  return (
    <div className="page">
      <h1>Game control</h1>
      <div className={'panel ' + s.settings}>
        <h2>Game settings</h2>
        {switches.map(({ name, label, hint }) => (
          <div key={name}>
            <Form.Switch
              id={name}
              label={label}
              checked={game[name]}
              disabled={busy || (name !== 'started' && !game.started)}
              onChange={(e) => save('state', { [name]: e.target.checked }, 'Game setting saved')}
            />
            <small className="text-muted d-block mb-3">{hint}</small>
          </div>
        ))}
        {!game.started && (
          <Link href="/admin/questions" className="action secondary">
            Edit props
          </Link>
        )}
      </div>
      <h2>Official answers</h2>
      <p>Choose results as they happen. Leave undecided props on Pending.</p>
      {!questions.length && <p>There are no props yet.</p>}
      {sections.map((part) => (
        <details className={'panel ' + s.category} key={part.id} open>
          <summary>{part.name}</summary>
          {part.questions.map((q) => {
            const props = {
              value: value(q.id),
              disabled: busy,
              onChange: (event: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
                setEdits({ ...edits, [q.id]: event.target.value })
                setMessage('')
              },
            }
            return (
              <label key={q.id}>
                <span>
                  {q.text}
                  {q.lineValue != null && ' (' + q.lineValue + ')'}
                </span>
                {q.options.length ? (
                  <select className="form-select" {...props}>
                    <option value="">Pending</option>
                    {q.options.map((option) => (
                      <option key={option} value={option}>
                        {optionLabel(option)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input className="form-control" placeholder="Pending" type={q.questionType === 'number' ? 'number' : 'text'} step="any" {...props} />
                )}
              </label>
            )
          })}
        </details>
      ))}
      <div className={'panel ' + s.save}>
        <span role="status">
          {message || (changes ? `${changes} unsaved ${changes === 1 ? 'change' : 'changes'}` : `${Object.keys(game.answers).length} of ${questions.length} answered`)}
        </span>
        <button className="action" disabled={busy || !changes} onClick={saveAnswers}>
          {busy ? 'Saving…' : 'Save answers'}
        </button>
      </div>
    </div>
  )
}
