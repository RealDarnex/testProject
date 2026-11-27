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
      if (path.length === 0) return handleListPacks(env)
      return handleGetPack(env, path[0])
    }

    if (request.method === 'POST') {
      if (!isAdmin) return forbidden()
      return handleCreatePack(request, env)
    }

    if (request.method === 'PUT') {
      if (!isAdmin) return forbidden()
      return handleUpdatePack(request, env, path[0])
    }

    if (request.method === 'DELETE') {
      if (!isAdmin) return forbidden()
      return handleDeletePack(env, path[0])
    }

    return jsonResponse({ error: 'Method not allowed' }, 405)
  } catch (error) {
    return jsonResponse({ error: error.message }, 500)
  }
}

async function handleListPacks(env) {
  const index = await env.SCL_KV.get('index:packs', { type: 'json' }) || []
  const packs = []
  for (const id of index) {
    const pack = await env.SCL_KV.get(`pack:${id}`, { type: 'json' })
    if (pack) packs.push(pack)
  }
  packs.sort((a, b) => (a.displayName || a.name).localeCompare(b.displayName || b.name))
  return jsonResponse({ packs })
}

async function handleGetPack(env, id) {
  const pack = await env.SCL_KV.get(`pack:${id}`, { type: 'json' })
  if (!pack) return jsonResponse({ error: 'Not found' }, 404)
  return jsonResponse({ pack })
}

async function handleCreatePack(request, env) {
  const data = await request.json()
  
  const pack = {
    id: data.name,
    name: data.name,
    displayName: data.displayName,
    description: data.description || '',
    color: data.color || '#0ea5e9',
    icon: data.icon || 'package',
    levels: data.levels || [],
    requiredFor: data.requiredFor || '',
    reward: data.reward || '',
    createdAt: new Date().toISOString(),
  }

  await env.SCL_KV.put(`pack:${pack.id}`, JSON.stringify(pack))
  await addToIndex(env, 'packs', pack.id)
  
  return jsonResponse({ pack }, 201)
}

async function handleUpdatePack(request, env, id) {
  const pack = await env.SCL_KV.get(`pack:${id}`, { type: 'json' })
  if (!pack) return jsonResponse({ error: 'Not found' }, 404)

  const data = await request.json()
  const updated = { ...pack, ...data, updatedAt: new Date().toISOString() }
  
  if (data.levels && typeof data.levels === 'string') {
    updated.levels = data.levels.split(',').map(l => l.trim()).filter(Boolean)
  }

  await env.SCL_KV.put(`pack:${id}`, JSON.stringify(updated))
  return jsonResponse({ pack: updated })
}

async function handleDeletePack(env, id) {
  await env.SCL_KV.delete(`pack:${id}`)
  await removeFromIndex(env, 'packs', id)
  return jsonResponse({ success: true })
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