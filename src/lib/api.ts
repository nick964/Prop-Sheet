'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSession } from './auth'
import { clientAuth } from './firebase'
import type { GroupBoard } from './game'

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export async function api<T = unknown>(path: string, { method = 'GET', body, signal }: {
  method?: string; body?: unknown; signal?: AbortSignal
} = {}): Promise<T> {
  const token = await clientAuth().currentUser?.getIdToken()
  const response = await fetch('/api/' + path, {
    method, signal,
    headers: { ...(token && { Authorization: 'Bearer ' + token }), ...(body !== undefined && { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(error => {
    if (signal?.aborted) throw error
    throw new ApiError(0, 'Couldn’t connect. Check your connection and try again.')
  })
  const json = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(response.status, json?.error ?? 'Something went wrong. Please try again.')
  return json
}

/** Loads something for the signed-in user. Keeps the last good copy if a reload fails. */
export function useApi<T>(path: string | null) {
  const { user } = useSession()
  const key = user && path ? user.id + ' ' + path : null
  const [result, setResult] = useState<{ key: string; data?: T; error?: ApiError }>()
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!key || !path) return
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal }).then(
      data => setResult({ key, data }),
      error => { if (!controller.signal.aborted) setResult(old => ({ key, data: old?.key === key ? old.data : undefined, error })) },
    )
    return () => controller.abort()
  }, [key, path, attempt])
  const reload = useCallback(() => setAttempt(n => n + 1), [])
  const current = result?.key === key ? result : undefined
  return { data: current?.data, error: current?.error, reload }
}

/** Everyone's picks for a group. They're frozen at kickoff, so this only reloads when the lock changes. */
export function useBoard(groupId: string, lockId: string | null | undefined) {
  const board = useApi<GroupBoard>(`groups/${encodeURIComponent(groupId)}/board`)
  const { data, reload } = board
  const stale = !!data && lockId !== undefined && data.lockId !== lockId
  useEffect(() => {
    if (!stale) return
    // Kickoff reaches every open phone in the same second. Spread the reloads out.
    const timer = setTimeout(reload, Math.random() * 6000)
    return () => clearTimeout(timer)
  }, [stale, data, reload])
  return board
}
