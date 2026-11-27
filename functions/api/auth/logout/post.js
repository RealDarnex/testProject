import { jsonResponse, getSessionToken } from '../_utils.js'

export async function onRequestPost(context) {
  const { request, env } = context
  
  try {
    const sessionToken = getSessionToken(request)
    const url = new URL(request.url)
    const isLocal = url.origin.includes('localhost') || url.origin.includes('127.0.0.1')
    
    if (sessionToken) {
      await env.SCL_KV.delete(`session:${sessionToken}`)
    }

    const response = jsonResponse({ success: true })
    response.headers.set('Set-Cookie', `session=; HttpOnly; ${!isLocal ? 'Secure; ' : ''}SameSite=Lax; Path=/; Max-Age=0`)
    return response
  } catch (error) {
    console.error('Logout error:', error)
    return jsonResponse({ error: error.message }, 500)
  }
}