const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Credentials': 'true',
}

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { 
    status, 
    headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
  })
}

export function getSessionToken(request) {
  const cookie = request.headers.get('Cookie') || ''
  const match = cookie.match(/session=([^;]+)/)
  return match ? match[1] : null
}

export function sanitizeUser(user) {
  const { passwordHash, ...safeUser } = user
  return safeUser
}

export async function hashPassword(password) {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function verifyPassword(password, hash) {
  const passwordHash = await hashPassword(password)
  return passwordHash === hash
}

export async function createSession(env, user) {
  const sessionToken = `sess_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`
  const sessionData = {
    userId: user.id,
    username: user.username,
    role: user.role,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  }
  await env.SCL_KV.put(`session:${sessionToken}`, JSON.stringify(sessionData), { expirationTtl: 30 * 24 * 60 * 60 })
  return sessionToken
}

export async function addToIndex(env, indexName, id) {
  const index = await env.SCL_KV.get(`index:${indexName}`, { type: 'json' }) || []
  if (!index.includes(id)) {
    index.push(id)
    await env.SCL_KV.put(`index:${indexName}`, JSON.stringify(index))
  }
}