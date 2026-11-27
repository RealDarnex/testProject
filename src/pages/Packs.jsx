import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Package, Trophy, Users, Globe, Edit, Trash2, Loader2 } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Card, CardContent } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Input, Textarea } from '../components/ui/Input'
import { LoadingSpinner, Skeleton } from '../components/ui/LoadingSpinner'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'

export function Packs() {
  const { isAdmin } = useAuth()
  const [packs, setPacks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [createModal, setCreateModal] = useState(false)
  const [editModal, setEditModal] = useState(false)
  const [editingPack, setEditingPack] = useState(null)
  const [deleteModal, setDeleteModal] = useState({ open: false, pack: null })
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    displayName: '',
    description: '',
    color: '#0ea5e9',
    icon: 'package',
    levels: [],
    requiredFor: '',
    reward: '',
  })

  useEffect(() => {
    fetchPacks()
  }, [])

  const fetchPacks = async () => {
    try {
      setLoading(true)
      const data = await api.get('/api/packs')
      setPacks(data.packs || [])
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const data = {
        ...formData,
        levels: formData.levels.split(',').map(l => l.trim()).filter(Boolean),
      }
      if (editingPack) {
        await api.put(`/api/packs/${editingPack.id}`, data)
      } else {
        await api.post('/api/packs', data)
      }
      setCreateModal(false)
      setEditModal(false)
      setEditingPack(null)
      fetchPacks()
    } catch (err) {
      alert('Failed to save pack: ' + err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (pack) => {
    setEditingPack(pack)
    setFormData({
      name: pack.name,
      displayName: pack.displayName,
      description: pack.description || '',
      color: pack.color || '#0ea5e9',
      icon: pack.icon || 'package',
      levels: pack.levels?.join(', ') || '',
      requiredFor: pack.requiredFor || '',
      reward: pack.reward || '',
    })
    setEditModal(true)
  }

  const handleDelete = (pack) => {
    setDeleteModal({ open: true, pack })
  }

  const confirmDelete = async () => {
    if (!deleteModal.pack) return
    try {
      await api.delete(`/api/packs/${deleteModal.pack.id}`)
      setPacks(prev => prev.filter(p => p.id !== deleteModal.pack.id))
      setDeleteModal({ open: false, pack: null })
    } catch (err) {
      alert('Failed to delete pack: ' + err.message)
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      displayName: '',
      description: '',
      color: '#0ea5e9',
      icon: 'package',
      levels: '',
      requiredFor: '',
      reward: '',
    })
    setEditingPack(null)
  }

  if (loading) {
    return (
      <div className="container-main section">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-dark-1">Packs</h1>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="p-0 overflow-hidden">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-4 w-3/4 mx-auto mt-4 mb-2" />
              <Skeleton className="h-4 w-1/2 mx-auto mb-4" />
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="container-main section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark-1">Packs</h1>
          <p className="text-dark-400 mt-1">{packs.length} packs</p>
        </div>
        {isAdmin && (
          <Button onClick={() => { resetForm(); setCreateModal(true); }}>
            <Plus className="w-4 h-4 mr-2" />
            Create Pack
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
          Error loading packs: {error}
          <Button variant="ghost" size="sm" className="ml-4" onClick={fetchPacks}>Retry</Button>
        </div>
      )}

      {packs.length === 0 ? (
        <Card className="text-center py-12">
          <Package className="mx-auto w-16 h-16 text-dark-600 mb-4" />
          <h3 className="text-lg font-medium text-dark-300 mb-2">No packs yet</h3>
          <p className="text-dark-500 mb-4">Create your first challenge pack</p>
          {isAdmin && (
            <Button onClick={() => { resetForm(); setCreateModal(true); }}>
              <Plus className="w-4 h-4 mr-2" />
              Create Pack
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {packs.map(pack => (
            <Card key={pack.id} className="card-hover p-0 overflow-hidden">
              <div className="h-32 bg-gradient-to-br from-primary-500/20 to-primary-600/20 flex items-center justify-center">
                <Package className="w-16 h-16 text-primary-400/50" />
              </div>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-dark-100">{pack.displayName || pack.name}</h3>
                    <p className="text-sm text-dark-500">{pack.name}</p>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(pack)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(pack)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
                {pack.description && (
                  <p className="text-sm text-dark-400 mb-3 line-clamp-2">{pack.description}</p>
                )}
                <div className="flex flex-wrap gap-2 text-sm">
                  <Badge variant="outline">{pack.levels?.length || 0} levels</Badge>
                  {pack.requiredFor && <Badge variant="info">{pack.requiredFor}</Badge>}
                  {pack.reward && <Badge variant="success">{pack.reward}</Badge>}
                </div>
                <Button variant="ghost" className="w-full mt-4 justify-start" asChild>
                  <Link to={`/pack/${pack.id}`}>View Pack</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={createModal || editModal} onClose={() => { setCreateModal(false); setEditModal(false); resetForm(); }} title={editingPack ? 'Edit Pack' : 'Create Pack'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Name (ID)" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required placeholder="e.g., extreme-pack" />
            <Input label="Display Name" value={formData.displayName} onChange={e => setFormData({...formData, displayName: e.target.value})} required placeholder="e.g., Extreme Pack" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Color" type="color" value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} className="h-12 p-1" />
            <Select label="Icon" value={formData.icon} onChange={e => setFormData({...formData, icon: e.target.value})} options={['package', 'trophy', 'star', 'zap', 'skull', 'crown', 'gem', 'flame'].map(i => ({ value: i, label: i.charAt(0).toUpperCase() + i.slice(1) }))} />
          </div>
          <Textarea label="Description" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} />
          <Input label="Level IDs (comma separated)" value={formData.levels} onChange={e => setFormData({...formData, levels: e.target.value})} placeholder="level1, level2, level3" />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Required For" value={formData.requiredFor} onChange={e => setFormData({...formData, requiredFor: e.target.value})} placeholder="e.g., Grandmaster Rank" />
            <Input label="Reward" value={formData.reward} onChange={e => setFormData({...formData, reward: e.target.value})} placeholder="e.g., Exclusive Badge" />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => { setCreateModal(false); setEditModal(false); resetForm(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>{editingPack ? 'Save Changes' : 'Create Pack'}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deleteModal.open} onClose={() => setDeleteModal({ open: false, pack: null })} title="Delete Pack" size="sm">
        <p className="text-dark-300">Are you sure you want to delete <strong>{deleteModal.pack?.displayName || deleteModal.pack?.name}</strong>? This cannot be undone.</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteModal({ open: false, pack: null })}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}