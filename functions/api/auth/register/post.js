import { jsonResponse, sanitizeUser, hashPassword, createSession, addToIndex } from '../_utils.js'

export async function onRequestPost(context) {
  const { request, env } = context
  
  try {
    const { username, email, password } = await request.json()
    
    if (!username || !email || !password) {
      return jsonResponse({ error: 'All fields required' }, 400)
    }

    if (username.length < 3 || username.length > 20) {
      return jsonResponse({ error: 'Username must be 3-20 characters' }, 400)
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
      return jsonResponse({ error: 'Username can only contain letters, numbers, _, -' }, 400)
    }

    const existingUser = await env.SCL_KV.get(`user:username:${username.toLowerCase()}`, { type: 'json' })
    if (existingUser) {
      return jsonResponse({ error: 'Username already taken' }, 400)
    }

    const existingEmail = await env.SCL_KV.get(`user:email:${email.toLowerCase()}`, { type: 'json' })
    if (existingEmail) {
      return jsonResponse({ error: 'Email already registered' }, 400)
    }

    if (password.length < 8) {
      return jsonResponse({ error: 'Password must be at least 8 characters' }, 400)
    }

    const passwordHash = await hashPassword(password)
    
    const user = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      username,
      email: email.toLowerCase(),
      passwordHash,
      role: username.toLowerCase() === 'notdarnex' ? 'owner' : 'user',
      verified: false,
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    }

    await env.SCL_KV.put(`user:id:${user.id}`, JSON.stringify(user))
    await env.SCL_KV.put(`user:username:${username.toLowerCase()}`, JSON.stringify(user))
    await env.SCL_KV.put(`user:email:${email.toLowerCase()}`, JSON.stringify(user))
    await addToIndex(env, 'users', user.id)

    const sessionToken = await createSession(env, user)
    
    const response = jsonResponse({ user: sanitizeUser(user) })
    const isLocal = new URL(request.url).origin.includes('localhost') || new URL(request.url).origin.includes('127.0.0.1')
    response.headers.set('Set-Cookie', `session=${sessionToken}; HttpOnly; ${!isLocal ? 'Secure; ' : ''}SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 30}`)
    return response
  } catch (error) {
    console.error('Register error:', error)
    return jsonResponse({ error: error.message }, 500)
  }
}