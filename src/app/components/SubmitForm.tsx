'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '@/lib/auth'
import { Modal } from 'react-bootstrap'
import Link from 'next/link'
import {
  FiFlag,
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiChevronDown,
  FiClock,
  FiCloudOff,
  FiInfo,
  FiLayers,
  FiList,
  FiLock,
  FiMic,
  FiShuffle,
  FiStar,
  FiUser,
  FiUsers,
} from 'react-icons/fi'
import { LuClipboardCheck, LuPartyPopper } from 'react-icons/lu'
import { PiFootball } from 'react-icons/pi'
import type { Answers, Question, Section } from '@/lib/game'
import PickOptions, { optionLabel } from './PickOptions'
import s from './Sheet.module.css'

type Picks = Record<string, string>
type Props = {
  data: Section[]
  draftKey: string
  groupName?: string
  onSubmit?: (picks: Answers) => Promise<void>
}

function sectionIcon(name: string) {
  if (/pregame|pre.game|anthem|toss/i.test(name)) return FiFlag
  if (/halftime|half.time|music/i.test(name)) return FiMic
  if (/player/i.test(name)) return FiUser
  if (/game|score|point|team/i.test(name)) return PiFootball
  if (/fun|commercial/i.test(name)) return LuPartyPopper
  return FiStar
}

const randomOption = (q: Question) => q.options[Math.floor(Math.random() * q.options.length)]

