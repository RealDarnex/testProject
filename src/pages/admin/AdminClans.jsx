import { useState, useEffect } from 'react'
import { Search, Plus, Edit, Trash2, Loader2, Users, Shield, Award, Globe, Eye } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Input'
import { Badge, RoleBadge } from '../../components/ui/Badge'
import { Card, CardContent } from '../../components/ui/Card'
import { Modal } from '../../components/ui/Modal'
import { LoadingSpinner, Skeleton } from '../../components/ui/LoadingSpinner'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { formatNumber, formatRelativeTime } from '../../lib/utils'

export function AdminClans() {
  const { isAdmin } = useAuth()
  const [clans, setClans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [countryFilter, setCountryFilter] = useState('')
  const [verifiedFilter, setVerifiedFilter] = useState('')
  const [editModal, setEditModal] = useState(false)
  const [deleteModal, setDeleteModal] = useState({ open: false, clan: null })
  const [editingClan, setEditingClan] = useState(null)
  const [formData, setFormData] = useState({})

  useEffect(() => {
    fetchClans()
  }, [])

  const fetchClans = async () => {
    try {
      setLoading(true)
      const data = await api.get('/admin/clans')
      setClans(data.clans || [])
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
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
      verified: clan.verified || false,
    })
    setEditModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!editingClan) return
    try {
      await api.put(`/admin/clans/${editingClan.id}`, formData)
      setEditModal(false)
      fetchClans()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    }
  }

  const handleDelete = (clan) => {
    setDeleteModal({ open: true, clan })
  }

  const confirmDelete = async () => {
    if (!deleteModal.clan) return
    try {
      await api.delete(`/admin/clans/${deleteModal.clan.id}`)
      setClans(prev => prev.filter(c => c.id !== deleteModal.clan.id))
      setDeleteModal({ open: false, clan: null })
    } catch (err) {
      alert('Failed to delete clan: ' + err.message)
    }
  }

  const handleVerify = async (clan) => {
    try {
      await api.patch(`/admin/clans/${clan.id}`, { verified: !clan.verified })
      fetchClans()
    } catch (err) {
      alert('Failed to update verification: ' + err.message)
    }
  }

  const countries = [...new Set(clans.map(c => c.country).filter(Boolean))]

  const filteredClans = clans
    .filter(clan => {
      if (search && !clan.name.toLowerCase().includes(search.toLowerCase()) &&
          !clan.tag.toLowerCase().includes(search.toLowerCase())) return false
      if (countryFilter && clan.country !== countryFilter) return false
      if (verifiedFilter && (verifiedFilter === 'verified' ? !clan.verified : clan.verified)) return false
      return true
    })
    .sort((a, b) => (b.points || 0) - (a.points || 0))

  return (
    <div className="container-main section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark-1">Clan Management</h1>
          <p className="text-dark-400 mt-1">{filteredClans.length} clans</p>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid sm:grid-cols-4 gap-4">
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
              value={verifiedFilter}
              onChange={(e) => setVerifiedFilter(e.target.value)}
              options={[
                { value: '', label: 'All' },
                { value: 'verified', label: 'Verified Only' },
                { value: 'unverified', label: 'Unverified Only' },
              ]}
              placeholder="Verification"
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

      <div className="overflow-x-auto">
        <table className="w-full" role="table">
          <thead>
            <tr className="border-b border-dark-800">
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Clan</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Tag</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Country</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Members</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Points</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Verified</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Owner</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredClans.map(clan => (
              <tr key={clan.id} className="border-b border-dark-800/50 hover:bg-dark-800/50">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    {clan.logo && <img src={clan.logo} alt={clan.name} className="w-8 h-8 rounded-full object-cover" />}
                    <div>
                      <p className="font-medium text-dark-1">{clan.name}</p>
                      <p className="text-xs text-dark-500">ID: {clan.id}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <span className="font-mono text-dark-300 bg-dark-800 px-2 py-0.5 rounded">[{clan.tag}]</span>
                </td>
                <td className="py-3 px-4 text-sm text-dark-400">{clan.country || '—'}</td>
                <td className="py-3 px-4 text-sm text-dark-300">{clan.members?.length || 0}</td>
                <td className="py-3 px-4 text-sm font-medium text-primary-400">{formatNumber(clan.points || 0)}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <Badge variant={clan.verified ? 'success' : 'outline'} size="sm" onClick={() => handleVerify(clan)} className="cursor-pointer">
                      {clan.verified ? (
                        <>
                          <Shield className="w-3 h-3 mr-1" />
                          Verified
                        </>
                      ) : (
                        <>
                          <Shield className="w-3 h-3 mr-1" />
                          Unverified
                        </>
                      )}
                    </Badge>
                  </div>
                </td>
                <td className="py-3 px-4 text-sm text-dark-400">{clan.ownerName || 'Unknown'}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(clan)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(clan)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredClans.length === 0 && (
        <div className="text-center py-12">
          <Users className="mx-auto w-16 h-16 text-dark-600 mb-4" />
          <p className="text-dark-500">No clans found</p>
        </div>
      )}

      <Modal isOpen={editModal} onClose={() => { setEditModal(false); setEditingClan(null); }} title="Edit Clan" size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Clan Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required disabled />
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
          <div className="flex items-center gap-2">
            <input type="checkbox" id="verified" checked={formData.verified} onChange={e => setFormData({...formData, verified: e.target.checked})} className="w-4 h-4 rounded border-dark-600 text-primary-500 focus:ring-primary-500" />
            <label htmlFor="verified" className="text-sm text-dark-300">Verified Clan</label>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => { setEditModal(false); setEditingClan(null); }}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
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