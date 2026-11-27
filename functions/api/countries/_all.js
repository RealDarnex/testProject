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
      if (path.length === 0) return handleListCountries(env)
      if (path[0] === 'stats') return handleCountryStats(env)
      if (path[1] === 'stats') return handleSingleCountryStats(env, path[0])
      if (path[1] === 'players') return handleCountryPlayers(env, path[0])
      return handleGetCountry(env, path[0])
    }

    if (request.method === 'POST') {
      if (!isAdmin) return forbidden()
      return handleCreateCountry(request, env)
    }

    if (request.method === 'PUT') {
      if (!isAdmin) return forbidden()
      return handleUpdateCountry(request, env, path[0])
    }

    if (request.method === 'DELETE') {
      if (!isAdmin) return forbidden()
      return handleDeleteCountry(env, path[0])
    }

    return jsonResponse({ error: 'Method not allowed' }, 405)
  } catch (error) {
    return jsonResponse({ error: error.message }, 500)
  }
}

async function handleListCountries(env) {
  const index = await env.SCL_KV.get('index:countries', { type: 'json' }) || []
  const countries = []
  for (const code of index) {
    const country = await env.SCL_KV.get(`country:${code}`, { type: 'json' })
    if (country) countries.push(country)
  }
  return jsonResponse({ countries })
}

async function handleCountryStats(env) {
  const levels = await getAllLevels(env)
  const users = await getAllUsers(env)
  const clans = await getAllClans(env)
  
  const stats = {}
  
  for (const level of levels) {
    if (!level.country) continue
    if (!stats[level.country]) stats[level.country] = { verifications: 0, creators: 0, points: 0, topPlayer: null }
    if (level.status === 'listed') stats[level.country].verifications++
    if (level.creator) stats[level.country].creators = new Set([...(stats[level.country].creatorsSet || []), level.creator]).size
    stats[level.country].points += level.points || 0
  }

  for (const user of users) {
    if (!user.country) continue
    if (!stats[user.country]) stats[user.country] = { verifications: 0, creators: 0, points: 0, topPlayer: null }
    const userVerifications = await getUserVerifications(env, user.id)
    if (userVerifications > (stats[user.country].topPlayerVerifications || 0)) {
      stats[user.country].topPlayer = user.username
      stats[user.country].topPlayerVerifications = userVerifications
    }
  }

  for (const clan of clans) {
    if (!clan.country) continue
    if (!stats[clan.country]) stats[clan.country] = { verifications: 0, creators: 0, points: 0, topPlayer: null }
  }

  return jsonResponse({ stats })
}

async function handleSingleCountryStats(env, code) {
  const levels = await getAllLevels(env)
  const users = await getAllUsers(env)
  const clans = await getAllClans(env)
  
  const countryLevels = levels.filter(l => l.country === code)
  const countryUsers = users.filter(u => u.country === code)
  const countryClans = clans.filter(c => c.country === code)

  const stats = {
    verifications: countryLevels.filter(l => l.status === 'listed').length,
    creators: new Set(countryLevels.map(l => l.creator)).size,
    points: countryLevels.reduce((sum, l) => sum + (l.points || 0), 0),
    clans: countryClans.length,
    topPlayer: null,
  }

  let maxVerifications = 0
  for (const user of countryUsers) {
    const verifications = await getUserVerifications(env, user.id)
    if (verifications > maxVerifications) {
      maxVerifications = verifications
      stats.topPlayer = user.username
    }
  }

  return jsonResponse({ stats })
}

async function handleCountryPlayers(env, code) {
  const users = await getAllUsers(env)
  const countryUsers = users.filter(u => u.country === code)
  
  const players = []
  for (const user of countryUsers) {
    const verifications = await getUserVerifications(env, user.id)
    const levelsCreated = await getUserLevelsCreated(env, user.id)
    const points = await getUserPoints(env, user.id)
    players.push({
      username: user.username,
      verifications,
      levelsCreated,
      points,
      clan: user.clan,
      joinedAt: user.createdAt,
    })
  }

  players.sort((a, b) => b.verifications - a.verifications)
  return jsonResponse({ players })
}

async function handleGetCountry(env, code) {
  const country = await env.SCL_KV.get(`country:${code}`, { type: 'json' })
  if (!country) return jsonResponse({ error: 'Not found' }, 404)
  return jsonResponse({ country })
}

async function handleCreateCountry(request, env) {
  const data = await request.json()
  
  const country = {
    code: data.code.toUpperCase(),
    name: data.name,
    flag: data.flag || '',
    createdAt: new Date().toISOString(),
  }

  await env.SCL_KV.put(`country:${country.code}`, JSON.stringify(country))
  await addToIndex(env, 'countries', country.code)
  
  return jsonResponse({ country }, 201)
}

async function handleUpdateCountry(request, env, code) {
  const country = await env.SCL_KV.get(`country:${code}`, { type: 'json' })
  if (!country) return jsonResponse({ error: 'Not found' }, 404)

  const data = await request.json()
  const updated = { ...country, ...data, code: code.toUpperCase(), updatedAt: new Date().toISOString() }
  
  await env.SCL_KV.put(`country:${code}`, JSON.stringify(updated))
  return jsonResponse({ country: updated })
}

async function handleDeleteCountry(env, code) {
  await env.SCL_KV.delete(`country:${code}`)
  await removeFromIndex(env, 'countries', code)
  return jsonResponse({ success: true })
}

async function getAllLevels(env) {
  const index = await env.SCL_KV.get('index:levels', { type: 'json' }) || []
  const levels = []
  for (const id of index) {
    const level = await env.SCL_KV.get(`level:${id}`, { type: 'json' })
    if (level) levels.push(level)
  }
  return levels
}

async function getAllUsers(env) {
  const index = await env.SCL_KV.get('index:users', { type: 'json' }) || []
  const users = []
  for (const id of index) {
    const user = await env.SCL_KV.get(`user:id:${id}`, { type: 'json' })
    if (user) users.push(user)
  }
  return users
}

async function getAllClans(env) {
  const index = await env.SCL_KV.get('index:clans', { type: 'json' }) || []
  const clans = []
  for (const id of index) {
    const clan = await env.SCL_KV.get(`clan:${id}`, { type: 'json' })
    if (clan) clans.push(clan)
  }
  return clans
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

async function getUserLevelsCreated(env, userId) {
  const levels = await getAllLevels(env)
  return levels.filter(l => l.submittedBy === userId).length
}

async function getUserPoints(env, userId) {
  const levels = await getAllLevels(env)
  return levels.filter(l => l.submittedBy === userId).reduce((sum, l) => sum + (l.points || 0), 0)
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

function forbidden() { return jsonResponse({ error: 'Forbidden' }, 403) }