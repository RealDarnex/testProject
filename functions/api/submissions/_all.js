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
  const isStaff = user && (user.role === 'admin' || user.role === 'moderator' || user.role === 'owner')
  const isAdmin = user && (user.role === 'admin' || user.role === 'owner')

  try {
    if (request.method === 'GET') {
      if (path.length === 0) {
        if (!isStaff) return forbidden()
        return handleListSubmissions(env)
      }
      return handleGetSubmission(env, path[0])
    }

    if (request.method === 'POST') {
      if (!user) return unauthorized()
      if (path[0] === 'approve' || path[0] === 'reject') {
        if (!isStaff) return forbidden()
        return handleReviewSubmission(env, path[0], path[1])
      }
      return handleCreateSubmission(request, env, user)
    }

    if (request.method === 'DELETE') {
      if (!isAdmin) return forbidden()
      return handleDeleteSubmission(env, path[0])
    }

    return jsonResponse({ error: 'Method not allowed' }, 405)
  } catch (error) {
    console.error('Submissions error:', error)
    return jsonResponse({ error: error.message }, 500)
  }
}

async function handleListSubmissions(env) {
  const index = await env.SCL_KV.get('index:submissions', { type: 'json' }) || []
  const submissions = []
  for (const id of index) {
    const sub = await env.SCL_KV.get(`submission:${id}`, { type: 'json' })
    if (sub) submissions.push(sub)
  }
  submissions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  return jsonResponse({ submissions })
}

async function handleGetSubmission(env, id) {
  const sub = await env.SCL_KV.get(`submission:${id}`, { type: 'json' })
  if (!sub) return jsonResponse({ error: 'Not found' }, 404)
  return jsonResponse({ submission: sub })
}

async function handleCreateSubmission(request, env, user) {
  const data = await request.json()
  
  const submission = {
    id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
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

  await env.SCL_KV.put(`submission:${submission.id}`, JSON.stringify(submission))
  await addToIndex(env, 'submissions', submission.id)
  
  await logAudit(env, user.id, 'create_submission', { submissionId: submission.id, name: submission.name })

  return jsonResponse({ submission }, 201)
}

async function handleReviewSubmission(env, action, id) {
  const submission = await env.SCL_KV.get(`submission:${id}`, { type: 'json' })
  if (!submission) return jsonResponse({ error: 'Not found' }, 404)

  if (action === 'approve') {
    const level = {
      id: `lvl_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: submission.name,
      creator: submission.creator,
      difficulty: submission.difficulty,
      description: submission.description,
      pack: submission.pack,
      country: submission.country,
      tags: submission.tags,
      points: submission.points,
      thumbnail: submission.thumbnail,
      video: submission.video,
      verificationLink: submission.verificationLink,
      rawFootage: submission.rawFootage,
      status: 'listed',
      submittedBy: submission.submittedBy,
      submittedByName: submission.submittedByName,
      createdAt: new Date().toISOString(),
    }
    await env.SCL_KV.put(`level:${level.id}`, JSON.stringify(level))
    await addToIndex(env, 'levels', level.id)
    submission.status = 'listed'
    submission.levelId = level.id
    submission.approvedAt = new Date().toISOString()
  } else if (action === 'reject') {
    submission.status = 'rejected'
    submission.rejectedAt = new Date().toISOString()
  }

  await env.SCL_KV.put(`submission:${id}`, JSON.stringify(submission))
  await logAudit(env, user.id, action + '_submission', { submissionId: id })

  return jsonResponse({ submission })
}

async function handleDeleteSubmission(env, id) {
  await env.SCL_KV.delete(`submission:${id}`)
  await removeFromIndex(env, 'submissions', id)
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