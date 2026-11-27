import { jsonResponse, sanitizeUser, verifyPassword, createSession, addToIndex } from '../_utils.js'

export async function onRequestPost(context) {
  const { request, env } = context
  
  try {
    const { email, password } = await request.json()
    
    if (!email || !password) {
      return jsonResponse({ error: 'Email and password required' }, 400)
    }

    const user = await env.SCL_KV.get(`user:email:${email.toLowerCase()}`, { type: 'json' })
    
    if (!user) {
      return jsonResponse({ error: 'Invalid credentials' }, 401)
    }

    const isValid = await verifyPassword(password, user.passwordHash)
    if (!isValid) {
      return jsonResponse({ error: 'Invalid credentials' }, 401)
    }

    const sessionToken = await createSession(env, user)
    
    const response = jsonResponse({ user: sanitizeUser(user) })
    const isLocal = new URL(request.url).origin.includes('localhost') || new URL(request.url).origin.includes('127.0.0.1')
    response.headers.set('Set-Cookie', `session=${sessionToken}; HttpOnly; ${!isLocal ? 'Secure; ' : ''}SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 30}`)
    return response
  } catch (error) {
    console.error('Login error:', error)
    return jsonResponse({ error: error.message }, 500)
  }
}