const ALLOWED = /^\/(profile|create-group|global-leaderboard|admin(\/questions)?|(submit|track|update-group)\/[\w-]+|(signup|signedup)\?groupid=[\w-]+)$/

/** Where to go after logging in. Only known pages, so a link can't send people to another site. */
export const safeNext = (next: string | null) => (next && ALLOWED.test(next) ? next : '/profile')

const KEY = 'propsheet:login-email'
/** Remembers who asked for a link on this device. Storage can be blocked, so it's only a convenience. */
export const linkEmail = {
  get: () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } },
  set: (email: string) => { try { localStorage.setItem(KEY, email) } catch {} },
  clear: () => { try { localStorage.removeItem(KEY) } catch {} },
}
