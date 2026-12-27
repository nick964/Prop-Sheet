'use client'

import { useEffect, useState } from 'react'
import { NEW_GAME, type GameState, type Leaderboard, type Section } from './game'

type Live = { game: GameState; questions: { sections: Section[] }; leaderboard: Leaderboard }
const EMPTY: Live = {
  game: NEW_GAME,
  questions: { sections: [] },
  leaderboard: { lockId: null, entries: [], total: 0, histogram: [] },
}

// Loaded on demand so pages without live data don't ship the Firestore SDK.
let store: Promise<typeof import('./firestore')> | undefined
const firestore = () => store ??= import('./firestore')

/** Follows one public document. `data` is undefined until the first value arrives. */
export function useLive<K extends keyof Live>(name: K) {
  const [data, setData] = useState<Live[K]>()
  const [error, setError] = useState(false)
  useEffect(() => {
    let stop: (() => void) | undefined
    let gone = false
    firestore().then(({ follow }) => {
      if (gone) return
      stop = follow(name, value => { setData({ ...EMPTY[name], ...value } as Live[K]); setError(false) }, () => setError(true))
    }).catch(() => setError(true))
    return () => { gone = true; stop?.() }
  }, [name])
  return { data, error }
}
