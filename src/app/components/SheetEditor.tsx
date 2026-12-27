'use client'

import Link from 'next/link'
import { useState } from 'react'
import { FiArrowDown, FiArrowUp, FiPlus, FiTrash2 } from 'react-icons/fi'
import { api } from '@/lib/api'
import type { Question, Section } from '@/lib/game'
import { useLive } from '@/lib/live'
import AdminOnly from './AdminOnly'
import GameStatus from './GameStatus'
import { practice } from './practice'
import a from './Admin.module.css'
import s from './SheetEditor.module.css'

type Kind = 'yesno' | 'line' | 'choice' | 'text' | 'number'
type DraftQuestion = { id: string; text: string; kind: Kind; line: string; choices: string }
type DraftSection = { id: string; name: string; questions: DraftQuestion[] }

const kinds: Record<Kind, string> = {
  yesno: 'Yes / No', line: 'Over / Under', choice: 'Multiple choice', text: 'Written answer', number: 'Exact number',
}
const newId = () => Math.random().toString(36).slice(2, 10)
const newQuestion = (): DraftQuestion => ({ id: newId(), text: '', kind: 'yesno', line: '', choices: '' })

function toDraft(sections: Section[], fresh = false): DraftSection[] {
  const kind = ({ options, questionType }: Question): Kind =>
    options.join() === 'Y,N' ? 'yesno' : options.join() === 'O,U' ? 'line' : options.length ? 'choice' : questionType === 'number' ? 'number' : 'text'
  return sections.map((part) => ({
    id: fresh ? newId() : part.id,
    name: part.name,
    questions: part.questions.map((q) => ({
      id: fresh ? newId() : q.id, text: q.text, kind: kind(q), line: q.lineValue?.toString() ?? '',
      choices: kind(q) === 'choice' ? q.options.join(', ') : '',
    })),
  }))
}

function toSections(draft: DraftSection[]): Section[] {
  return draft.map((part) => ({
    ...part,
    questions: part.questions.map(({ id, text, kind, line, choices }) => {
      if (kind === 'line' && (!line.trim() || !Number.isFinite(Number(line)))) throw new Error(`Enter a line for “${text || 'the new prop'}”.`)
      return {
        id, text,
        questionType: kind === 'text' || kind === 'number' ? kind : 'radio',
        lineValue: kind === 'line' ? Number(line) : null,
        options: kind === 'yesno' ? ['Y', 'N'] : kind === 'line' ? ['O', 'U'] : kind === 'choice' ? choices.split(',').map((c) => c.trim()).filter(Boolean) : [],
      }
    }),
  }))
}

