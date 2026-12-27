'use client'

import { useState } from 'react'
import { Modal } from 'react-bootstrap'
import { FiPlus, FiUsers, FiShare2, FiEdit2, FiTrash2, FiArrowRight } from 'react-icons/fi'
import Link from 'next/link'
import { api, useApi } from '@/lib/api'
import { score, type Me, type MyGroup } from '@/lib/game'
import { useLive } from '@/lib/live'
import GameStatus from './GameStatus'
import s from './ProfileComponent.module.css'

export default function ProfileComponent() {
  const me = useApi<Me>('me')
  const game = useLive('game')
  const [modal, setModal] = useState<{ kind: 'share' | 'delete'; group: MyGroup } | null>(
    null,
  )
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const link = modal ? window.location.origin + '/signup?groupid=' + modal.group.id : ''

  function close() {
    setModal(null)
    setMessage('')
  }
  async function deleteGroup() {
    if (modal?.kind !== 'delete') return
    setBusy(true)
    try {
      await api('groups/' + modal.group.id, { method: 'DELETE' })
      me.reload()
      close()
    } catch (error) {
      setMessage((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (!me.data || !game.data) return <GameStatus error={me.error || game.error} retry={me.error ? me.reload : undefined} />
  const { groups } = me.data
  const { started, answers } = game.data

  return (
    <div className="page">
      <div className={s.heading}>
        <h1>My groups</h1>
        {!started && (
          <Link className="action" href="/create-group">
            <FiPlus />
            Create group
          </Link>
        )}
      </div>
      {started && <p>Picks are closed. Follow your group’s results below.</p>}
      {!groups.length && (
        <div className="panel message">
          <FiUsers />
          <h2>Start your first group</h2>
          <p>
            Create a group to get an invite link for friends, or open an invite link someone sent you.
          </p>
          <Link href="/practice" className="action secondary">
            Try a practice sheet
          </Link>
        </div>
      )}
      {groups.map((group) => {
        const { submitted } = group
        const track = submitted || started
        return (
          <article className={'panel ' + s.group} key={group.id}>
            <div className={s.identity}>
              <FiUsers />
              <div>
                <h2>{group.name}</h2>
                <span>
                  {group.memberCount} {group.memberCount === 1 ? 'member' : 'members'} ·{' '}
                  {submitted
                    ? 'Submitted' + (started ? ` · ${score(group.picks, answers)} pts` : '')
                    : track
                      ? 'No entry'
                      : 'Picks open'}
                </span>
              </div>
            </div>
            {(!!group.groupCost || group.venmoLink) && (
              <p>
                {!!group.groupCost && <>Entry fee ${group.groupCost} </>}
                {group.venmoLink && (
                  <a
                    href={'https://venmo.com/' + group.venmoLink.replace('@', '')}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Pay {group.venmoLink} on Venmo
                  </a>
                )}
              </p>
            )}
            <div className={s.actions}>
              <Link className="action" href={(track ? '/track/' : '/submit/') + group.id}>
                {track ? 'Track results' : 'Make picks'}
                <FiArrowRight />
              </Link>
              {!started && (
                <button className="action secondary" onClick={() => setModal({ kind: 'share', group })}>
                  <FiShare2 />
                  Invite
                </button>
              )}
              {group.admin && (
                <>
                  <Link className="action secondary" href={'/update-group/' + group.id}>
                    <FiEdit2 />
                    Edit
                  </Link>
                  <button
                    className="action secondary text-danger"
                    onClick={() => setModal({ kind: 'delete', group })}
                  >
                    <FiTrash2 />
                    Delete
                  </button>
                </>
              )}
            </div>
          </article>
        )
      })}
      <Modal
        centered
        show={!!modal}
        onHide={() => {
          if (!busy) close()
        }}
      >
        <Modal.Header closeButton={!busy}>
          <Modal.Title>{modal?.kind === 'delete' ? 'Delete group?' : 'Invite friends'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {modal?.kind === 'delete' ? (
            <>
              <p>Deleting {modal.group.name} removes all members. This cannot be undone.</p>
              <button className="btn btn-danger w-100" disabled={busy} onClick={deleteGroup}>
                {busy ? 'Deleting…' : 'Delete group'}
              </button>
            </>
          ) : (
            <>
              <p>Share this link to join {modal?.group.name}.</p>
              <input
                className="form-control mb-3"
                readOnly
                aria-label="Invite link"
                value={link}
                onFocus={(e) => e.target.select()}
              />
              <button
                className="action w-100"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link)
                    setMessage('Invite link copied!')
                  } catch {
                    setMessage('Select the link above to copy it manually.')
                  }
                }}
              >
                Copy invite link
              </button>
            </>
          )}
          <div role="status" className="mt-2">
            {message}
          </div>
        </Modal.Body>
      </Modal>
    </div>
  )
}
