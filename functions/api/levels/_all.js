export async function onRequest(context) {
  const { request, env, params, next } = context
  const path = params.path || []
  const url = new URL(request.url)
  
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
  const isStaff = user && (user.role === 'admin' || user.role === 'moderator' || user.role === 'owner')

  try {
    if (request.method === 'GET') {
      if (path.length === 0) {
        return handleListLevels(request, env, url)
      }
      if (path[0] === 'stats') {
        return handleLevelStats(env)
      }
      return handleGetLevel(env, path[0])
    }

    if (request.method === 'POST') {
      if (!user) return unauthorized()
      return handleCreateLevel(request, env, user)
    }

    if (request.method === 'PUT') {
      if (!isStaff) return forbidden()
      return handleUpdateLevel(request, env, path[0])
    }

    if (request.method === 'PATCH') {
      if (!isStaff) return forbidden()
      return handlePatchLevel(request, env, path[0])
    }

    if (request.method === 'DELETE') {
      if (!isAdmin) return forbidden()
      return handleDeleteLevel(env, path[0])
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), { 
      status: 405, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    })
  } catch (error) {
    console.error('Levels error:', error)
    return new Response(JSON.stringify({ error: error.message }), { 
      status: 500, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    })
  }
}

async function handleListLevels(request, env, url) {
  const levels = await getAllLevels(env)
  const search = url.searchParams.get('search') || ''
  const difficulty = url.searchParams.get('difficulty') || ''
  const status = url.searchParams.get('status') || ''
  const pack = url.searchParams.get('pack') || ''
  const country = url.searchParams.get('country') || ''
  const clan = url.searchParams.get('clan') || ''

  let filtered = levels

  if (search) {
    const s = search.toLowerCase()
    filtered = filtered.filter(l => 
      l.name.toLowerCase().includes(s) || 
      l.creator.toLowerCase().includes(s)
    )
  }
  if (difficulty) filtered = filtered.filter(l => l.difficulty === difficulty)
  if (status) filtered = filtered.filter(l => l.status === status)
  if (pack) filtered = filtered.filter(l => l.pack === pack)
  if (country) filtered = filtered.filter(l => l.country === country)
  if (clan) filtered = filtered.filter(l => l.clan === clan)

  filtered.sort((a, b) => (a.rank || 999999) - (b.rank || 999999))

  return jsonResponse({ levels: filtered })
}

async function handleGetLevel(env, id) {
  const level = await getLevel(env, id)
  if (!level) {
    return jsonResponse({ error: 'Level not found' }, 404)
  }
  return jsonResponse({ level })
}

async function handleCreateLevel(request, env, user) {
  const data = await request.json()
  
  const level = {
    id: `lvl_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: data.name,
    creator: data.creator,
    difficulty: data.difficulty || 'medium',
    description: data.description || '',
    pack: data.pack || '',
    country: data.country || '',
    tags: data.tags || [],
    points: parseInt(data.points) || 0,
    thumbnail: data.thumbnail || '',
    video: data.video || '',
    verificationLink: data.verificationLink || '',
    rawFootage: data.rawFootage || '',
    status: 'pending',
    submittedBy: user.id,
    submittedByName: user.username,
    createdAt: new Date().toISOString(),
  }

  await saveLevel(env, level)
  await addToIndex(env, 'levels', level.id)
  
  await logAudit(env, user.id, 'create_level', { levelId: level.id, name: level.name })

  return jsonResponse({ level }, 201)
}

async function handleUpdateLevel(request, env, id) {
  const level = await getLevel(env, id)
  if (!level) {
    return jsonResponse({ error: 'Level not found' }, 404)
  }

  const data = await request.json()
  const updated = { ...level, ...data, updatedAt: new Date().toISOString() }
  
  if (data.tags && typeof data.tags === 'string') {
    updated.tags = data.tags.split(',').map(t => t.trim()).filter(Boolean)
  }
  if (data.points) updated.points = parseInt(data.points)
  if (data.rank) updated.rank = parseInt(data.rank)

  await saveLevel(env, updated)
  await logAudit(env, user.id, 'update_level', { levelId: id, changes: Object.keys(data) })

  return jsonResponse({ level: updated })
}

async function handlePatchLevel(request, env, id) {
  return handleUpdateLevel(request, env, id)
}

async function handleDeleteLevel(env, id) {
  const level = await getLevel(env, id)
  if (!level) {
    return jsonResponse({ error: 'Level not found' }, 404)
  }

  await env.SCL_KV.delete(`level:${id}`)
  await removeFromIndex(env, 'levels', id)
  
  await logAudit(env, user.id, 'delete_level', { levelId: id, name: level.name })

  return jsonResponse({ success: true })
}

async function handleLevelStats(env) {
  const levels = await getAllLevels(env)
  const stats = {
    total: levels.length,
    listed: levels.filter(l => l.status === 'listed').length,
    pending: levels.filter(l => l.status === 'pending').length,
    unlisted: levels.filter(l => l.status === 'unlisted').length,
    byDifficulty: {},
    totalPoints: levels.reduce((sum, l) => sum + (l.points || 0), 0),
  }

  for (const level of levels) {
    stats.byDifficulty[level.difficulty] = (stats.byDifficulty[level.difficulty] || 0) + 1
  }

  return jsonResponse({ stats })
}

async function getAllLevels(env) {
  const index = await env.SCL_KV.get('index:levels', { type: 'json' }) || []
  const levels = []
  for (const id of index) {
    const level = await getLevel(env, id)
    if (level) levels.push(level)
  }
  return levels
}

async function getLevel(env, id) {
  return await env.SCL_KV.get(`level:${id}`, { type: 'json' })
}

async function saveLevel(env, level) {
  await env.SCL_KV.put(`level:${level.id}`, JSON.stringify(level))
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

async function getUserFromRequest(request, env) {
  const cookie = request.headers.get('Cookie') || ''
  const match = cookie.match(/session=([^;]+)/)
  if (!match) return null
  
  const session = await env.SCL_KV.get(`session:${match[1]}`, { type: 'json' })
  if (!session || new Date(session.expiresAt) < new Date()) return null
  
  return await env.SCL_KV.get(`user:id:${session.userId}`, { type: 'json' })
}

async function logAudit(env, userId, action, details) {
  const log = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    userId,
    action,
    details,
    timestamp: new Date().toISOString(),
  }
  const logs = await env.SCL_KV.get('audit_log', { type: 'json' }) || []
  logs.unshift(log)
  if (logs.length > 1000) logs.length = 1000
  await env.SCL_KV.put('audit_log', JSON.stringify(logs))
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { 
    status, 
    headers: { 'Content-Type': 'application/json' } 
  })
}

function unauthorized() {
  return jsonResponse({ error: 'Unauthorized' }, 401)
}

function forbidden() {
  return jsonResponse({ error: 'Forbidden' }, 403)
}