export default function SubmitForm({ data, draftKey, groupName, onSubmit }: Props) {
  const { user } = useSession()
  const [page, setPage] = useState(0)
  const [picks, setPicks] = useState<Picks>({})
  const [ready, setReady] = useState(false)
  const [saved, setSaved] = useState(true)
  const [validation, setValidation] = useState(false)
  const [modal, setModal] = useState<'help' | 'submit' | 'reset' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [undo, setUndo] = useState<Picks | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const section = data[page]
  const questions = data.flatMap((part) => part.questions)
  const hasPick = (q: Question) => !!picks[q.id]?.trim()
  const count = questions.filter(hasPick).length
  const complete = count === questions.length
  const remaining = section?.questions.filter((q) => !hasPick(q)) || []
  const key = 'propsheet:v1:' + draftKey
  const sheet = useMemo(
    () =>
      JSON.stringify(
        data.map((part) =>
          part.questions.map(({ id, text, lineValue, options, questionType }) => [
            id,
            text,
            lineValue,
            options,
            questionType,
          ]),
        ),
      ),
    [data],
  )

  useEffect(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(key) || 'null')
      // Invalidate old picks if an event changes its questions or lines.
      if (
        draft?.sheet === sheet &&
        draft.picks &&
        Object.values(draft.picks).every((value) => typeof value === 'string')
      ) {
        setPicks(draft.picks)
        if (Number.isInteger(draft.page) && draft.page >= 0 && draft.page <= data.length)
          setPage(draft.page)
      }
    } catch {
      setSaved(false)
    }
    setReady(true)
  }, [key, sheet, data.length])

  useEffect(() => {
    if (!ready || busy) return
    try {
      localStorage.setItem(key, JSON.stringify({ sheet, picks, page }))
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }, [ready, key, picks, page, busy, sheet])

  function go(next: number, question?: Question) {
    setPage(next)
    setValidation(false)
    setUndo(null)
    requestAnimationFrame(() => {
      const target = question ? document.getElementById('q-' + question.id) : heading.current
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: question ? 'center' : 'start' })
    })
  }

  function nextPage() {
    if (remaining.length) {
      go(page, remaining[0])
      setValidation(true)
    } else if (page === data.length - 1 && !complete) {
      go(data.findIndex((part) => part.questions.some((q) => !hasPick(q))))
    } else go(page + 1)
  }

  function shuffle() {
    if (undo) {
      setPicks(undo)
      setUndo(null)
      return
    }
    const next = { ...picks }
    for (const q of remaining) {
      if (q.options.length) next[q.id] = randomOption(q)
    }
    setUndo(picks)
    setPicks(next)
    setValidation(false)
  }

  async function submit() {
    if (!onSubmit || busy || !complete) return
    setBusy(true)
    setError('')
    try {
      await onSubmit(Object.fromEntries(questions.map((q) => [q.id, picks[q.id].trim()])))
      try {
        localStorage.removeItem(key)
      } catch {
        /* Storage unavailable */
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.')
      setBusy(false)
    }
  }

  const review = data.length
  const choices = data.map((part) => ({
    name: part.name,
    total: part.questions.length,
    picked: part.questions.filter(hasPick).length,
    Icon: sectionIcon(part.name),
  }))
  const progress = (
    <div
      className={s.bar}
      role="progressbar"
      aria-label="Picks made"
      aria-valuenow={count}
      aria-valuemax={questions.length}
    >
      <div style={{ width: (count / questions.length) * 100 + '%' }} />
    </div>
  )

  return (
    <div className={'wrap ' + s.sheet}>
      <div className={s.banner}>
        <button onClick={() => setModal('help')} className={s.badge}>
          {onSubmit ? (
            <>
              <FiUsers /> <span>{groupName}</span>
            </>
          ) : (
            'Practice mode'
          )}{' '}
          <FiInfo />
        </button>
        <h1>
          Super Bowl <span>Prop Sheet</span>
        </h1>
        <div className={s.meta}>
          <span>
            <LuClipboardCheck />
            {questions.length} props
          </span>
          <span>
            <FiLayers />
            {review} sections
          </span>
          <span>
            <FiClock />~{Math.max(1, Math.ceil(questions.length / 5))} min
          </span>
        </div>
      </div>
      <div className={s.grid}>
        <aside className={s.rail}>
          <div className={'panel ' + s.progress}>
            <div className={s.summary}>
              <strong>Your progress</strong>
              <span>
                {count} / {questions.length}
              </span>
            </div>
            {progress}
            <nav aria-label="Prop sections">
              {choices.map(({ Icon, name, total, picked }, i) => (
                <button key={i} aria-current={page === i ? 'step' : undefined} onClick={() => go(i)}>
                  <Icon />
                  {name}
                  <small>
                    {picked === total ? <FiCheckCircle color="#16815d" /> : picked + '/' + total}
                  </small>
                </button>
              ))}
              <button
                className={s.reviewBtn}
                aria-current={page === review ? 'step' : undefined}
                onClick={() => go(review)}
              >
                <LuClipboardCheck />
                Review picks <FiArrowRight />
              </button>
            </nav>
          </div>
          <div className={s.saved} role="status">
            {saved ? (
              <>
                <FiCheckCircle />{' '}
                {count ? 'Draft saved on this device' : 'Picks autosave on this device'}
              </>
            ) : (
              <>
                <FiCloudOff /> Draft storage unavailable
              </>
            )}
          </div>
        </aside>
        <div className={s.main}>
          <div className={s.toolbar}>
            <h2 tabIndex={-1} ref={heading}>
              {section?.name || 'Review picks'}
            </h2>
            {section && (undo || remaining.some((q) => q.options.length > 0)) && (
              <button
                className={s.quick}
                onClick={shuffle}
                title="Randomly fill unanswered choices in this section"
              >
                <FiShuffle />
                {undo ? 'Undo quick pick' : 'Quick pick'}
              </button>
            )}
            {!section && count > 0 && (
              <button className={s.quick} onClick={() => setModal('reset')}>
                Clear picks
              </button>
            )}
          </div>
          {section ? (
            <>
              {validation && remaining.length > 0 && (
                <p role="alert" className={s.warning}>
                  Choose an answer for each highlighted prop to continue.
                </p>
              )}
              {!saved && (
                <p role="alert" className={s.warning}>
                  Draft storage unavailable. Keep this page open to retain your picks.
                </p>
              )}
              <div className={s.cards}>
                {section.questions.map((q, index) => {
                  const invalid = validation && !hasPick(q)
                  return (
                    <fieldset
                      tabIndex={-1}
                      id={'q-' + q.id}
                      key={q.id}
                      aria-invalid={invalid}
                      className={'panel ' + s.question}
                    >
                      <legend>
                        <b>{String(index + 1).padStart(2, '0')}</b>
                        <span>
                          {q.text}
                          {q.lineValue != null && !q.options.includes('O') && ' (' + q.lineValue + ')'}
                        </span>
                      </legend>
                      <PickOptions
                        question={q}
                        value={picks[q.id]}
                        change={(answer) => {
                          setUndo(null)
                          setPicks({ ...picks, [q.id]: answer })
                        }}
                      />
                    </fieldset>
                  )
                })}
              </div>
            </>
          ) : (
            <>
              <p>
                {complete
                  ? onSubmit
                    ? 'Check your answers. Submitting locks your picks.'
                    : 'Practice complete! These picks stay on this device.'
                  : `${questions.length - count} unanswered. Tap a prop to make your pick.`}
              </p>
              {data.map((part, i) => (
                <section key={i} className={'panel ' + s.review}>
                  <h3>{part.name}</h3>
                  {part.questions.map((q) => (
                    <button key={q.id} onClick={() => go(i, q)}>
                      {q.text}
                      <strong>{hasPick(q) ? optionLabel(picks[q.id], q.lineValue) : 'Pick now'}</strong>
                    </button>
                  ))}
                </section>
              ))}
            </>
          )}
          <div className={s.bottom}>
            <div className={s.mobileSummary}>
              <label>
                <FiList />
                Sections <FiChevronDown />
                <select
                  aria-label="Jump to section"
                  value={page}
                  onChange={(e) => go(Number(e.target.value))}
                >
                  {choices.map(({ name, picked, total }, i) => (
                    <option key={i} value={i}>
                      {name} ({picked}/{total})
                    </option>
                  ))}
                  <option value={review}>Review picks</option>
                </select>
              </label>
              {progress}
              <span>
                {count}/{questions.length}
              </span>
            </div>
            <div className={s.actions}>
              {page > 0 && (
                <button
                  className="action secondary"
                  aria-label="Previous section"
                  onClick={() => go(page - 1)}
                >
                  <FiArrowLeft />
                </button>
              )}
              {section ? (
                <button className="action" onClick={nextPage}>
                  {page === review - 1 ? (complete ? 'Review picks' : 'Finish picks') : 'Next section'}{' '}
                  <FiArrowRight />
                </button>
              ) : !complete ? (
                <button className="action" onClick={nextPageFromReview}>
                  Finish picks <FiArrowRight />
                </button>
              ) : onSubmit ? (
                <button
                  className="action"
                  onClick={() => {
                    setError('')
                    setModal('submit')
                  }}
                >
                  <FiLock />
                  Submit picks
                </button>
              ) : (
                <Link className="action" href={user ? '/profile' : '/signup'}>
                  {user ? 'My groups' : 'Sign up to play with friends'} <FiArrowRight />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
      <Modal
        centered
        show={!!modal}
        onHide={() => {
          if (!busy) setModal(null)
        }}
      >
        <Modal.Header closeButton={!busy}>
          <Modal.Title>
            {modal === 'help'
              ? onSubmit
                ? groupName
                : 'Practice mode'
              : modal === 'reset'
                ? 'Clear all picks?'
                : 'Lock in your picks?'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {modal === 'help' && (
            <>
              <p>
                {onSubmit
                  ? 'Make your picks and submit before kickoff. Follow your group’s scores as answers come in.'
                  : 'Try the Super Bowl LIX matchup with a sample sheet. Practice picks stay on this device and don’t count toward group scores.'}
              </p>
              <p>
                Quick pick fills unanswered choices in the current section at random. Tap any answer to
                change it.
              </p>
              <Link href={user ? '/profile' : '/signup'} className="action">
                {user ? 'My groups' : 'Sign up to play'}
              </Link>
            </>
          )}
          {modal === 'reset' && 'This removes every pick on this sheet from this device.'}
          {modal === 'submit' && (
            <>
              Your {count} picks for {groupName} will be final. You can’t edit them after submitting.
              {error && (
                <div className="alert alert-danger mt-3" role="alert">
                  {error}
                </div>
              )}
            </>
          )}
        </Modal.Body>
        {modal && modal !== 'help' && (
          <Modal.Footer>
            <button className="action secondary" disabled={busy} onClick={() => setModal(null)}>
              Cancel
            </button>
            {modal === 'reset' ? (
              <button
                className="action"
                onClick={() => {
                  setModal(null)
                  setPicks({})
                  go(0)
                }}
              >
                Clear picks
              </button>
            ) : (
              <button className="action" disabled={busy} onClick={submit}>
                <FiCheck />
                {busy ? 'Submitting…' : 'Confirm submission'}
              </button>
            )}
          </Modal.Footer>
        )}
      </Modal>
    </div>
  )

  function nextPageFromReview() {
    const index = data.findIndex((part) => part.questions.some((q) => !hasPick(q)))
    go(
      index,
      data[index].questions.find((q) => !hasPick(q)),
    )
  }
}
