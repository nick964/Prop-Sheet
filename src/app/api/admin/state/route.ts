import { admin, body, route } from '@/lib/server/http'
import { setState } from '@/lib/server/pool'
import { stateInput } from '@/lib/server/schema'

export const maxDuration = 60 // Kickoff freezes every group's picks.
export const POST = route(async request => {
  await admin(request)
  return setState(await body(request, stateInput))
})