function move<T>(list: T[], from: number, to: number) {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

export default function SheetEditor() {
  return (
    <AdminOnly>
      <Load />
    </AdminOnly>
  )
}

function Load() {
  const game = useLive('game')
  const sheet = useLive('questions')
  if (!game.data || !sheet.data) return <GameStatus error={game.error || sheet.error} />
  if (game.data.started)
    return (
      <div className="page">
        <div className="panel message">
          <h2>Props are locked</h2>
          <p>The game has started, so the sheet can’t change.</p>
          <Link href="/admin" className="action">
            Game control
          </Link>
        </div>
      </div>
    )
  return <Editor saved={sheet.data.sections} />
}

function Editor({ saved }: { saved: Section[] }) {
  const [draft, setDraft] = useState(() => toDraft(saved))
  const [busy, setBusy] = useState(false)
  const [changed, setChanged] = useState(false)
  const [message, setMessage] = useState('')

  function edit(next: DraftSection[]) {
    setDraft(next)
    setChanged(true)
    setMessage('')
  }
  const editSection = (i: number, change: Partial<DraftSection>) => edit(draft.map((part, n) => (n === i ? { ...part, ...change } : part)))
  const editQuestion = (i: number, j: number, change: Partial<DraftQuestion>) =>
    editSection(i, { questions: draft[i].questions.map((q, n) => (n === j ? { ...q, ...change } : q)) })

  async function save() {
    setBusy(true)
    setMessage('')
    try {
      await api('admin/questions', { method: 'PUT', body: { sections: toSections(draft) } })
      setChanged(false)
      setMessage('Sheet saved')
    } catch (error) {
      setMessage((error as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const count = draft.reduce((n, part) => n + part.questions.length, 0)

  return (
    <div className="page">
      <h1>Edit props</h1>
      <p>Finish the sheet before you share it. Anyone who has already submitted keeps their old picks if you change a prop.</p>
      {!draft.length && (
        <div className="panel message">
          <h2>No props yet</h2>
          <p>Start with the 24 practice props and edit them, or build your own.</p>
          <button className="action secondary" onClick={() => edit(toDraft(practice, true))}>
            Use the practice sheet
          </button>
        </div>
      )}
      {draft.map((part, i) => (
        <section className={'panel ' + s.section} key={part.id}>
          <div className={s.title}>
            <input className="form-control" aria-label="Section name" placeholder="Section name" value={part.name} onChange={(e) => editSection(i, { name: e.target.value })} />
            <Tools name={part.name || 'section'} first={!i} last={i === draft.length - 1}
              move={(by) => edit(move(draft, i, i + by))} remove={() => edit(draft.filter((_, n) => n !== i))} />
          </div>
          {part.questions.map((q, j) => (
            <div className={s.question} key={q.id}>
              <input className="form-control" aria-label="Question" placeholder="Question" value={q.text} onChange={(e) => editQuestion(i, j, { text: e.target.value })} />
              <select className="form-select" aria-label="Answer type" value={q.kind} onChange={(e) => editQuestion(i, j, { kind: e.target.value as Kind })}>
                {Object.entries(kinds).map(([kind, label]) => (
                  <option key={kind} value={kind}>
                    {label}
                  </option>
                ))}
              </select>
              {q.kind === 'line' && (
                <input className="form-control" aria-label="Line" placeholder="Line, like 47.5" inputMode="decimal" value={q.line} onChange={(e) => editQuestion(i, j, { line: e.target.value })} />
              )}
              {q.kind === 'choice' && (
                <input className="form-control" aria-label="Choices" placeholder="Choices, separated by commas" value={q.choices} onChange={(e) => editQuestion(i, j, { choices: e.target.value })} />
              )}
              <Tools name={q.text || 'prop'} first={!j} last={j === part.questions.length - 1}
                move={(by) => editSection(i, { questions: move(part.questions, j, j + by) })}
                remove={() => editSection(i, { questions: part.questions.filter((_, n) => n !== j) })} />
            </div>
          ))}
          <button className="action secondary" onClick={() => editSection(i, { questions: [...part.questions, newQuestion()] })}>
            <FiPlus /> Add prop
          </button>
        </section>
      ))}
      <button className="action secondary mb-4" onClick={() => edit([...draft, { id: newId(), name: '', questions: [newQuestion()] }])}>
        <FiPlus /> Add section
      </button>
      <div className={'panel ' + a.save}>
        <span role="status">{message || (changed ? 'Unsaved changes' : `${count} props`)}</span>
        <button className="action" disabled={busy || !changed} onClick={save}>
          {busy ? 'Saving…' : 'Save sheet'}
        </button>
      </div>
    </div>
  )
}

function Tools({ name, first, last, move, remove }: {
  name: string; first: boolean; last: boolean; move: (by: number) => void; remove: () => void
}) {
  return (
    <div className={s.tools}>
      <button aria-label={`Move ${name} up`} disabled={first} onClick={() => move(-1)}><FiArrowUp /></button>
      <button aria-label={`Move ${name} down`} disabled={last} onClick={() => move(1)}><FiArrowDown /></button>
      <button aria-label={`Delete ${name}`} onClick={remove}><FiTrash2 /></button>
    </div>
  )
}
