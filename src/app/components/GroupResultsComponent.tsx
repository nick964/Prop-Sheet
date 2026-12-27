import { Image } from 'react-bootstrap'
import { LuTrophy } from 'react-icons/lu'
import s from './Results.module.css'

export type Row = {
  name: string
  icon: string | null
  note: string
  rank: number | null
  score: number | null
  me?: boolean
}

export default function GroupResults({ rows }: { rows: Row[] }) {
  return (
    <ol className={'panel ' + s.board}>
      {!rows.length && <li>No scores yet.</li>}
      {rows.map((row, i) => (
        <li key={i} aria-current={row.me || undefined}>
          {row.score != null && (
            <strong className={s.rank}>
              {row.rank === 1 && row.score > 0 ? <LuTrophy aria-label="First place" /> : (row.rank ?? '–')}
            </strong>
          )}
          {row.icon ? (
            <Image alt="" src={row.icon} loading="lazy" referrerPolicy="no-referrer" />
          ) : (
            <b>{row.name[0]?.toUpperCase()}</b>
          )}
          <div>
            {row.name}
            {row.me && ' (you)'}
            <small>{row.note}</small>
          </div>
          {row.score != null && <strong>{row.score} pts</strong>}
        </li>
      ))}
    </ol>
  )
}
