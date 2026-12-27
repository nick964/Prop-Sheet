import { caller, route } from '@/lib/server/http'
import { joinGroup } from '@/lib/server/pool'

export const POST = route<RouteContext<'/api/groups/[id]/join'>>(async (request, { params }) =>
  joinGroup(await caller(request), (await params).id))
