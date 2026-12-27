import { body, caller, route } from '@/lib/server/http'
import { createGroup } from '@/lib/server/pool'
import { groupInput } from '@/lib/server/schema'

export const POST = route(async request => createGroup(await caller(request), await body(request, groupInput)))
