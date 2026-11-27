import { useState, useEffect } from 'react'
import { Search, Edit, Trash2, Loader2, Eye, Flag, Package, Trophy, ArrowUp, ArrowDown } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Input'
import { Badge, DifficultyBadge, StatusBadge } from '../../components/ui/Badge'
import { Card, CardContent } from '../../components/ui/Card'
import { Modal } from '../../components/ui/Modal'
import { LoadingSpinner, Skeleton } from '../../components/ui/LoadingSpinner'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { formatDate, formatRelativeTime } from '../../lib/utils'

const DIFFICULTIES = ['easy', 'medium', 'hard', 'extreme', 'insane', 'impossible']
const STATUSES = ['pending', 'listed', 'unlisted']

export function AdminLevels() {
  const { isAdmin } = useAuth()
  const [levels, setLevels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [packFilter, setPackFilter] = useState('')
  const [packs, setPacks] = useState([])
  const [sortBy, setSortBy] = useState('rank')
  const [sortOrder, setSortOrder] = useState('asc')
  const [editModal, setEditModal] = useState(false)
  const [deleteModal, setDeleteModal] = useState({ open: false, level: null })
  const [editingLevel, setEditingLevel] = useState(null)
  const [formData, setFormData] = useState({})

  useEffect(() => {
    fetchLevels()
    fetchPacks()
  }, [])

  const fetchLevels = async () => {
    try {
      setLoading(true)
      const data = await api.get('/admin/levels')
      setLevels(data.levels || [])
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchPacks = async () => {
    try {
      const data = await api.get('/api/packs')
      setPacks(data.packs || [])
    } catch (err) {
      console.warn('Failed to fetch packs:', err)
    }
  }

  const handleEdit = (level) => {
    setEditingLevel(level)
    setFormData({
      name: level.name,
      creator: level.creator,
      difficulty: level.difficulty || 'medium',
      description: level.description || '',
      pack: level.pack || '',
      country: level.country || '',
      tags: level.tags?.join(', ') || '',
      points: level.points || '',
      thumbnail: level.thumbnail || '',
      video: level.video || '',
      verificationLink: level.verificationLink || '',
      rawFootage: level.rawFootage || '',
      status: level.status || 'pending',
      rank: level.rank || '',
      verifier: level.verifier || '',
    })
    setEditModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!editingLevel) return
    try {
      const data = {
        ...formData,
        tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
        points: parseInt(formData.points) || 0,
        rank: parseInt(formData.rank) || null,
      }
      await api.put(`/admin/levels/${editingLevel.id}`, data)
      setEditModal(false)
      fetchLevels()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    }
  }

  const handleDelete = (level) => {
    setDeleteModal({ open: true, level })
  }

  const confirmDelete = async () => {
    if (!deleteModal.level) return
    try {
      await api.delete(`/admin/levels/${deleteModal.level.id}`)
      setLevels(prev => prev.filter(l => l.id !== deleteModal.level.id))
      setDeleteModal({ open: false, level: null })
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
  }

  const handleStatusChange = async (level, newStatus) => {
    try {
      await api.patch(`/admin/levels/${level.id}`, { status: newStatus })
      fetchLevels()
    } catch (err) {
      alert('Failed to update status: ' + err.message)
    }
  }

  const handleRankChange = async (level, direction) => {
    const newRank = direction === 'up' ? (level.rank || 999999) - 1 : (level.rank || 999999) + 1
    try {
      await api.patch(`/admin/levels/${level.id}`, { rank: newRank })
      fetchLevels()
    } catch (err) {
      alert('Failed to change rank: ' + err.message)
    }
  }

  const filteredLevels = levels
    .filter(level => {
      if (search && !level.name.toLowerCase().includes(search.toLowerCase()) &&
          !level.creator.toLowerCase().includes(search.toLowerCase())) return false
      if (difficultyFilter && level.difficulty !== difficultyFilter) return false
      if (statusFilter && level.status !== statusFilter) return false
      if (packFilter && level.pack !== packFilter) return false
      return true
    })
    .sort((a, b) => {
      let aVal = a[sortBy]
      let bVal = b[sortBy]
      if (sortBy === 'rank') {
        aVal = aVal || 999999
        bVal = bVal || 999999
      }
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase()
        bVal = bVal.toLowerCase()
      }
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1
      return 0
    })

  return (
    <div className="container-main section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark-1">Level Management</h1>
          <p className="text-dark-400 mt-1">{filteredLevels.length} levels</p>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search levels..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
                aria-label="Search levels"
              />
            </div>
            <Select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              options={[{ value: '', label: 'All Difficulties' }, ...DIFFICULTIES.map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))]}
              placeholder="Difficulty"
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[{ value: '', label: 'All Statuses' }, ...STATUSES.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))]}
              placeholder="Status"
            />
            <Select
              value={packFilter}
              onChange={(e) => setPackFilter(e.target.value)}
              options={[{ value: '', label: 'All Packs' }, ...packs.map(p => ({ value: p.id, label: p.displayName || p.name }))]}
              placeholder="Pack"
            />
            <Select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); setSortOrder('asc') }}
              options={[
                { value: 'rank', label: 'Rank' },
                { value: 'name', label: 'Name' },
                { value: 'difficulty', label: 'Difficulty' },
                { value: 'points', label: 'Points' },
                { value: 'createdAt', label: 'Date Added' },
              ]}
              placeholder="Sort By"
            />
            <Select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              options={[{ value: 'asc', label: 'Ascending' }, { value: 'desc', label: 'Descending' }]}
              placeholder="Order"
            />
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
          Error loading levels: {error}
          <Button variant="ghost" size="sm" className="ml-4" onClick={fetchLevels}>Retry</Button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full" role="table">
          <thead>
            <tr className="border-b border-dark-800">
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500 w-16">Rank</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Level</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Difficulty</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Status</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Points</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Pack</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Country</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Verifier</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500 w-32">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredLevels.map((level, index) => (
              <tr key={level.id} className="border-b border-dark-800/50 hover:bg-dark-800/50">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1">
                    {level.rank ? (
                      <span className="font-mono font-bold text-primary-400">#{level.rank}</span>
                    ) : (
                      <span className="text-dark-500 font-mono">Unranked</span>
                    )}
                    {level.rank && (
                      <>
                        <Button variant="ghost" size="sm" className="p-1" onClick={() => handleRankChange(level, 'up')} disabled={level.rank === 1}>
                          <ArrowUp className="w-3 h-3" />
                        </Button>
                        <Button variant="ghost" size="sm" className="p-1" onClick={() => handleRankChange(level, 'down')}>
                          <ArrowDown className="w-3 h-3" />
                        </Button>
                      </>
                    )}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div>
                    <p className="font-medium text-dark-1 truncate max-w-xs">{level.name}</p>
                    <p className="text-sm text-dark-500">by {level.creator} • ID: {level.id}</p>
                  </div>
                </td>
                <td className="py-3 px-4"><DifficultyBadge difficulty={level.difficulty} size="sm" /></td>
                <td className="py-3 px-4">
                  <Select
                    value={level.status}
                    onChange={(e) => handleStatusChange(level, e.target.value)}
                    options={STATUSES.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))}
                    className="w-28 py-1.5 text-xs"
                  />
                </td>
                <td className="py-3 px-4 text-sm font-medium text-primary-400">{level.points || 0}</td>
                <td className="py-3 px-4 text-sm text-dark-400">{level.pack || '—'}</td>
                <td className="py-3 px-4 text-sm text-dark-400">{level.country || '—'}</td>
                <td className="py-3 px-4 text-sm text-dark-400">{level.verifier || '—'}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(level)} title="Edit">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(level)} title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredLevels.length === 0 && (
        <div className="text-center py-12">
          <Trophy className="mx-auto w-16 h-16 text-dark-600 mb-4" />
          <p className="text-dark-500">No levels found</p>
        </div>
      )}

      <Modal isOpen={editModal} onClose={() => { setEditModal(false); setEditingLevel(null); }} title="Edit Level" size="xl">
        <form onSubmit={handleSave} className="space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Level Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            <Input label="Creator" value={formData.creator} onChange={e => setFormData({...formData, creator: e.target.value})} required />
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <Select label="Difficulty" value={formData.difficulty} onChange={e => setFormData({...formData, difficulty: e.target.value})} options={DIFFICULTIES.map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))} />
            <Select label="Status" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} options={STATUSES.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))} />
            <Input label="Rank" type="number" value={formData.rank} onChange={e => setFormData({...formData, rank: e.target.value})} min={1} placeholder="Auto" />
          </div>
          <Textarea label="Description" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={4} />
          <div className="grid sm:grid-cols-3 gap-4">
            <Input label="Pack" value={formData.pack} onChange={e => setFormData({...formData, pack: e.target.value})} />
            <Input label="Country" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value.toUpperCase()})} placeholder="US" maxLength={2} />
            <Input label="Verifier" value={formData.verifier} onChange={e => setFormData({...formData, verifier: e.target.value})} />
          </div>
          <Input label="Tags (comma separated)" value={formData.tags} onChange={e => setFormData({...formData, tags: e.target.value})} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Points" type="number" value={formData.points} onChange={e => setFormData({...formData, points: e.target.value})} min={0} />
            <Input label="Thumbnail URL" value={formData.thumbnail} onChange={e => setFormData({...formData, thumbnail: e.target.value})} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Gameplay Video URL" value={formData.video} onChange={e => setFormData({...formData, video: e.target.value})} />
            <Input label="Verification Link" value={formData.verificationLink} onChange={e => setFormData({...formData, verificationLink: e.target.value})} />
          </div>
          <Input label="Raw Footage URL" value={formData.rawFootage} onChange={e => setFormData({...formData, rawFootage: e.target.value})} />
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => { setEditModal(false); setEditingLevel(null); }}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deleteModal.open} onClose={() => setDeleteModal({ open: false, level: null })} title="Delete Level" size="sm">
        <p className="text-dark-300">Are you sure you want to delete <strong>{deleteModal.level?.name}</strong>? This cannot be undone.</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteModal({ open: false, level: null })}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}