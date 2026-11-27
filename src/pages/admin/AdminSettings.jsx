import { useState, useEffect } from 'react'
import { Save, Loader2, RotateCcw, Shield, Database, Globe, Users, Bell, Key, Palette, Code, Terminal, ExternalLink } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { Input, Textarea, Select } from '../../components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'

const SETTINGS_TABS = [
  { id: 'general', label: 'General', icon: Globe },
  { id: 'discord', label: 'Discord OAuth', icon: ExternalLink },
  { id: 'site', label: 'Site Config', icon: Palette },
  { id: 'features', label: 'Features', icon: Code },
  { id: 'advanced', label: 'Advanced', icon: Terminal },
]

export function AdminSettings() {
  const { isAdmin } = useAuth()
  const [settings, setSettings] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('general')
  const [message, setMessage] = useState(null)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      setLoading(true)
      const data = await api.get('/admin/settings')
      setSettings(data.settings || {})
      setError(null)
    } catch (err) {
      console.warn('Failed to fetch settings:', err)
      setSettings(getDefaultSettings())
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage({ type: 'info', text: 'Saving...' })
    try {
      await api.put('/admin/settings', settings)
      setMessage({ type: 'success', text: 'Settings saved successfully!' })
      setTimeout(() => setMessage(null), 3000)
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save: ' + err.message })
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const handleReset = async () => {
    if (!confirm('Reset all settings to defaults?')) return
    try {
      await api.post('/admin/settings/reset')
      fetchSettings()
      setMessage({ type: 'success', text: 'Settings reset to defaults' })
      setTimeout(() => setMessage(null), 3000)
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to reset: ' + err.message })
    }
  }

  if (!isAdmin) {
    return (
      <div className="container-main section text-center">
        <Shield className="mx-auto w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-dark-1 mb-2">Access Denied</h2>
        <p className="text-dark-400">Only the owner can access settings.</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="container-main section">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-dark-1">Settings</h1>
          <Loader2 className="w-8 h-8 animate-spin text-primary-400" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="p-6"><Skeleton className="h-8 w-32 mb-4" /><Skeleton className="h-4 w-full" /></Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="container-main section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark-1">Settings</h1>
          <p className="text-dark-400 mt-1">Configure the Ship Challenge List</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handleReset}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button onClick={handleSave} loading={saving}>
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </div>

      {message && (
        <div className={cn(
          'mb-6 p-4 rounded-lg border flex items-center gap-3 animate-in',
          message.type === 'success' && 'bg-green-500/10 border-green-500/30 text-green-400',
          message.type === 'error' && 'bg-red-500/10 border-red-500/30 text-red-400',
          message.type === 'info' && 'bg-primary-500/10 border-primary-500/30 text-primary-400'
        )}>
          <span>{message.text}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6 border-b border-dark-800">
        {SETTINGS_TABS.map(tab => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab(tab.id)}
            className="gap-2"
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </Button>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {activeTab === 'general' && (
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Basic site configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <Input
                  label="Site Name"
                  value={settings.siteName || 'Ship Challenge List'}
                  onChange={e => handleChange('siteName', e.target.value)}
                />
                <Input
                  label="Site URL"
                  value={settings.siteUrl || ''}
                  onChange={e => handleChange('siteUrl', e.target.value)}
                  placeholder="https://example.com"
                />
              </div>
              <Textarea
                label="Site Description"
                value={settings.siteDescription || ''}
                onChange={e => handleChange('siteDescription', e.target.value)}
                rows={3}
                placeholder="Short description for SEO and social sharing"
              />
              <div className="grid sm:grid-cols-2 gap-6">
                <Input
                  label="Default Country"
                  value={settings.defaultCountry || 'US'}
                  onChange={e => handleChange('defaultCountry', e.target.value.toUpperCase())}
                  placeholder="US"
                  maxLength={2}
                />
                <Select
                  label="Default Difficulty"
                  value={settings.defaultDifficulty || 'medium'}
                  onChange={e => handleChange('defaultDifficulty', e.target.value)}
                  options={['easy', 'medium', 'hard', 'extreme', 'insane', 'impossible'].map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))}
                />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="maintenanceMode" checked={settings.maintenanceMode} onChange={e => handleChange('maintenanceMode', e.target.checked)} className="w-4 h-4 rounded border-dark-600 text-primary-500 focus:ring-primary-500" />
                <label htmlFor="maintenanceMode" className="text-sm text-dark-300">Maintenance Mode</label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="allowRegistrations" checked={settings.allowRegistrations !== false} onChange={e => handleChange('allowRegistrations', e.target.checked)} className="w-4 h-4 rounded border-dark-600 text-primary-500 focus:ring-primary-500" />
                <label htmlFor="allowRegistrations" className="text-sm text-dark-300">Allow New Registrations</label>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'discord' && (
          <Card>
            <CardHeader>
              <CardTitle>Discord OAuth2</CardTitle>
              <CardDescription>Configure Discord authentication</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <Input
                  label="Client ID"
                  value={settings.discordClientId || ''}
                  onChange={e => handleChange('discordClientId', e.target.value)}
                  placeholder="Your Discord Application Client ID"
                />
                <Input
                  label="Client Secret"
                  type="password"
                  value={settings.discordClientSecret || ''}
                  onChange={e => handleChange('discordClientSecret', e.target.value)}
                  placeholder="Your Discord Application Client Secret"
                />
              </div>
              <Input
                label="Redirect URI"
                value={settings.discordRedirectUri || ''}
                onChange={e => handleChange('discordRedirectUri', e.target.value)}
                placeholder="https://yourdomain.com/callback"
              />
              <div className="p-4 bg-dark-800/50 rounded-lg border border-dark-700">
                <h4 className="font-medium text-dark-1 mb-2">Setup Instructions</h4>
                <ol className="text-sm text-dark-400 space-y-1 list-decimal list-inside">
                  <li>Go to <a href="https://discord.com/developers/applications" target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:underline">Discord Developer Portal</a></li>
                  <li>Create a new application or select existing</li>
                  <li>{'Go to OAuth2 > General and copy Client ID/Secret'}</li>
                  <li>Add redirect URI: <code className="bg-dark-900 px-1 rounded">{settings.siteUrl || 'https://yourdomain.com'}/callback</code></li>
                  <li>Enable "Identify" and "Email" scopes</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'site' && (
          <Card>
            <CardHeader>
              <CardTitle>Site Appearance</CardTitle>
              <CardDescription>Customize the look and feel</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <Input
                  label="Primary Color"
                  type="color"
                  value={settings.primaryColor || '#0ea5e9'}
                  onChange={e => handleChange('primaryColor', e.target.value)}
                  className="h-12 p-1"
                />
                <Input
                  label="Secondary Color"
                  type="color"
                  value={settings.secondaryColor || '#64748b'}
                  onChange={e => handleChange('secondaryColor', e.target.value)}
                  className="h-12 p-1"
                />
              </div>
              <Input
                label="Logo URL"
                value={settings.logoUrl || ''}
                onChange={e => handleChange('logoUrl', e.target.value)}
                placeholder="https://example.com/logo.svg"
              />
              <Input
                label="Favicon URL"
                value={settings.faviconUrl || ''}
                onChange={e => handleChange('faviconUrl', e.target.value)}
                placeholder="https://example.com/favicon.ico"
              />
              <Input
                label="Custom CSS (optional)"
                value={settings.customCss || ''}
                onChange={e => handleChange('customCss', e.target.value)}
                placeholder="Custom CSS variables or overrides"
                rows={4}
              />
            </CardContent>
          </Card>
        )}

        {activeTab === 'features' && (
          <Card>
            <CardHeader>
              <CardTitle>Feature Toggles</CardTitle>
              <CardDescription>Enable or disable site features</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { key: 'enableSubmissions', label: 'Level Submissions', desc: 'Allow users to submit new levels' },
                { key: 'enableVerifications', label: 'Verifications', desc: 'Allow users to submit verification proofs' },
                { key: 'enablePacks', label: 'Challenge Packs', desc: 'Enable custom challenge packs' },
                { key: 'enableCountries', label: 'Country Leaderboards', desc: 'Show country rankings and stats' },
                { key: 'enableClans', label: 'Clan System', desc: 'Allow users to create and join clans' },
                { key: 'enableBadges', label: 'Badge System', desc: 'Award badges for achievements' },
                { key: 'enableProfiles', label: 'User Profiles', desc: 'Public user profiles with stats' },
                { key: 'enableRankings', label: 'Level Rankings', desc: 'Show rank numbers on levels' },
                { key: 'requireRawFootage', label: 'Require Raw Footage', desc: 'Mandatory for Extreme+ difficulties' },
                { key: 'autoApproveVerified', label: 'Auto-approve Verified', desc: 'Auto-list levels when verified by trusted users' },
              ].map(feature => (
                <div key={feature.key} className="flex items-center justify-between p-4 bg-dark-800/50 rounded-lg border border-dark-700">
                  <div>
                    <p className="font-medium text-dark-1">{feature.label}</p>
                    <p className="text-sm text-dark-500">{feature.desc}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings[feature.key] !== false}
                      onChange={e => handleChange(feature.key, e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-dark-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-500/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
                  </label>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {activeTab === 'advanced' && (
          <Card>
            <CardHeader>
              <CardTitle>Advanced Settings</CardTitle>
              <CardDescription>Developer and advanced options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <Input
                  label="API Rate Limit (req/min)"
                  type="number"
                  value={settings.apiRateLimit || 60}
                  onChange={e => handleChange('apiRateLimit', parseInt(e.target.value))}
                  min={10}
                  max={1000}
                />
                <Input
                  label="Session Timeout (hours)"
                  type="number"
                  value={settings.sessionTimeout || 24}
                  onChange={e => handleChange('sessionTimeout', parseInt(e.target.value))}
                  min={1}
                  max={168}
                />
              </div>
              <Textarea
                label="Custom Headers (JSON)"
                value={settings.customHeaders || '{}'}
                onChange={e => handleChange('customHeaders', e.target.value)}
                rows={6}
                placeholder='{"X-Custom-Header": "value"}'
              />
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                <h4 className="font-medium text-red-400 mb-2">Danger Zone</h4>
                <p className="text-sm text-dark-400 mb-4">These actions are irreversible.</p>
                <div className="flex flex-wrap gap-3">
                  <Button variant="danger" onClick={() => { if (confirm('Clear all cache?')) api.post('/admin/cache/clear') }}>Clear Cache</Button>
                  <Button variant="danger" onClick={() => { if (confirm('Rebuild all search indexes?')) api.post('/admin/index/rebuild') }}>Rebuild Indexes</Button>
                  <Button variant="danger" onClick={() => { if (confirm('Export all data?')) api.get('/admin/export') }}>Export Data</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </form>
    </div>
  )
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