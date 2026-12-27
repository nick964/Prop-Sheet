'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FiArrowRight, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import PickOptions from './PickOptions'
import { practice } from './practice'
import s from './HomePage.module.css'

const samples = [
  { ...practice[4].questions[2], text: 'What color Gatorade will they dump on the winning coach?' },
  practice[0].questions[0], // Coin toss
  practice[1].questions[2], // First-half points
  practice[3].questions[3], // Halftime fireworks
]

export default function SampleProps() {
  const [index, setIndex] = useState(0)
  const [picks, setPicks] = useState<Record<string, string>>({})
  const question = samples[index]

  return (
    <div className={s.sample}>
      <div className={s.controls}>
        <span>Sample props</span>
        <button
          aria-label="Previous sample prop"
          onClick={() => setIndex((index + samples.length - 1) % samples.length)}
        >
          <FiChevronLeft />
        </button>
        {index + 1} / {samples.length}
        <button
          aria-label="Next sample prop"
          onClick={() => setIndex((index + 1) % samples.length)}
        >
          <FiChevronRight />
        </button>
      </div>
      <fieldset>
        <legend aria-live="polite">{question.text}</legend>
        <PickOptions
          question={question}
          value={picks[question.id]}
          change={(answer) => setPicks({ ...picks, [question.id]: answer })}
        />
      </fieldset>
      <p>Just for fun. Sample picks don’t count toward the prize.</p>
      <Link href="/practice">
        Try the full practice sheet <FiArrowRight />
      </Link>
    </div>
  )
}
