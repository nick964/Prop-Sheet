import { caller, route } from '@/lib/server/http'
import { getBoard } from '@/lib/server/pool'

export const maxDuration = 30
export const GET = route<RouteContext<'/api/groups/[id]/board'>>(async (request, { params }) =>
  getBoard(await caller(request), (await params).id))
