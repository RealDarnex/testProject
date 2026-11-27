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
      if (path.length === 0) return handleListClans(env)
      if (path[1] === 'members') return handleGetClanMembers(env, path[0])
      return handleGetClan(env, path[0])
    }

    if (request.method === 'POST') {
      if (!user) return unauthorized()
      if (path[1] === 'invite') return handleInviteMember(env, path[0], user, await request.json())
      if (path[1] === 'join') return handleJoinClan(env, path[0], user)
      if (path[1] === 'leave') return handleLeaveClan(env, path[0], user)
      return handleCreateClan(request, env, user)
    }

    if (request.method === 'PUT') {
      if (!isAdmin && !(user && await isClanOwner(env, path[0], user.id))) return forbidden()
      return handleUpdateClan(request, env, path[0])
    }

    if (request.method === 'DELETE') {
      if (path[1] === 'members') {
        if (!isAdmin && !(user && await isClanOwner(env, path[0], user.id))) return forbidden()
        return handleRemoveMember(env, path[0], path[2])
      }
      if (!isAdmin) return forbidden()
      return handleDeleteClan(env, path[0])
    }

    if (request.method === 'PATCH') {
      if (!isAdmin) return forbidden()
      if (path[1] === 'verify') return handleVerifyClan(env, path[0])
    }

    return jsonResponse({ error: 'Method not allowed' }, 405)
  } catch (error) {
    return jsonResponse({ error: error.message }, 500)
  }
}

async function handleListClans(env) {
  const index = await env.SCL_KV.get('index:clans', { type: 'json' }) || []
  const clans = []
  for (const id of index) {
    const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
    if (clan) clans.push(clan)
  }
  clans.sort((a, b) => (b.points || 0) - (a.points || 0))
  return jsonResponse({ clans })
}

async function handleGetClan(env, id) {
  const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
  if (!clan) return jsonResponse({ error: 'Not found' }, 404)
  return jsonResponse({ clan })
}

