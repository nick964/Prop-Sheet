import { admin, body, route } from '@/lib/server/http'
import { saveSheet } from '@/lib/server/pool'
import { sheetInput } from '@/lib/server/schema'

export const PUT = route(async request => {
  await admin(request)
  return saveSheet((await body(request, sheetInput)).sections)
})
