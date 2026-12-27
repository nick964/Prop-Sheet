import { z } from 'zod'

const id = z.string().regex(/^[\w-]{1,40}$/, 'Invalid id.')
const text = (max: number) => z.string().trim().max(max)

export const groupInput = z.object({
  name: text(50).min(3, 'Group name must be at least 3 characters'),
  description: text(500).default(''),
  venmoLink: text(40).regex(/^(@?[\w-]+)?$/, 'Invalid Venmo username format')
    .transform(v => v && !v.startsWith('@') ? '@' + v : v).default(''),
  groupCost: z.number().min(0, 'Group cost cannot be negative').max(100000).default(0),
})

const answers = z.record(id, text(100)).refine(a => Object.keys(a).length <= 200, 'Too many answers.')
export const picksInput = z.object({ picks: answers })
export const answersInput = z.object({ answers })

export const stateInput = z.object({ started: z.boolean(), ended: z.boolean(), final: z.boolean() }).partial()

export const sheetInput = z.object({
  sections: z.array(z.object({
    id, name: text(60).min(1, 'Every section needs a name.'),
    questions: z.array(z.object({
      id, text: text(300).min(1, 'Every prop needs a question.'),
      questionType: z.enum(['radio', 'text', 'number']),
      lineValue: z.number().nullable(),
      options: z.array(text(60).min(1, 'Options can’t be blank.')).max(20),
    })).max(100),
  })).max(30),
}).superRefine(({ sections }, ctx) => {
  const questions = sections.flatMap(s => s.questions)
  if (questions.length > 200) ctx.addIssue({ code: 'custom', message: 'A sheet can have at most 200 props.' })
  if (new Set(questions.map(q => q.id)).size !== questions.length) ctx.addIssue({ code: 'custom', message: 'Two props share the same id.' })
  for (const q of questions) {
    if (q.options.length === 1 || new Set(q.options).size !== q.options.length)
      ctx.addIssue({ code: 'custom', message: `“${q.text}” needs at least two different options.` })
  }
})
