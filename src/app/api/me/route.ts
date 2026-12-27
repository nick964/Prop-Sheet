import { caller, route } from '@/lib/server/http'
import { getMe } from '@/lib/server/pool'

export const GET = route(async request => getMe(await caller(request)))
