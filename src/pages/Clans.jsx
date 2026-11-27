import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Users, Trophy, Star, Award, Search, Plus, Edit, Trash2, Globe, Shield, Loader2 } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'
import { Card, CardContent } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { LoadingSpinner, Skeleton } from '../components/ui/LoadingSpinner'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { formatNumber } from '../lib/utils'

export function Clans() {
  const { isAdmin, user } = useAuth()
  const [clans, setClans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [countryFilter, setCountryFilter] = useState('')
  const [sortBy, setSortBy] = useState('points')
  const [sortOrder, setSortOrder] = useState('desc')
  const [createModal, setCreateModal] = useState(false)
  const [editModal, setEditModal] = useState(false)
  const [editingClan, setEditingClan] = useState(null)
  const [deleteModal, setDeleteModal] = useState({ open: false, clan: null })
  const [formData, setFormData] = useState({
    name: '',
    tag: '',
    description: '',
    country: '',
    discord: '',
    website: '',
    banner: '',
    logo: '',
  })

  useEffect(() => {
    fetchClans()
  }, [])

  const fetchClans = async () => {
    try {
      setLoading(true)
      const data = await api.get('/api/clans')
      setClans(data.clans || [])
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
      const data = { ...formData, tag: formData.tag.toUpperCase() }
      if (editingClan) {
        await api.put(`/api/clans/${editingClan.id}`, data)
      } else {
        await api.post('/api/clans', { ...data, ownerId: user.id, members: [user.username] })
      }
      setCreateModal(false)
      setEditModal(false)
      setEditingClan(null)
      fetchClans()
    } catch (err) {
      alert('Failed to save clan: ' + err.message)
    }
  }

  const handleEdit = (clan) => {
    setEditingClan(clan)
    setFormData({
      name: clan.name,
      tag: clan.tag,
      description: clan.description || '',
      country: clan.country || '',
      discord: clan.discord || '',
      website: clan.website || '',
      banner: clan.banner || '',
      logo: clan.logo || '',
    })
    setEditModal(true)
  }

  const handleDelete = (clan) => {
    setDeleteModal({ open: true, clan })
  }

  const confirmDelete = async () => {
    if (!deleteModal.clan) return
    try {
      await api.delete(`/api/clans/${deleteModal.clan.id}`)
      setClans(prev => prev.filter(c => c.id !== deleteModal.clan.id))
      setDeleteModal({ open: false, clan: null })
    } catch (err) {
      alert('Failed to delete clan: ' + err.message)
    }
  }

  const resetForm = () => {
    setFormData({ name: '', tag: '', description: '', country: '', discord: '', website: '', banner: '', logo: '' })
    setEditingClan(null)
  }

  const filteredClans = useMemo(() => {
    return clans
      .filter(clan => {
        if (search && !clan.name.toLowerCase().includes(search.toLowerCase()) &&
            !clan.tag.toLowerCase().includes(search.toLowerCase())) return false
        if (countryFilter && clan.country !== countryFilter) return false
        return true
      })
      .sort((a, b) => {
        const aVal = a[sortBy] || 0
        const bVal = b[sortBy] || 0
        return sortOrder === 'desc' ? bVal - aVal : aVal - bVal
      })
  }, [clans, search, countryFilter, sortBy, sortOrder])

  const countries = useMemo(() => [...new Set(clans.map(c => c.country).filter(Boolean))], [clans])

  if (loading) {
    return (
      <div className="container-main section">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-dark-1">Clans</h1>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="p-0">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-5 w-3/4 mx-auto mt-4 mb-2" />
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
          <h1 className="text-3xl font-bold text-dark-1">Clans</h1>
          <p className="text-dark-400 mt-1">{filteredClans.length} clans</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user && (
            <Button onClick={() => { resetForm(); setCreateModal(true); }}>
              <Plus className="w-4 h-4 mr-2" />
              Create Clan
            </Button>
          )}
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search clans..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
                aria-label="Search clans"
              />
            </div>
            <Select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              options={[{ value: '', label: 'All Countries' }, ...countries.map(c => ({ value: c, label: c }))]}
              placeholder="Country"
            />
            <Select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); setSortOrder('desc') }}
              options={[
                { value: 'points', label: 'Points' },
                { value: 'members', label: 'Members' },
                { value: 'name', label: 'Name' },
                { value: 'createdAt', label: 'Date Created' },
              ]}
              placeholder="Sort By"
            />
            <Select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              options={[{ value: 'desc', label: 'Descending' }, { value: 'asc', label: 'Ascending' }]}
              placeholder="Order"
            />
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
          Error loading clans: {error}
          <Button variant="ghost" size="sm" className="ml-4" onClick={fetchClans}>Retry</Button>
        </div>
      )}

      {filteredClans.length === 0 ? (
        <Card className="text-center py-12">
          <Users className="mx-auto w-16 h-16 text-dark-600 mb-4" />
          <h3 className="text-lg font-medium text-dark-300 mb-2">No clans found</h3>
          <p className="text-dark-500 mb-4">Try adjusting your filters or create a new clan</p>
          {user && (
            <Button onClick={() => { resetForm(); setCreateModal(true); }}>
              <Plus className="w-4 h-4 mr-2" />
              Create Clan
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClans.map(clan => (
            <Card key={clan.id} className="card-hover p-0 overflow-hidden">
              {clan.banner && (
                <div className="h-32 w-full bg-cover bg-center" style={{ backgroundImage: `url(${clan.banner})` }} />
              )}
              <CardContent className="p-5 relative">
                {clan.logo && (
                  <div className="absolute -top-6 left-5">
                    <img src={clan.logo} alt={clan.name} className="w-12 h-12 rounded-full border-4 border-dark-900 object-cover" />
                  </div>
                )}
                <div className="pt-6">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-dark-100">{clan.name}</h3>
                      <p className="text-sm text-dark-500">[{clan.tag}]</p>
                    </div>
                    <div className="flex gap-1">
                      {clan.verified && <Badge variant="success" size="sm"><Shield className="w-3 h-3 mr-1" />Verified</Badge>}
                      {isAdmin && (
                        <>
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(clan)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(clan)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  {clan.country && (
                    <p className="text-sm text-dark-400 mb-2 flex items-center gap-1">
                      <Globe className="w-3 h-3" />
                      {clan.country}
                    </p>
                  )}
                  {clan.description && (
                    <p className="text-sm text-dark-400 mb-3 line-clamp-2">{clan.description}</p>
                  )}
                  <div className="flex flex-wrap gap-2 text-sm mb-4">
                    <Badge variant="outline">{clan.members?.length || 0} members</Badge>
                    <Badge variant="info">{formatNumber(clan.points || 0)} pts</Badge>
                  </div>
                  <Button variant="ghost" className="w-full justify-start" asChild>
                    <Link to={`/clan/${clan.id}`}>View Clan</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={createModal || editModal} onClose={() => { setCreateModal(false); setEditModal(false); resetForm(); }} title={editingClan ? 'Edit Clan' : 'Create Clan'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Clan Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            <Input label="Tag (3-5 chars)" value={formData.tag} onChange={e => setFormData({...formData, tag: e.target.value.toUpperCase()})} required maxLength={5} minLength={3} />
          </div>
          <Textarea label="Description" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Country Code" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value.toUpperCase()})} placeholder="US" maxLength={2} />
            <Input label="Discord Invite" value={formData.discord} onChange={e => setFormData({...formData, discord: e.target.value})} placeholder="https://discord.gg/..." />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Website" value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} placeholder="https://..." />
            <Input label="Banner URL" value={formData.banner} onChange={e => setFormData({...formData, banner: e.target.value})} placeholder="https://..." />
          </div>
          <Input label="Logo URL" value={formData.logo} onChange={e => setFormData({...formData, logo: e.target.value})} placeholder="https://..." />
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => { setCreateModal(false); setEditModal(false); resetForm(); }}>Cancel</Button>
            <Button type="submit">{editingClan ? 'Save Changes' : 'Create Clan'}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deleteModal.open} onClose={() => setDeleteModal({ open: false, clan: null })} title="Delete Clan" size="sm">
        <p className="text-dark-300">Are you sure you want to delete <strong>{deleteModal.clan?.name}</strong>? This cannot be undone.</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteModal({ open: false, clan: null })}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}