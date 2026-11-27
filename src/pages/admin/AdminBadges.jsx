import { useState, useEffect } from 'react'
import { Search, Plus, Edit, Trash2, Loader2, Award, Star, BadgeCheck, Shield, Zap, Crown, Gem, Flame, Skull, Eye } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { Input, Textarea, Select } from '../../components/ui/Input'
import { Badge as BadgeComponent } from '../../components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card'
import { Modal } from '../../components/ui/Modal'
import { LoadingSpinner, Skeleton } from '../../components/ui/LoadingSpinner'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'

const ICONS = [
  { value: 'badge-check', label: 'Badge Check', icon: BadgeCheck },
  { value: 'star', label: 'Star', icon: Star },
  { value: 'shield', label: 'Shield', icon: Shield },
  { value: 'zap', label: 'Zap', icon: Zap },
  { value: 'crown', label: 'Crown', icon: Crown },
  { value: 'gem', label: 'Gem', icon: Gem },
  { value: 'flame', label: 'Flame', icon: Flame },
  { value: 'skull', label: 'Skull', icon: Skull },
]

const VARIANTS = ['primary', 'success', 'warning', 'danger', 'info', 'purple', 'pink', 'orange']

export function AdminBadges() {
  const { isAdmin } = useAuth()
  const [badges, setBadges] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [createModal, setCreateModal] = useState(false)
  const [editModal, setEditModal] = useState(false)
  const [editingBadge, setEditingBadge] = useState(null)
  const [deleteModal, setDeleteModal] = useState({ open: false, badge: null })
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    icon: 'badge-check',
    variant: 'primary',
    color: '#0ea5e9',
    requirement: '',
    autoAward: false,
  })

  useEffect(() => {
    fetchBadges()
  }, [])

  const fetchBadges = async () => {
    try {
      setLoading(true)
      const data = await api.get('/admin/badges')
      setBadges(data.badges || [])
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const data = { ...formData }
      if (editingBadge) {
        await api.put(`/admin/badges/${editingBadge.id}`, data)
      } else {
        await api.post('/admin/badges', data)
      }
      setCreateModal(false)
      setEditModal(false)
      setEditingBadge(null)
      fetchBadges()
    } catch (err) {
      alert('Failed to save badge: ' + err.message)
    }
  }

  const handleEdit = (badge) => {
    setEditingBadge(badge)
    setFormData({
      name: badge.name,
      description: badge.description || '',
      icon: badge.icon || 'badge-check',
      variant: badge.variant || 'primary',
      color: badge.color || '#0ea5e9',
      requirement: badge.requirement || '',
      autoAward: badge.autoAward || false,
    })
    setEditModal(true)
  }

  const handleDelete = (badge) => {
    setDeleteModal({ open: true, badge })
  }

  const confirmDelete = async () => {
    if (!deleteModal.badge) return
    try {
      await api.delete(`/admin/badges/${deleteModal.badge.id}`)
      setBadges(prev => prev.filter(b => b.id !== deleteModal.badge.id))
      setDeleteModal({ open: false, badge: null })
    } catch (err) {
      alert('Failed to delete badge: ' + err.message)
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      icon: 'badge-check',
      variant: 'primary',
      color: '#0ea5e9',
      requirement: '',
      autoAward: false,
    })
    setEditingBadge(null)
  }

  const filteredBadges = badges
    .filter(badge => {
      if (search && !badge.name.toLowerCase().includes(search.toLowerCase()) &&
          !badge.description?.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="container-main section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark-1">Badge Management</h1>
          <p className="text-dark-400 mt-1">{filteredBadges.length} badges</p>
        </div>
        <Button onClick={() => { resetForm(); setCreateModal(true); }}>
          <Plus className="w-4 h-4 mr-2" />
          Create Badge
        </Button>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search badges..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
              aria-label="Search badges"
            />
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
          Error loading badges: {error}
          <Button variant="ghost" size="sm" className="ml-4" onClick={fetchBadges}>Retry</Button>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredBadges.map(badge => (
          <Card key={badge.id} className="card-hover">
            <CardContent className="p-5">
              <div className="flex items-start justify-between mb-4">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center" style={{ backgroundColor: badge.color || '#0ea5e9' }}>
                  {(() => {
                    const IconComponent = ICONS.find(i => i.value === badge.icon)?.icon;
                    return IconComponent ? <IconComponent className="w-7 h-7 text-white" /> : null;
                  })()}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(badge)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(badge)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <h3 className="font-semibold text-dark-1 mb-1">{badge.name}</h3>
              <p className="text-sm text-dark-400 mb-3 line-clamp-2">{badge.description || 'No description'}</p>
              <div className="flex flex-wrap gap-2 text-xs">
                <BadgeComponent variant={badge.variant || 'primary'} size="sm">{badge.variant || 'primary'}</BadgeComponent>
                {badge.autoAward && <BadgeComponent variant="info" size="sm">Auto-award</BadgeComponent>}
                {badge.requirement && <BadgeComponent variant="outline" size="sm">{badge.requirement}</BadgeComponent>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredBadges.length === 0 && (
        <Card className="text-center py-12">
          <Award className="mx-auto w-16 h-16 text-dark-600 mb-4" />
          <h3 className="text-lg font-medium text-dark-300 mb-2">No badges found</h3>
          <Button onClick={() => { resetForm(); setCreateModal(true); }}>
            <Plus className="w-4 h-4 mr-2" />
            Create Badge
          </Button>
        </Card>
      )}

      <Modal isOpen={createModal || editModal} onClose={() => { setCreateModal(false); setEditModal(false); resetForm(); }} title={editingBadge ? 'Edit Badge' : 'Create Badge'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Badge Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required placeholder="e.g., First Blood" />
          <Textarea label="Description" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} placeholder="What does this badge represent?" />
          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Icon"
              value={formData.icon}
              onChange={e => setFormData({...formData, icon: e.target.value})}
              options={ICONS.map(i => ({ value: i.value, label: i.label }))}
            />
            <Select
              label="Variant"
              value={formData.variant}
              onChange={e => setFormData({...formData, variant: e.target.value})}
              options={VARIANTS.map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Color" type="color" value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} className="h-12 p-1" />
            <Input label="Requirement (optional)" value={formData.requirement} onChange={e => setFormData({...formData, requirement: e.target.value})} placeholder="e.g., 10 verifications" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="autoAward" checked={formData.autoAward} onChange={e => setFormData({...formData, autoAward: e.target.checked})} className="w-4 h-4 rounded border-dark-600 text-primary-500 focus:ring-primary-500" />
            <label htmlFor="autoAward" className="text-sm text-dark-300">Auto-award when requirement met</label>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => { setCreateModal(false); setEditModal(false); resetForm(); }}>Cancel</Button>
            <Button type="submit">{editingBadge ? 'Save Changes' : 'Create Badge'}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deleteModal.open} onClose={() => setDeleteModal({ open: false, badge: null })} title="Delete Badge" size="sm">
        <p className="text-dark-300">Are you sure you want to delete <strong>{deleteModal.badge?.name}</strong>? This cannot be undone.</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteModal({ open: false, badge: null })}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}