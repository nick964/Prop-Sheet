import { FiCheck, FiTrendingUp, FiTrendingDown } from 'react-icons/fi'
import type { Question } from '@/lib/game'
import styles from './Sheet.module.css'

const labels: Record<string, string> = { Y: 'Yes', N: 'No', O: 'Over', U: 'Under' }
export function optionLabel(value: string, line?: number | null) {
  const label = labels[value] ?? value
  return line != null && (value === 'O' || value === 'U') ? `${label} ${line}` : label
}

function Coin({ heads }: { heads: boolean }) {
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
      <circle cx="16" cy="17" r="14" fill="#df8a05" stroke="#c47a00" />
      <circle cx="16" cy="15" r="14" fill="#ffce32" stroke="#d89405" />
      <circle cx="16" cy="15" r="11" fill="#ffdd54" stroke="#ea9c00" strokeWidth="1.5" />
      <path
        d="M5 13A11 11 0 0 1 20 5"
        fill="none"
        stroke="#fff4b8"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        fill="#ce8000"
        d={
          heads
            ? 'M10 22L13 18C6 8 18 5 20 11L20 13L22 16H20L19 19H17L19 22Z'
            : 'M16 7L18 12L24 13L20 17L21 23L16 20L11 23L12 17L8 13L14 12Z'
        }
      />
    </svg>
  )
}

function Helmet({ red }: { red: boolean }) {
  return (
    <svg
      width="32"
      height="28"
      viewBox="0 0 36 30"
      aria-hidden
      style={{ transform: red ? undefined : 'scaleX(-1)' }}
    >
      <path
        d="M24 13L32 16L34 24L23 27L18 20M20 19L33 20M28 15L28 26"
        stroke="#535b64"
        strokeWidth="2.1"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M3 22C-3 8 7 1 15 1C23 1 28 7 28 14L19 15L17 25L13 26L9 21Z"
        fill={red ? '#dd2638' : '#00505b'}
      />
      <path d="M4 12Q8 0 20 5Q10 4 4 12" fill="white" opacity=".6" />
      <path
        d={
          red
            ? 'M6 11L12 12L12 9L20 13L11 18V15L6 16L8 13Z'
            : 'M3 9Q17 7 19 14L15 13L16 16L12 14Q9 15 3 9'
        }
        fill="#fff"
      />
      <circle cx="15" cy="20" r="1.6" fill="#182132" />
    </svg>
  )
}

function OptionArt({ value }: { value: string }) {
  switch (value.toLowerCase()) {
    case 'heads':
      return <Coin heads />
    case 'tails':
      return <Coin heads={false} />
    case 'chiefs':
      return <Helmet red />
    case 'eagles':
      return <Helmet red={false} />
    case 'o':
      return <FiTrendingUp color="#08795b" size={21} />
    case 'u':
      return <FiTrendingDown color="#cd4141" size={21} />
    default:
      return null
  }
}

export default function PickOptions({
  question,
  value,
  change,
}: {
  question: Question
  value?: string
  change: (answer: string) => void
}) {
  if (!question.options.length) {
    const numeric = !['text', 'radio'].includes(question.questionType)
    return (
      <input
        className="form-control"
        type={numeric ? 'number' : 'text'}
        step={numeric ? 'any' : undefined}
        placeholder="Your pick"
        aria-label={question.text}
        value={value || ''}
        onChange={(event) => change(event.target.value)}
      />
    )
  }
  return (
    <div className={styles.options}>
      {question.options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={String(question.id)}
            value={option}
            checked={value === option}
            onChange={() => change(option)}
          />
          <span>
            <OptionArt value={option} />
            {optionLabel(option, question.lineValue)}
            {value === option && <FiCheck className={styles.tick} strokeWidth={3} />}
          </span>
        </label>
      ))}
    </div>
  )
}
