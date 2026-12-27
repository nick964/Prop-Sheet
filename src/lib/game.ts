// Shapes and scoring shared by the server and the browser. Keep this file free
// of Firebase imports: scores are worked out on each device from one live
// document, so the same code has to run in both places.

export type Question = {
  id: string
  text: string
  questionType: string
  lineValue: number | null
  /** Empty for a free-form answer. */
  options: string[]
}
export type Section = { id: string; name: string; questions: Question[] }

/** Question id -> answer. */
export type Answers = Record<string, string>

export type GameState = {
  started: boolean
  ended: boolean
  final: boolean
  /** Identifies one frozen set of picks. Null while picks are open. */
  lockId: string | null
  answers: Answers
}

export type LeaderboardEntry = { name: string; icon: string | null; group: string; score: number; rank: number }
export type Leaderboard = {
  lockId: string | null
  entries: LeaderboardEntry[]
  total: number
  /** histogram[score] = number of entries on that score, so a device can find its own global rank. */
  histogram: number[]
}

export type GroupInfo = {
  id: string
  name: string
  description: string
  venmoLink: string
  groupCost: number
}
export type BoardMember = {
  name: string
  icon: string | null
  admin: boolean
  submitted: boolean
  /** Only filled in once picks are locked. */
  picks: Answers
}
export type GroupBoard = {
  group: GroupInfo
  lockId: string | null
  me: { index: number; submitted: boolean; picks: Answers }
  members: BoardMember[]
}
export type MyGroup = GroupInfo & { admin: boolean; submitted: boolean; memberCount: number; picks: Answers }
export type Me = { groups: MyGroup[] }
export type GroupPreview = { id: string; name: string; description: string; admin: string }

export const NEW_GAME: GameState = { started: false, ended: false, final: false, lockId: null, answers: {} }

export function score(picks: Answers, answers: Answers) {
  let total = 0
  for (const id in answers) if (answers[id] !== '' && picks[id] === answers[id]) total++
  return total
}

/** Highest score first. Ties share a rank (1, 2, 2, 4). People who never submitted come last, unranked. */
export function rank<T extends { picks: Answers; submitted: boolean }>(entries: T[], answers: Answers) {
  const scored = entries.map(entry => ({ ...entry, score: entry.submitted ? score(entry.picks, answers) : 0, rank: null as number | null }))
  scored.sort((a, b) => Number(b.submitted) - Number(a.submitted) || b.score - a.score)
  scored.forEach((entry, i) => {
    if (entry.submitted) entry.rank = i > 0 && scored[i - 1].score === entry.score ? scored[i - 1].rank : i + 1
  })
  return scored
}

export function globalRank(board: Leaderboard, myScore: number) {
  return board.histogram.slice(myScore + 1).reduce((sum, n) => sum + n, 0) + 1
}
