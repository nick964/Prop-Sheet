'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  FiArrowRight,
  FiChevronLeft,
  FiChevronRight,
  FiMousePointer,
  FiPause,
  FiPlay,
} from 'react-icons/fi'
import PickOptions from './PickOptions'
import { practice } from './practice'
import s from './HomePage.module.css'

const samples = [
  {
    ...practice[4].questions[2],
    text: 'What color Gatorade will they dump on the winning coach?',
    answer: 'Blue',
  },
  { ...practice[0].questions[0], answer: 'Tails' },
  { ...practice[1].questions[2], answer: 'O' },
  { ...practice[3].questions[3], answer: 'Y' },
]

export default function SampleProps() {
  const card = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [picks, setPicks] = useState<Record<string, string>>({})
  const [playing, setPlaying] = useState(false)
  const [inView, setInView] = useState(false)
  const [picked, setPicked] = useState(false)
  const question = samples[index]
  const animate = playing && inView
  const demoPick = picked ? question.answer : undefined
  // Each demo taps the middle row of the two-column answer grid.
  const rightColumn = question.options.indexOf(question.answer) % 2 === 1

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => setPlaying(!motion.matches)
    updateMotion()
    motion.addEventListener('change', updateMotion)

    const threshold = 0.2
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.intersectionRatio >= threshold)
        if (entry.intersectionRatio < threshold) setPicked(false)
      },
      { threshold },
    )
    observer.observe(card.current!)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', updateMotion)
    }
  }, [])

  function move(step: number, autoplay = false) {
    setPlaying(autoplay)
    setPicked(false)
    setIndex((current) => (current + step + samples.length) % samples.length)
  }

  return (
    <div ref={card} className={s.sample}>
      <div className={s.controls}>
        <span>Sample props</span>
        <button
          aria-label={playing ? 'Pause sample props' : 'Play sample props'}
          onClick={() => {
            setPicked(false)
            setPlaying(!playing)
          }}
        >
          {playing ? <FiPause /> : <FiPlay />}
        </button>
        <button aria-label="Previous sample prop" onClick={() => move(-1)}>
          <FiChevronLeft />
        </button>
        {index + 1} / {samples.length}
        <button aria-label="Next sample prop" onClick={() => move(1)}>
          <FiChevronRight />
        </button>
      </div>
      <fieldset
        className={animate ? s.playing : undefined}
        data-picked={animate && picked}
        onAnimationEnd={(event) => {
          if (animate && event.target === event.currentTarget) move(1, true)
        }}
        onFocus={() => setPlaying(false)}
      >
        <legend aria-live={playing ? 'off' : 'polite'}>
          <span key={question.id}>{question.text}</span>
        </legend>
        <div key={question.id} className={s.answers} data-pair={question.options.length === 2}>
          <PickOptions
            question={question}
            value={playing ? demoPick : picks[question.id]}
            change={(answer) => {
              setPlaying(false)
              setPicks({ ...picks, [question.id]: answer })
            }}
          />
          {animate && (
            <FiMousePointer
              aria-hidden
              className={s.pointer}
              style={{ left: rightColumn ? '75%' : '25%' }}
              onAnimationEnd={() => setPicked(true)}
            />
          )}
        </div>
      </fieldset>
      <p>Just for fun. Sample picks don’t count toward the prize.</p>
      <Link href="/practice">
        Try the full practice sheet <FiArrowRight />
      </Link>
    </div>
  )
}
