export async function onRequest(context) {
  const { request, env, params } = context
  const path = params.path || []
  
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Credentials': 'true',
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const user = await getUserFromRequest(request, env)
  const isAdmin = user && (user.role === 'admin' || user.role === 'owner')

  try {
    if (request.method === 'GET') {
      if (path.length === 0) {
        if (!isAdmin) return forbidden()
        return handleListUsers(env)
      }
      if (path[0] === 'verifications') return handleUserVerifications(env, path[1])
      if (path[0] === 'levels') return handleUserLevels(env, path[1])
      if (path[0] === 'badges') return handleUserBadges(env, path[1])
      if (path[0] === 'clans') return handleUserClans(env, path[1])
      return handleGetUser(env, path[0])
    }

    if (request.method === 'PUT') {
      if (!isAdmin) return forbidden()
      return handleUpdateUser(request, env, path[0])
    }

    if (request.method === 'PATCH') {
      if (!isAdmin) return forbidden()
      return handlePatchUser(request, env, path[0])
    }

    if (request.method === 'DELETE') {
      if (!isAdmin) return forbidden()
      return handleDeleteUser(env, path[0])
    }

    return jsonResponse({ error: 'Method not allowed' }, 405)
  } catch (error) {
    return jsonResponse({ error: error.message }, 500)
  }
}

async function handleListUsers(env) {
  const index = await env.SCL_KV.get('index:users', { type: 'json' }) || []
  const users = []
  for (const id of index) {
    const u = await env.SCL_KV.get(`user:id:${id}`, { type: 'json' })
    if (u) users.push(u)
  }
  users.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  return jsonResponse({ users })
}

async function handleGetUser(env, identifier) {
  let user = null
  if (identifier.startsWith('usr_')) {
    user = await env.SCL_KV.get(`user:id:${identifier}`, { type: 'json' })
  } else {
    user = await env.SCL_KV.get(`user:username:${identifier.toLowerCase()}`, { type: 'json' })
  }
  if (!user) return jsonResponse({ error: 'Not found' }, 404)
  
  const { discordId, email, ...safeUser } = user
  return jsonResponse({ user: safeUser })
}

async function handleUserVerifications(env, username) {
  const user = await env.SCL_KV.get(`user:username:${username.toLowerCase()}`, { type: 'json' })
  if (!user) return jsonResponse({ error: 'User not found' }, 404)

  const index = await env.SCL_KV.get('index:verifications', { type: 'json' }) || []
  const verifications = []
  for (const id of index) {
    const v = await env.SCL_KV.get(`verification:${id}`, { type: 'json' })
    if (v && v.verifierId === user.id) verifications.push(v)
  }
  verifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  return jsonResponse({ verifications })
}

async function handleUserLevels(env, username) {
  const user = await env.SCL_KV.get(`user:username:${username.toLowerCase()}`, { type: 'json' })
  if (!user) return jsonResponse({ error: 'User not found' }, 404)

  const index = await env.SCL_KV.get('index:levels', { type: 'json' }) || []
  const levels = []
  for (const id of index) {
    const level = await env.SCL_KV.get(`level:${id}`, { type: 'json' })
    if (level && (level.submittedBy === user.id || level.creator === user.username)) levels.push(level)
  }
  return jsonResponse({ levels })
}

async function handleUserBadges(env, username) {
  const user = await env.SCL_KV.get(`user:username:${username.toLowerCase()}`, { type: 'json' })
  if (!user) return jsonResponse({ error: 'User not found' }, 404)

  const badges = user.badges || []
  return jsonResponse({ badges })
}

async function handleUserClans(env, username) {
  const user = await env.SCL_KV.get(`user:username:${username.toLowerCase()}`, { type: 'json' })
  if (!user) return jsonResponse({ error: 'User not found' }, 404)

  const clans = []
  if (user.clan) {
    const clan = await env.SCL_KV.get(`clan:${user.clan}`, { type: 'json' })
    if (clan) clans.push({ ...clan, role: user.clanRole })
  }
  return jsonResponse({ clans })
}

async function handleUpdateUser(request, env, identifier) {
  const user = await getUserByIdentifier(env, identifier)
  if (!user) return jsonResponse({ error: 'Not found' }, 404)

  const data = await request.json()
  const updated = { ...user, ...data, updatedAt: new Date().toISOString() }
  
  await env.SCL_KV.put(`user:id:${user.id}`, JSON.stringify(updated))
  await env.SCL_KV.put(`user:username:${updated.username.toLowerCase()}`, JSON.stringify(updated))
  await env.SCL_KV.put(`user:discord:${updated.discordId}`, JSON.stringify(updated))
  
  return jsonResponse({ user: updated })
}

async function handlePatchUser(request, env, identifier) {
  return handleUpdateUser(request, env, identifier)
}

async function handleDeleteUser(env, identifier) {
  const user = await getUserByIdentifier(env, identifier)
  if (!user) return jsonResponse({ error: 'Not found' }, 404)

  if (user.role === 'owner') return jsonResponse({ error: 'Cannot delete owner' }, 403)

  await env.SCL_KV.delete(`user:id:${user.id}`)
  await env.SCL_KV.delete(`user:username:${user.username.toLowerCase()}`)
  await env.SCL_KV.delete(`user:discord:${user.discordId}`)
  await removeFromIndex(env, 'users', user.id)
  
  if (user.clan) {
    await removeUserFromClan(env, user.id, user.clan)
  }

  return jsonResponse({ success: true })
}

async function getUserByIdentifier(env, identifier) {
  if (identifier.startsWith('usr_')) {
    return await env.SCL_KV.get(`user:id:${identifier}`, { type: 'json' })
  }
  return await env.SCL_KV.get(`user:username:${identifier.toLowerCase()}`, { type: 'json' })
}

async function getUserFromRequest(request, env) {
  const cookie = request.headers.get('Cookie') || ''
  const match = cookie.match(/session=([^;]+)/)
  if (!match) return null
  const session = await env.SCL_KV.get(`session:${match[1]}`, { type: 'json' })
  if (!session || new Date(session.expiresAt) < new Date()) return null
  return await env.SCL_KV.get(`user:id:${session.userId}`, { type: 'json' })
}

async function addToIndex(env, indexName, id) {
  const index = await env.SCL_KV.get(`index:${indexName}`, { type: 'json' }) || []
  if (!index.includes(id)) {
    index.push(id)
    await env.SCL_KV.put(`index:${indexName}`, JSON.stringify(index))
  }
}

async function removeFromIndex(env, indexName, id) {
  const index = await env.SCL_KV.get(`index:${indexName}`, { type: 'json' }) || []
  const filtered = index.filter(i => i !== id)
  await env.SCL_KV.put(`index:${indexName}`, JSON.stringify(filtered))
}

async function removeUserFromClan(env, userId, clanId) {
  const clan = await env.SCL_KV.get(`clan:${clanId}`, { type: 'json' })
  if (clan) {
    clan.members = clan.members.filter(m => m !== userId)
    delete clan.memberRoles[userId]
    await env.SCL_KV.put(`clan:${clanId}`, JSON.stringify(clan))
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
}

function unauthorized() { return jsonResponse({ error: 'Unauthorized' }, 401) }
function forbidden() { return jsonResponse({ error: 'Forbidden' }, 403) }