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

  if (!isAdmin) return forbidden()

  try {
    if (path[0] === 'stats') return handleStats(env)
    if (path[0] === 'activity') return handleActivity(env)
    if (path[0] === 'settings') return handleSettings(request, env)
    if (path[0] === 'cache') return handleCache(request, env, path[1])
    if (path[0] === 'index') return handleIndex(request, env, path[1])
    if (path[0] === 'export') return handleExport(env)
    
    return jsonResponse({ error: 'Not found' }, 404)
  } catch (error) {
    return jsonResponse({ error: error.message }, 500)
  }
}

async function handleStats(env) {
  const usersIndex = await env.SCL_KV.get('index:users', { type: 'json' }) || []
  const levelsIndex = await env.SCL_KV.get('index:levels', { type: 'json' }) || []
  const submissionsIndex = await env.SCL_KV.get('index:submissions', { type: 'json' }) || []
  const verificationsIndex = await env.SCL_KV.get('index:verifications', { type: 'json' }) || []
  const packsIndex = await env.SCL_KV.get('index:packs', { type: 'json' }) || []
  const clansIndex = await env.SCL_KV.get('index:clans', { type: 'json' }) || []

  const users = await Promise.all(usersIndex.map(id => env.SCL_KV.get(`user:id:${id}`, { type: 'json' })))
  const levels = await Promise.all(levelsIndex.map(id => env.SCL_KV.get(`level:${id}`, { type: 'json' })))
  const submissions = await Promise.all(submissionsIndex.map(id => env.SCL_KV.get(`submission:${id}`, { type: 'json' })))
  const verifications = await Promise.all(verificationsIndex.map(id => env.SCL_KV.get(`verification:${id}`, { type: 'json' })))
  const packs = await Promise.all(packsIndex.map(id => env.SCL_KV.get(`pack:${id}`, { type: 'json' })))
  const clans = await Promise.all(clansIndex.map(id => env.SCL_KV.get(`clan:${id}`, { type: 'json' })))

  const stats = {
    totalUsers: users.filter(Boolean).length,
    adminUsers: users.filter(u => u && (u.role === 'admin' || u.role === 'owner')).length,
    modUsers: users.filter(u => u && u.role === 'moderator').length,
    verifiedUsers: users.filter(u => u && u.verified).length,
    totalLevels: levels.filter(Boolean).length,
    listedLevels: levels.filter(l => l && l.status === 'listed').length,
    pendingLevels: levels.filter(l => l && l.status === 'pending').length,
    unlistedLevels: levels.filter(l => l && l.status === 'unlisted').length,
    pendingSubmissions: submissions.filter(s => s && s.status === 'pending').length,
    pendingVerifications: verifications.filter(v => v && v.status === 'pending').length,
    totalPacks: packs.filter(Boolean).length,
    activePacks: packs.filter(p => p && p.levels && p.levels.length > 0).length,
    totalClans: clans.filter(Boolean).length,
    verifiedClans: clans.filter(c => c && c.verified).length,
  }

  return jsonResponse({ stats })
}

async function handleActivity(env) {
  const logs = await env.SCL_KV.get('audit_log', { type: 'json' }) || []
  const activity = logs.slice(0, 50).map(log => ({
    type: log.action,
    user: log.userId,
    message: formatAuditMessage(log),
    time: formatRelativeTime(log.timestamp),
  }))
  return jsonResponse({ activity })
}

async function handleSettings(request, env) {
  if (request.method === 'GET') {
    const settings = await env.SCL_KV.get('settings', { type: 'json' }) || getDefaultSettings()
    return jsonResponse({ settings })
  }
  if (request.method === 'PUT') {
    const data = await request.json()
    await env.SCL_KV.put('settings', JSON.stringify(data))
    return jsonResponse({ success: true })
  }
  if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/reset')) {
    await env.SCL_KV.put('settings', JSON.stringify(getDefaultSettings()))
    return jsonResponse({ success: true })
  }
  return jsonResponse({ error: 'Method not allowed' }, 405)
}

async function handleCache(request, env, action) {
  if (action === 'clear') {
    await env.SCL_KV.put('cache_cleared_at', new Date().toISOString())
    return jsonResponse({ success: true, message: 'Cache cleared' })
  }
  return jsonResponse({ error: 'Not found' }, 404)
}

