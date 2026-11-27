import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Users, Trophy, Star, Award, Edit, Trash2, Loader2, Shield, Plus, UserPlus, UserMinus, Settings, Globe, MessageSquare, ExternalLink } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Badge, RoleBadge } from '../components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Input, Textarea } from '../components/ui/Input'
import { LoadingSpinner, Skeleton } from '../components/ui/LoadingSpinner'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { formatNumber, formatRelativeTime } from '../lib/utils'

export function ClanDetail() {
  const { id } = useParams()
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [clan, setClan] = useState(null)
  const [members, setMembers] = useState([])
  const [levels, setLevels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [editModal, setEditModal] = useState(false)
  const [deleteModal, setDeleteModal] = useState(false)
  const [inviteModal, setInviteModal] = useState(false)
  const [inviteUsername, setInviteUsername] = useState('')
  const [formData, setFormData] = useState({})
  const isMember = user && clan?.members?.includes(user.username)
  const isOwner = user && clan?.ownerId === user.id
  const canManage = isOwner || isAdmin

  useEffect(() => {
    fetchClan()
    fetchMembers()
    fetchLevels()
  }, [id])

  const fetchClan = async () => {
    try {
      setLoading(true)
      const data = await api.get(`/api/clans/${id}`)
      setClan(data.clan)
      if (data.clan) {
        setFormData({
          name: data.clan.name,
          tag: data.clan.tag,
          description: data.clan.description || '',
          country: data.clan.country || '',
          discord: data.clan.discord || '',
          website: data.clan.website || '',
          banner: data.clan.banner || '',
          logo: data.clan.logo || '',
        })
      }
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchMembers = async () => {
    try {
      const data = await api.get(`/api/clans/${id}/members`)
      setMembers(data.members || [])
    } catch (err) {
      console.warn('Failed to fetch members:', err)
    }
  }

  const fetchLevels = async () => {
    try {
      const data = await api.get(`/api/levels?clan=${id}`)
      setLevels(data.levels || [])
    } catch (err) {
      console.warn('Failed to fetch clan levels:', err)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.put(`/api/clans/${id}`, formData)
      setEditModal(false)
      fetchClan()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this clan?')) return
    try {
      await api.delete(`/api/clans/${id}`)
      navigate('/clans')
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
  }

  const handleInvite = async () => {
    if (!inviteUsername.trim()) return
    try {
      await api.post(`/api/clans/${id}/invite`, { username: inviteUsername })
      setInviteUsername('')
      setInviteModal(false)
      fetchMembers()
    } catch (err) {
      alert('Failed to invite: ' + err.message)
    }
  }

  const handleKick = async (username) => {
    if (!confirm(`Kick ${username} from the clan?`)) return
    try {
      await api.delete(`/api/clans/${id}/members/${username}`)
      fetchMembers()
    } catch (err) {
      alert('Failed to kick: ' + err.message)
    }
  }

  const handleJoin = async () => {
    try {
      await api.post(`/api/clans/${id}/join`)
      fetchClan()
      fetchMembers()
    } catch (err) {
      alert('Failed to join: ' + err.message)
    }
  }

  const handleLeave = async () => {
    if (!confirm('Leave this clan?')) return
    try {
      await api.post(`/api/clans/${id}/leave`)
      navigate('/clans')
    } catch (err) {
      alert('Failed to leave: ' + err.message)
    }
  }

  if (loading) {
    return (
      <div className="container-main section">
        <Skeleton className="h-8 w-48 mb-8" />
        {clan?.banner && <Skeleton className="h-48 w-full rounded-xl mb-8" />}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="p-4"><Skeleton className="h-10 w-20" /><Skeleton className="h-6 w-16" /></Card>
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !clan) {
    return (
      <div className="container-main section text-center">
        <h2 className="text-2xl font-bold text-dark-100 mb-2">Clan Not Found</h2>
        <p className="text-dark-400 mb-6">{error || 'This clan does not exist'}</p>
        <Button asChild><Link to="/clans">Back to Clans</Link></Button>
      </div>
    )
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Award },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'levels', label: 'Levels', icon: Trophy },
  ]

  const totalPoints = levels.reduce((sum, l) => sum + (l.points || 0), 0)
  const verifications = levels.filter(l => l.verifier).length

  return (
    <div className="min-h-screen">
      {clan.banner && (
        <div className="relative h-64 w-full bg-cover bg-center" style={{ backgroundImage: `url(${clan.banner})` }}>
          <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-transparent to-transparent" />
        </div>
      )}

      <div className="container-main section -mt-10 relative z-10">
        <div className="flex items-start gap-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mt-2">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              {clan.logo && (
                <img src={clan.logo} alt={clan.name} className="w-16 h-16 rounded-full border-4 border-dark-900 object-cover" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-3xl font-bold text-dark-1">{clan.name}</h1>
                  <span className="text-xl font-mono text-dark-400 bg-dark-800 px-3 py-1 rounded">[{clan.tag}]</span>
                  {clan.verified && <Badge variant="success"><Shield className="w-3 h-3 mr-1" />Verified</Badge>}
                </div>
                <p className="text-dark-400">ID: {clan.id}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canManage && (
              <>
                <Button variant="ghost" size="sm" onClick={() => setEditModal(true)}>
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setDeleteModal(true)}>
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
              </>
            )}
            {!isMember && user && (
              <Button onClick={handleJoin}>
                <UserPlus className="w-4 h-4 mr-2" />
                Join Clan
              </Button>
            )}
            {isMember && !isOwner && (
              <Button variant="secondary" onClick={handleLeave}>
                <UserMinus className="w-4 h-4 mr-2" />
                Leave
              </Button>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Users className="w-8 h-8 text-primary-400" />
              <div>
                <p className="text-2xl font-bold text-dark-1">{clan.members?.length || 0}</p>
                <p className="text-sm text-dark-500">Members</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Trophy className="w-8 h-8 text-yellow-400" />
              <div>
                <p className="text-2xl font-bold text-dark-1">{totalPoints}</p>
                <p className="text-sm text-dark-500">Total Points</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Star className="w-8 h-8 text-green-400" />
              <div>
                <p className="text-2xl font-bold text-dark-1">{levels.length}</p>
                <p className="text-sm text-dark-500">Levels</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Award className="w-8 h-8 text-purple-400" />
              <div>
                <p className="text-2xl font-bold text-dark-1">{verifications}</p>
                <p className="text-sm text-dark-500">Verifications</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-wrap gap-2 mb-6 border-b border-dark-800">
          {tabs.map(tab => (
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

        {activeTab === 'overview' && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {clan.description && (
                <Card>
                  <CardHeader>
                    <CardTitle>Description</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-dark-300 whitespace-pre-wrap">{clan.description}</p>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>Links</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  {clan.discord && (
                    <Button variant="outline" asChild>
                      <Link to={clan.discord} target="_blank" rel="noopener noreferrer">
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Discord
                      </Link>
                    </Button>
                  )}
                  {clan.website && (
                    <Button variant="outline" asChild>
                      <Link to={clan.website} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Website
                      </Link>
                    </Button>
                  )}
                  {clan.country && (
                    <Button variant="outline" asChild>
                      <Link to={`/country/${clan.country}`}>
                        <Globe className="w-4 h-4 mr-2" />
                        Country: {clan.country}
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Levels ({levels.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {levels.slice(0, 5).map(level => (
                      <div key={level.id} className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-lg">
                        <span className="w-8 text-center font-mono text-dark-500">#{level.rank || '?'}</span>
                        <Link to={`/level/${level.id}`} className="font-medium text-dark-100 hover:text-primary-400 truncate flex-1">
                          {level.name}
                        </Link>
                        <Badge variant="outline" size="sm">{level.difficulty}</Badge>
                        <StatusBadge status={level.status} size="sm" />
                        {level.points && <span className="text-sm font-medium text-primary-400">{level.points} pts</span>}
                      </div>
                    ))}
                    {levels.length === 0 && (
                      <p className="text-center text-dark-500 py-8">No levels yet</p>
                    )}
                    {levels.length > 5 && (
                      <Button variant="ghost" className="w-full justify-center" asChild>
                        <Link to={`/list?clan=${clan.id}`}>View All Levels</Link>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Top Members</CardTitle>
                    {canManage && (
                      <Button variant="ghost" size="sm" onClick={() => setInviteModal(true)}>
                        <Plus className="w-4 h-4 mr-1" />
                        Invite
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {members.slice(0, 10).map((member, i) => (
                      <div key={member.username} className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-lg">
                        <span className="w-8 text-center font-bold text-dark-500">{i + 1}</span>
                        <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 font-medium">
                          {member.username[0].toUpperCase()}
                        </div>
                        <Link to={`/profile/${member.username}`} className="font-medium text-dark-100 hover:text-primary-400">
                          {member.username}
                        </Link>
                        <RoleBadge role={member.role} className="ml-auto" />
                        {canManage && member.username !== clan.ownerId && (
                          <Button variant="ghost" size="sm" className="ml-2" onClick={() => handleKick(member.username)}>
                            <UserMinus className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                    {members.length === 0 && (
                      <p className="text-center text-dark-500 py-8">No members yet</p>
                    )}
                    {members.length > 10 && (
                      <Button variant="ghost" className="w-full justify-center" asChild>
                        <Link to={`/clan/${id}?tab=members`}>View All Members</Link>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {canManage && (
                <Card className="border-primary-500/30 bg-primary-500/5">
                  <CardHeader>
                    <CardTitle>Admin Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button variant="outline" className="w-full" onClick={() => setEditModal(true)}>
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Clan
                    </Button>
                    <Button variant="outline" className="w-full" onClick={() => setInviteModal(true)}>
                      <UserPlus className="w-4 h-4 mr-2" />
                      Invite Member
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        {activeTab === 'members' && (
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead>
                <tr className="border-b border-dark-800">
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Rank</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Member</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Role</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Verifications</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Points</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Joined</th>
                  {canManage && <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {members.map((member, i) => (
                  <tr key={member.username} className="border-b border-dark-800/50 hover:bg-dark-800/50">
                    <td className="py-3 px-4 text-sm font-medium text-dark-100">#{i + 1}</td>
                    <td className="py-3 px-4">
                      <Link to={`/profile/${member.username}`} className="font-medium text-dark-100 hover:text-primary-400">
                        {member.username}
                      </Link>
                    </td>
                    <td className="py-3 px-4"><RoleBadge role={member.role} /></td>
                    <td className="py-3 px-4 text-sm text-dark-300">{member.verifications || 0}</td>
                    <td className="py-3 px-4 text-sm font-medium text-primary-400">{member.points || 0}</td>
                    <td className="py-3 px-4 text-sm text-dark-400">{member.joinedAt ? formatRelativeTime(member.joinedAt) : 'Unknown'}</td>
                    {canManage && member.username !== clan.ownerId && (
                      <td className="py-3 px-4">
                        <Button variant="ghost" size="sm" onClick={() => handleKick(member.username)}>
                          <UserMinus className="w-4 h-4" />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'levels' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {levels.map(level => (
              <Card key={level.id} className="card-hover p-0 overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-dark-100 truncate">{level.name}</h3>
                    <span className="text-sm font-mono text-dark-500">#{level.rank || '?'}</span>
                  </div>
                  <p className="text-sm text-dark-500 mb-2">by {level.creator}</p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" size="sm">{level.difficulty}</Badge>
                    <StatusBadge status={level.status} size="sm" />
                    {level.points && <Badge variant="primary" size="sm">{level.points} pts</Badge>}
                  </div>
                  <Button variant="ghost" className="w-full mt-3 justify-start" asChild>
                    <Link to={`/level/${level.id}`}>View Details</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
            {levels.length === 0 && (
              <div className="col-span-full text-center py-12">
                <Trophy className="mx-auto w-16 h-16 text-dark-600 mb-4" />
                <p className="text-dark-500">No levels from this clan yet</p>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Clan" size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Clan Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            <Input label="Tag" value={formData.tag} onChange={e => setFormData({...formData, tag: e.target.value.toUpperCase()})} required maxLength={5} disabled />
          </div>
          <Textarea label="Description" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Country Code" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value.toUpperCase()})} placeholder="US" maxLength={2} />
            <Input label="Discord" value={formData.discord} onChange={e => setFormData({...formData, discord: e.target.value})} placeholder="https://discord.gg/..." />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Website" value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} placeholder="https://..." />
            <Input label="Banner URL" value={formData.banner} onChange={e => setFormData({...formData, banner: e.target.value})} placeholder="https://..." />
          </div>
          <Input label="Logo URL" value={formData.logo} onChange={e => setFormData({...formData, logo: e.target.value})} placeholder="https://..." />
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => setEditModal(false)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deleteModal} onClose={() => setDeleteModal(false)} title="Delete Clan" size="sm">
        <p className="text-dark-300">Are you sure you want to delete <strong>{clan.name}</strong>? This cannot be undone.</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteModal(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>Delete</Button>
        </div>
      </Modal>

      <Modal isOpen={inviteModal} onClose={() => setInviteModal(false)} title="Invite Member" size="sm">
        <form onSubmit={handleInvite} className="space-y-4">
          <Input label="Username" value={inviteUsername} onChange={e => setInviteUsername(e.target.value)} required placeholder="Username to invite" autoFocus />
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => setInviteModal(false)}>Cancel</Button>
            <Button type="submit">Invite</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}