export async function onRequest(context) {
  const { request, env, params, next } = context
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
  const isStaff = user && (user.role === 'admin' || user.role === 'moderator' || user.role === 'owner')
  const isAdmin = user && (user.role === 'admin' || user.role === 'owner')

  try {
    if (request.method === 'GET') {
      if (path.length === 0) {
        if (!isStaff) return forbidden()
        return handleListVerifications(env)
      }
      if (path[0] === 'level') {
        return handleGetVerificationsForLevel(env, path[1])
      }
      return handleGetVerification(env, path[0])
    }

    if (request.method === 'POST') {
      if (!user) return unauthorized()
      if (path[0] === 'approve' || path[0] === 'reject' || path[0] === 'unverify' || path[0] === 'place') {
        if (!isStaff) return forbidden()
        return handleReviewVerification(env, path[0], path[1], await request.json())
      }
      return handleCreateVerification(request, env, user)
    }

    if (request.method === 'DELETE') {
      if (!isAdmin) return forbidden()
      return handleDeleteVerification(env, path[0])
    }

    return jsonResponse({ error: 'Method not allowed' }, 405)
  } catch (error) {
    console.error('Verifications error:', error)
    return jsonResponse({ error: error.message }, 500)
  }
}

async function handleListVerifications(env) {
  const index = await env.SCL_KV.get('index:verifications', { type: 'json' }) || []
  const verifications = []
  for (const id of index) {
    const v = await env.SCL_KV.get(`verification:${id}`, { type: 'json' })
    if (v) verifications.push(v)
  }
  verifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  return jsonResponse({ verifications })
}

async function handleGetVerificationsForLevel(env, levelId) {
  const index = await env.SCL_KV.get('index:verifications', { type: 'json' }) || []
  const verifications = []
  for (const id of index) {
    const v = await env.SCL_KV.get(`verification:${id}`, { type: 'json' })
    if (v && v.levelId === levelId) verifications.push(v)
  }
  verifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  return jsonResponse({ verifications })
}

async function handleGetVerification(env, id) {
  const v = await env.SCL_KV.get(`verification:${id}`, { type: 'json' })
  if (!v) return jsonResponse({ error: 'Not found' }, 404)
  return jsonResponse({ verification: v })
}

async function handleCreateVerification(request, env, user) {
  const data = await request.json()
  
  const verification = {
    id: `ver_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    levelId: data.levelId,
    levelName: data.levelName,
    verifierId: user.id,
    verifierName: data.verifierName || user.username,
    videoLink: data.videoLink || '',
    rawFootageLink: data.rawFootageLink || '',
    notes: data.notes || '',
    status: 'pending',
    createdAt: new Date().toISOString(),
  }

  await env.SCL_KV.put(`verification:${verification.id}`, JSON.stringify(verification))
  await addToIndex(env, 'verifications', verification.id)
  
  await logAudit(env, user.id, 'create_verification', { verificationId: verification.id, levelId: verification.levelId })

  return jsonResponse({ verification }, 201)
}

async function handleReviewVerification(env, action, id, data) {
  const verification = await env.SCL_KV.get(`verification:${id}`, { type: 'json' })
  if (!verification) return jsonResponse({ error: 'Not found' }, 404)

  if (action === 'approve') {
    verification.status = 'verified'
    verification.reviewedAt = new Date().toISOString()
    verification.reviewedBy = user.username
    
    if (data.rank) {
      verification.rank = parseInt(data.rank)
      await placeLevelAtRank(env, verification.levelId, verification.rank)
    }
  } else if (action === 'reject') {
    verification.status = 'rejected'
    verification.reviewedAt = new Date().toISOString()
    verification.reviewedBy = user.username
    verification.rejectionReason = data.reason
  } else if (action === 'unverify') {
    verification.status = 'pending'
    verification.rank = null
    verification.unverifiedAt = new Date().toISOString()
  } else if (action === 'place') {
    if (!data.rank) return jsonResponse({ error: 'Rank required' }, 400)
    await placeLevelAtRank(env, verification.levelId, parseInt(data.rank))
    verification.rank = parseInt(data.rank)
    verification.placedAt = new Date().toISOString()
  }

  await env.SCL_KV.put(`verification:${id}`, JSON.stringify(verification))
  await logAudit(env, user.id, action + '_verification', { verificationId: id, rank: data.rank })

  return jsonResponse({ verification })
}

async function placeLevelAtRank(env, levelId, rank) {
  const level = await env.SCL_KV.get(`level:${levelId}`, { type: 'json' })
  if (!level) return
  
  const allLevels = await getAllLevels(env)
  const listed = allLevels.filter(l => l.status === 'listed' && l.id !== levelId)
  
  listed.sort((a, b) => (a.rank || 999999) - (b.rank || 999999))
  
  const newRank = Math.max(1, Math.min(rank, listed.length + 1))
  
  for (let i = newRank - 1; i < listed.length; i++) {
    listed[i].rank = i + 2
    await env.SCL_KV.put(`level:${listed[i].id}`, JSON.stringify(listed[i]))
  }
  
  level.rank = newRank
  level.status = 'listed'
  level.verifiedAt = new Date().toISOString()
  await env.SCL_KV.put(`level:${levelId}`, JSON.stringify(level))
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

async function handleDeleteVerification(env, id) {
  await env.SCL_KV.delete(`verification:${id}`)
  await removeFromIndex(env, 'verifications', id)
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

async function logAudit(env, userId, action, details) {
  const log = { id: `audit_${Date.now()}`, userId, action, details, timestamp: new Date().toISOString() }
  const logs = await env.SCL_KV.get('audit_log', { type: 'json' }) || []
  logs.unshift(log)
  if (logs.length > 1000) logs.length = 1000
  await env.SCL_KV.put('audit_log', JSON.stringify(logs))
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
}

function unauthorized() { return jsonResponse({ error: 'Unauthorized' }, 401) }
function forbidden() { return jsonResponse({ error: 'Forbidden' }, 403) }