async function handleCreateClan(request, env, user) {
  const data = await request.json()
  
  const clan = {
    id: `clan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: data.name,
    tag: data.tag.toUpperCase(),
    description: data.description || '',
    country: data.country || '',
    discord: data.discord || '',
    website: data.website || '',
    banner: data.banner || '',
    logo: data.logo || '',
    ownerId: user.id,
    ownerName: user.username,
    members: [user.username],
    memberRoles: { [user.username]: 'owner' },
    verified: false,
    points: 0,
    createdAt: new Date().toISOString(),
  }

  await env.SCL_KV.put(`clan:${clan.id}`, JSON.stringify(clan))
  await addToIndex(env, 'clans', clan.id)
  
  await addUserToClan(env, user.id, clan.id, 'owner')
  
  return jsonResponse({ clan }, 201)
}

async function handleUpdateClan(request, env, id) {
  const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
  if (!clan) return jsonResponse({ error: 'Not found' }, 404)

  const data = await request.json()
  const updated = { ...clan, ...data, updatedAt: new Date().toISOString() }
  
  await env.SCL_KV.put(`clan:${id}`, JSON.stringify(updated))
  return jsonResponse({ clan: updated })
}

async function handleDeleteClan(env, id) {
  await env.SCL_KV.delete(`clan:${id}`)
  await removeFromIndex(env, 'clans', id)
  
  const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
  if (clan && clan.members) {
    for (const member of clan.members) {
      await removeUserFromClan(env, member, id)
    }
  }
  
  return jsonResponse({ success: true })
}

async function handleGetClanMembers(env, id) {
  const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
  if (!clan) return jsonResponse({ error: 'Not found' }, 404)

  const members = []
  for (const username of clan.members || []) {
    const user = await getUserByUsername(env, username)
    if (user) {
      members.push({
        username: user.username,
        role: clan.memberRoles?.[username] || 'member',
        verifications: await getUserVerifications(env, user.id),
        points: await getUserPoints(env, user.id),
        joinedAt: user.createdAt,
      })
    }
  }

  return jsonResponse({ members })
}

async function handleInviteMember(env, id, user, data) {
  const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
  if (!clan) return jsonResponse({ error: 'Not found' }, 404)

  const inviterRole = clan.memberRoles?.[user.username]
  if (!['owner', 'admin'].includes(inviterRole)) {
    return jsonResponse({ error: 'Insufficient permissions' }, 403)
  }

  const targetUser = await getUserByUsername(env, data.username)
  if (!targetUser) return jsonResponse({ error: 'User not found' }, 404)

  if (clan.members.includes(targetUser.username)) {
    return jsonResponse({ error: 'User already in clan' }, 400)
  }

  clan.members.push(targetUser.username)
  clan.memberRoles[targetUser.username] = 'member'
  await env.SCL_KV.put(`clan:${id}`, JSON.stringify(clan))
  
  await addUserToClan(env, targetUser.id, id, 'member')
  
  return jsonResponse({ success: true })
}

async function handleJoinClan(env, id, user) {
  const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
  if (!clan) return jsonResponse({ error: 'Not found' }, 404)

  if (clan.members.includes(user.username)) {
    return jsonResponse({ error: 'Already a member' }, 400)
  }

  clan.members.push(user.username)
  clan.memberRoles[user.username] = 'member'
  await env.SCL_KV.put(`clan:${id}`, JSON.stringify(clan))
  
  await addUserToClan(env, user.id, id, 'member')
  
  return jsonResponse({ success: true })
}

async function handleLeaveClan(env, id, user) {
  const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
  if (!clan) return jsonResponse({ error: 'Not found' }, 404)

  if (clan.ownerId === user.id) {
    return jsonResponse({ error: 'Owner cannot leave, transfer ownership first' }, 400)
  }

  clan.members = clan.members.filter(m => m !== user.username)
  delete clan.memberRoles[user.username]
  await env.SCL_KV.put(`clan:${id}`, JSON.stringify(clan))
  
  await removeUserFromClan(env, user.id, id)
  
  return jsonResponse({ success: true })
}

async function handleRemoveMember(env, id, username) {
  const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
  if (!clan) return jsonResponse({ error: 'Not found' }, 404)

  if (clan.ownerName === username) {
    return jsonResponse({ error: 'Cannot remove owner' }, 400)
  }

  clan.members = clan.members.filter(m => m !== username)
  delete clan.memberRoles[username]
  await env.SCL_KV.put(`clan:${id}`, JSON.stringify(clan))
  
  const user = await getUserByUsername(env, username)
  if (user) await removeUserFromClan(env, user.id, id)
  
  return jsonResponse({ success: true })
}

async function handleVerifyClan(env, id) {
  const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
  if (!clan) return jsonResponse({ error: 'Not found' }, 404)

  clan.verified = !clan.verified
  await env.SCL_KV.put(`clan:${id}`, JSON.stringify(clan))
  
  return jsonResponse({ clan })
}

async function isClanOwner(env, clanId, userId) {
  const clan = await env.SCL_KV.get(`clan:${clanId}`, { type: 'json' })
  return clan && clan.ownerId === userId
}

async function getUserByUsername(env, username) {
  return await env.SCL_KV.get(`user:username:${username.toLowerCase()}`, { type: 'json' })
}

async function addUserToClan(env, userId, clanId, role) {
  const user = await env.SCL_KV.get(`user:id:${userId}`, { type: 'json' })
  if (user) {
    user.clan = clanId
    user.clanRole = role
    await env.SCL_KV.put(`user:id:${userId}`, JSON.stringify(user))
    await env.SCL_KV.put(`user:username:${user.username.toLowerCase()}`, JSON.stringify(user))
  }
}

async function removeUserFromClan(env, userId, clanId) {
  const user = await env.SCL_KV.get(`user:id:${userId}`, { type: 'json' })
  if (user && user.clan === clanId) {
    delete user.clan
    delete user.clanRole
    await env.SCL_KV.put(`user:id:${userId}`, JSON.stringify(user))
    await env.SCL_KV.put(`user:username:${user.username.toLowerCase()}`, JSON.stringify(user))
  }
}

async function getUserVerifications(env, userId) {
  const index = await env.SCL_KV.get('index:verifications', { type: 'json' }) || []
  let count = 0
  for (const id of index) {
    const v = await env.SCL_KV.get(`verification:${id}`, { type: 'json' })
    if (v && v.verifierId === userId && v.status === 'verified') count++
  }
  return count
}

async function getUserPoints(env, userId) {
  const index = await env.SCL_KV.get('index:levels', { type: 'json' }) || []
  let points = 0
  for (const id of index) {
    const level = await env.SCL_KV.get(`level:${id}`, { type: 'json' })
    if (level && level.submittedBy === userId) points += level.points || 0
  }
  return points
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

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
}

function unauthorized() { return jsonResponse({ error: 'Unauthorized' }, 401) }
function forbidden() { return jsonResponse({ error: 'Forbidden' }, 403) }