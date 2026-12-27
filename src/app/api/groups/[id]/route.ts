import { body, caller, route } from '@/lib/server/http'
import { deleteGroup, previewGroup, updateGroup } from '@/lib/server/pool'
import { groupInput } from '@/lib/server/schema'

type Context = RouteContext<'/api/groups/[id]'>

export const GET = route<Context>(async (_, { params }) => previewGroup((await params).id))
export const PATCH = route<Context>(async (request, { params }) =>
  updateGroup(await caller(request), (await params).id, await body(request, groupInput)))
export const DELETE = route<Context>(async (request, { params }) => deleteGroup(await caller(request), (await params).id))
