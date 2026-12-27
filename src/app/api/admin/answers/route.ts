import { admin, body, route } from '@/lib/server/http'
import { setAnswers } from '@/lib/server/pool'
import { answersInput } from '@/lib/server/schema'

export const maxDuration = 60
export const POST = route(async request => {
  await admin(request)
  return setAnswers((await body(request, answersInput)).answers)
})
