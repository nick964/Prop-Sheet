'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { onIdTokenChanged, signOut, type User } from 'firebase/auth'
import { clientAuth } from './firebase'

export type SessionUser = { id: string; name: string; email: string; icon: string | null; admin: boolean }
type Session = { user: SessionUser | null; loading: boolean; logOut: () => Promise<void> }

const Context = createContext<Session>({ user: null, loading: true, logOut: async () => {} })
export const useSession = () => useContext(Context)

async function describe(user: User): Promise<SessionUser> {
  const { claims } = await user.getIdTokenResult()
  return {
    id: user.uid, email: user.email ?? '', icon: user.photoURL, admin: claims.admin === true,
    name: user.displayName || user.email?.split('@')[0] || 'Player',
  }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ user: SessionUser | null; loading: boolean }>({ user: null, loading: true })
  useEffect(() => {
    let latest = 0
    return onIdTokenChanged(clientAuth(), async user => {
      const turn = ++latest
      const next = user ? await describe(user).catch(() => null) : null
      if (turn === latest) setState(old => ({
        loading: false,
        // Tokens refresh hourly. Keep the same object unless something changed, so pages don't reload.
        user: JSON.stringify(old.user) === JSON.stringify(next) ? old.user : next,
      }))
    })
  }, [])
  const logOut = useCallback(() => signOut(clientAuth()), [])
  const value = useMemo(() => ({ ...state, logOut }), [state, logOut])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