async function handleIndex(request, env, action) {
  if (action === 'rebuild') {
    await rebuildIndexes(env)
    return jsonResponse({ success: true, message: 'Indexes rebuilt' })
  }
  return jsonResponse({ error: 'Not found' }, 404)
}

async function handleExport(env) {
  const data = {}
  const indexes = ['users', 'levels', 'submissions', 'verifications', 'packs', 'countries', 'clans', 'badges']
  
  for (const indexName of indexes) {
    const index = await env.SCL_KV.get(`index:${indexName}`, { type: 'json' }) || []
    data[indexName] = []
    for (const id of index) {
      const item = await env.SCL_KV.get(`${indexName.slice(0, -1)}:${id}`, { type: 'json' })
      if (item) data[indexNames].push(item)
    }
  }

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="scl-export-${Date.now()}.json"`,
    },
  })
}

async function rebuildIndexes(env) {
  const allKeys = await env.SCL_KV.list({ prefix: '' })
  
  const indexes = {
    users: [],
    levels: [],
    submissions: [],
    verifications: [],
    packs: [],
    countries: [],
    clans: [],
    badges: [],
  }

  for (const key of allKeys.keys) {
    for (const [prefix, indexName] of Object.entries({
      'user:id:': 'users',
      'level:': 'levels',
      'submission:': 'submissions',
      'verification:': 'verifications',
      'pack:': 'packs',
      'country:': 'countries',
      'clan:': 'clans',
      'badge:': 'badges',
    })) {
      if (key.name.startsWith(prefix)) {
        indexes[indexName].push(key.name.slice(prefix.length))
      }
    }
  }

  for (const [indexName, ids] of Object.entries(indexes)) {
    await env.SCL_KV.put(`index:${indexName}`, JSON.stringify(ids))
  }
}

function formatAuditMessage(log) {
  const actions = {
    create_level: `Created level "${log.details?.name}"`,
    update_level: `Updated level "${log.details?.name}"`,
    delete_level: `Deleted level "${log.details?.name}"`,
    create_submission: `Submitted level "${log.details?.name}"`,
    approve_submission: `Approved submission "${log.details?.name}"`,
    reject_submission: `Rejected submission "${log.details?.name}"`,
    create_verification: `Submitted verification for level`,
    approve_verification: `Accepted verification`,
    reject_verification: `Rejected verification`,
    create_pack: `Created pack "${log.details?.name}"`,
    update_pack: `Updated pack`,
    delete_pack: `Deleted pack`,
    create_clan: `Created clan "${log.details?.name}"`,
    update_clan: `Updated clan`,
    delete_clan: `Deleted clan`,
    create_user: `Created user`,
    update_user: `Updated user`,
    delete_user: `Deleted user`,
  }
  return actions[log.action] || log.action
}

function formatRelativeTime(dateString) {
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  if (minutes > 0) return `${minutes}m ago`
  return 'just now'
}

function getDefaultSettings() {
  return {
    siteName: 'Ship Challenge List',
    siteUrl: '',
    siteDescription: 'The definitive platform for tracking extreme ship challenges',
    defaultCountry: 'US',
    defaultDifficulty: 'medium',
    maintenanceMode: false,
    allowRegistrations: true,
    discordClientId: '',
    discordClientSecret: '',
    discordRedirectUri: '',
    primaryColor: '#0ea5e9',
    secondaryColor: '#64748b',
    logoUrl: '',
    faviconUrl: '',
    customCss: '',
    enableSubmissions: true,
    enableVerifications: true,
    enablePacks: true,
    enableCountries: true,
    enableClans: true,
    enableBadges: true,
    enableProfiles: true,
    enableRankings: true,
    requireRawFootage: true,
    autoApproveVerified: false,
    apiRateLimit: 60,
    sessionTimeout: 24,
    customHeaders: '{}',
  }
}

async function getUserFromRequest(request, env) {
  const cookie = request.headers.get('Cookie') || ''
  const match = cookie.match(/session=([^;]+)/)
  if (!match) return null
  const session = await env.SCL_KV.get(`session:${match[1]}`, { type: 'json' })
  if (!session || new Date(session.expiresAt) < new Date()) return null
  return await env.SCL_KV.get(`user:id:${session.userId}`, { type: 'json' })
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
}

function forbidden() { return jsonResponse({ error: 'Forbidden' }, 403) }