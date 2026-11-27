import { jsonResponse, getSessionToken, sanitizeUser } from '../_utils.js'

export async function onRequestGet(context) {
  const { request, env } = context
  
  try {
    const sessionToken = getSessionToken(request)
    
    if (!sessionToken) {
      return jsonResponse({ user: null })
    }

    const session = await env.SCL_KV.get(`session:${sessionToken}`, { type: 'json' })
    if (!session || new Date(session.expiresAt) < new Date()) {
      return jsonResponse({ user: null })
    }

    const user = await env.SCL_KV.get(`user:id:${session.userId}`, { type: 'json' })
    if (!user) {
      return jsonResponse({ user: null })
    }

    return jsonResponse({ user: sanitizeUser(user) })
  } catch (error) {
    console.error('Get me error:', error)
    return jsonResponse({ error: error.message }, 500)
  }
}