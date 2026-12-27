import { body, caller, route } from '@/lib/server/http'
import { submitPicks } from '@/lib/server/pool'
import { picksInput } from '@/lib/server/schema'

export const POST = route<RouteContext<'/api/groups/[id]/picks'>>(async (request, { params }) =>
  submitPicks(await caller(request), (await params).id, (await body(request, picksInput)).picks))
