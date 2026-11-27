import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Trophy, Star, Users, Globe, Edit, Trash2, Loader2, Package, ArrowUpRight } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Badge, DifficultyBadge, StatusBadge } from '../components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Input, Textarea, Select } from '../components/ui/Input'
import { LoadingSpinner, Skeleton } from '../components/ui/LoadingSpinner'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { formatNumber, formatRelativeTime } from '../lib/utils'

export function PackDetail() {
  const { id } = useParams()
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const [pack, setPack] = useState(null)
  const [levels, setLevels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editModal, setEditModal] = useState(false)
  const [deleteModal, setDeleteModal] = useState(false)
  const [formData, setFormData] = useState({})

  useEffect(() => {
    fetchPack()
    fetchLevels()
  }, [id])

  const fetchPack = async () => {
    try {
      setLoading(true)
      const data = await api.get(`/api/packs/${id}`)
      setPack(data.pack)
      if (data.pack) {
        setFormData({
          name: data.pack.name,
          displayName: data.pack.displayName,
          description: data.pack.description || '',
          color: data.pack.color || '#0ea5e9',
          icon: data.pack.icon || 'package',
          levels: data.pack.levels?.join(', ') || '',
          requiredFor: data.pack.requiredFor || '',
          reward: data.pack.reward || '',
        })
      }
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchLevels = async () => {
    try {
      const data = await api.get(`/api/levels?pack=${id}`)
      setLevels(data.levels || [])
    } catch (err) {
      console.warn('Failed to fetch pack levels:', err)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const data = {
        ...formData,
        levels: formData.levels.split(',').map(l => l.trim()).filter(Boolean),
      }
      await api.put(`/api/packs/${id}`, data)
      setEditModal(false)
      fetchPack()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this pack?')) return
    try {
      await api.delete(`/api/packs/${id}`)
      navigate('/packs')
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
  }

  if (loading) {
    return (
      <div className="container-main section">
        <Skeleton className="h-8 w-48 mb-8" />
        <Skeleton className="h-32 w-full rounded-xl mb-8" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="p-0">
              <Skeleton className="aspect-video" />
              <div className="p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error || !pack) {
    return (
      <div className="container-main section text-center">
        <h2 className="text-2xl font-bold text-dark-100 mb-2">Pack Not Found</h2>
        <p className="text-dark-400 mb-6">{error || 'This pack does not exist'}</p>
        <Button asChild><Link to="/packs">Back to Packs</Link></Button>
      </div>
    )
  }

  const completedLevels = levels.filter(l => l.status === 'listed')
  const totalPoints = levels.reduce((sum, l) => sum + (l.points || 0), 0)

  return (
    <div className="min-h-screen">
      <div className="container-main section">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Badge variant="info">{pack.name}</Badge>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-0 overflow-hidden">
              <div className="h-48 bg-gradient-to-br from-primary-500/20 to-primary-600/20 flex items-center justify-center">
                <Package className="w-24 h-24 text-primary-400/50" />
              </div>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <CardTitle className="text-2xl">{pack.displayName || pack.name}</CardTitle>
                    <p className="text-dark-500 mt-1">ID: {pack.name}</p>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setEditModal(true)}>
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeleteModal(true)}>
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
                {pack.description && (
                  <p className="text-dark-300 mb-6">{pack.description}</p>
                )}
                <div className="grid sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-dark-500">Levels:</span>
                    <span className="ml-2 font-medium">{levels.length}</span>
                  </div>
                  <div>
                    <span className="text-dark-500">Completed:</span>
                    <span className="ml-2 font-medium text-green-400">{completedLevels.length}</span>
                  </div>
                  <div>
                    <span className="text-dark-500">Total Points:</span>
                    <span className="ml-2 font-medium text-primary-400">{totalPoints}</span>
                  </div>
                </div>
                {(pack.requiredFor || pack.reward) && (
                  <div className="mt-6 pt-6 border-t border-dark-800 flex flex-wrap gap-2">
                    {pack.requiredFor && <Badge variant="info">Required for: {pack.requiredFor}</Badge>}
                    {pack.reward && <Badge variant="success">Reward: {pack.reward}</Badge>}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Levels in Pack</CardTitle>
                  <span className="text-sm text-dark-500">{levels.length} levels</span>
                </div>
              </CardHeader>
              <CardContent>
                {levels.length === 0 ? (
                  <div className="text-center py-8 text-dark-500">
                    <Package className="mx-auto w-12 h-12 text-dark-600 mb-2" />
                    <p>No levels in this pack yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {levels
                      .sort((a, b) => (a.rank || 999999) - (b.rank || 999999))
                      .map((level, index) => (
                        <div key={level.id} className="flex items-center gap-4 p-3 bg-dark-800/50 rounded-lg hover:bg-dark-800 transition-colors">
                          <span className="w-8 text-center text-dark-500 font-mono">
                            {level.rank ? `#${level.rank}` : index + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <Link to={`/level/${level.id}`} className="font-medium text-dark-100 hover:text-primary-400 truncate block">
                              {level.name}
                            </Link>
                            <p className="text-sm text-dark-500">by {level.creator}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <DifficultyBadge difficulty={level.difficulty} size="sm" />
                            <StatusBadge status={level.status} size="sm" />
                            {level.points && (
                              <span className="text-sm font-medium text-primary-400">{level.points} pts</span>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Pack Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <StatRow label="Total Levels" value={levels.length} />
                <StatRow label="Listed Levels" value={completedLevels.length} />
                <StatRow label="Pending Levels" value={levels.filter(l => l.status === 'pending').length} />
                <StatRow label="Total Points" value={totalPoints} icon={<Trophy className="w-5 h-5 text-yellow-400" />} />
                <StatRow label="Avg Difficulty" value={getAvgDifficulty(levels)} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Leaderboard</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {getTopVerifiers(levels).slice(0, 5).map((v, i) => (
                    <div key={v.verifier} className="flex items-center gap-3">
                      <span className="w-6 text-center font-bold text-dark-500">{i + 1}</span>
                      <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 text-sm font-medium">
                        {v.verifier[0].toUpperCase()}
                      </div>
                      <span className="text-sm text-dark-300">{v.verifier}</span>
                      <span className="ml-auto text-sm text-primary-400 font-medium">{v.count} verifications</span>
                    </div>
                  ))}
                  {getTopVerifiers(levels).length === 0 && (
                    <p className="text-center text-dark-500 py-4">No verifications yet</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {isAdmin && (
              <Card className="border-primary-500/30 bg-primary-500/5">
                <CardHeader>
                  <CardTitle>Admin Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button variant="outline" className="w-full" onClick={() => setEditModal(true)}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Pack
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Pack" size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Name (ID)" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required disabled />
            <Input label="Display Name" value={formData.displayName} onChange={e => setFormData({...formData, displayName: e.target.value})} required />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Color" type="color" value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} className="h-12 p-1" />
            <Select label="Icon" value={formData.icon} onChange={e => setFormData({...formData, icon: e.target.value})} options={['package', 'trophy', 'star', 'zap', 'skull', 'crown', 'gem', 'flame'].map(i => ({ value: i, label: i.charAt(0).toUpperCase() + i.slice(1) }))} />
          </div>
          <Textarea label="Description" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} />
          <Input label="Level IDs (comma separated)" value={formData.levels} onChange={e => setFormData({...formData, levels: e.target.value})} placeholder="level1, level2, level3" />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Required For" value={formData.requiredFor} onChange={e => setFormData({...formData, requiredFor: e.target.value})} />
            <Input label="Reward" value={formData.reward} onChange={e => setFormData({...formData, reward: e.target.value})} />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => setEditModal(false)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deleteModal} onClose={() => setDeleteModal(false)} title="Delete Pack" size="sm">
        <p className="text-dark-300">Are you sure you want to delete <strong>{pack.displayName || pack.name}</strong>? This cannot be undone.</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteModal(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}

function StatRow({ label, value, icon }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-dark-800 last:border-0">
      <span className="text-sm text-dark-500 flex items-center gap-2">{icon && <span>{icon}</span>}{label}</span>
      <span className="text-sm font-medium text-dark-100">{value}</span>
    </div>
  )
}

function getAvgDifficulty(levels) {
  if (!levels.length) return 'N/A'
  const diffValues = { easy: 1, medium: 2, hard: 3, extreme: 4, insane: 5, impossible: 6 }
  const avg = levels.reduce((sum, l) => sum + (diffValues[l.difficulty] || 2), 0) / levels.length
  const diffLabels = ['Easy', 'Medium', 'Hard', 'Extreme', 'Insane', 'Impossible']
  return diffLabels[Math.round(avg) - 1] || 'Medium'
}

function getTopVerifiers(levels) {
  const verifierCounts = {}
  levels.forEach(l => {
    if (l.verifier) {
      verifierCounts[l.verifier] = (verifierCounts[l.verifier] || 0) + 1
    }
  })
  return Object.entries(verifierCounts)
    .map(([verifier, count]) => ({ verifier, count }))
    .sort((a, b) => b.count - a.count)
}