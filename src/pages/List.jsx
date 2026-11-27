import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Search, Filter, ChevronDown, Trophy, Star, Flag, Users } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Input'
import { Badge, DifficultyBadge, StatusBadge } from '../components/ui/Badge'
import { Card, LevelCard } from '../components/ui/Card'
import { LoadingSpinner, Skeleton } from '../components/ui/LoadingSpinner'
import { Modal, ConfirmDialog } from '../components/ui/Modal'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { formatNumber, formatRelativeTime } from '../lib/utils'

const DIFFICULTIES = ['easy', 'medium', 'hard', 'extreme', 'insane', 'impossible']
const SORT_OPTIONS = [
  { value: 'rank', label: 'Rank' },
  { value: 'name', label: 'Name' },
  { value: 'difficulty', label: 'Difficulty' },
  { value: 'points', label: 'Points' },
  { value: 'createdAt', label: 'Date Added' },
]

export function List() {
  const { isStaff } = useAuth()
  const [levels, setLevels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('listed')
  const [sortBy, setSortBy] = useState('rank')
  const [sortOrder, setSortOrder] = useState('asc')
  const [packs, setPacks] = useState([])
  const [packFilter, setPackFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [deleteModal, setDeleteModal] = useState({ open: false, level: null })

  useEffect(() => {
    fetchLevels()
    fetchPacks()
  }, [])

  const fetchLevels = async () => {
    try {
      setLoading(true)
      const data = await api.get('/api/levels')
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

  const handleDelete = async (level) => {
    setDeleteModal({ open: true, level })
  }

  const confirmDelete = async () => {
    if (!deleteModal.level) return
    try {
      await api.delete(`/api/levels/${deleteModal.level.id}`)
      setLevels(prev => prev.filter(l => l.id !== deleteModal.level.id))
      setDeleteModal({ open: false, level: null })
    } catch (err) {
      alert('Failed to delete level: ' + err.message)
    }
  }

  const filteredLevels = useMemo(() => {
    return levels
      .filter(level => {
        if (search && !level.name.toLowerCase().includes(search.toLowerCase()) &&
            !level.creator.toLowerCase().includes(search.toLowerCase())) {
          return false
        }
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
  }, [levels, search, difficultyFilter, statusFilter, packFilter, sortBy, sortOrder])

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('asc')
    }
  }

  if (loading) {
    return (
      <div className="container-main section">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="p-0">
              <Skeleton className="aspect-video" />
              <div className="p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <div className="flex gap-2">
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="h-6 w-24" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="container-main section">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-dark-1">Challenge List</h1>
            <p className="text-dark-400 mt-1">{filteredLevels.length} levels</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative max-w-xs w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search levels, creators..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
                aria-label="Search levels"
              />
            </div>
            <Button variant="secondary" onClick={() => setShowFilters(!showFilters)}>
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </Button>
          </div>
        </div>

        {showFilters && (
          <Card className="mb-6 animate-in">
            <CardContent className="p-4 sm:p-6">
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <Select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value)}
                  options={[{ value: '', label: 'All Difficulties' }, ...DIFFICULTIES.map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))]}
                  placeholder="Difficulty"
                />
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  options={[
                    { value: 'listed', label: 'Listed' },
                    { value: 'unlisted', label: 'Unlisted' },
                    { value: 'pending', label: 'Pending' },
                  ]}
                  placeholder="Status"
                />
                <Select
                  value={packFilter}
                  onChange={(e) => setPackFilter(e.target.value)}
                  options={[{ value: '', label: 'All Packs' }, ...packs.map(p => ({ value: p.id, label: p.name }))]}
                  placeholder="Pack"
                />
                <Select
                  value={sortBy}
                  onChange={(e) => { setSortBy(e.target.value); setSortOrder('asc') }}
                  options={SORT_OPTIONS}
                  placeholder="Sort By"
                />
                <Select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  options={[{ value: 'asc', label: 'Ascending' }, { value: 'desc', label: 'Descending' }]}
                  placeholder="Order"
                />
              </div>
              {(difficultyFilter || statusFilter !== 'listed' || packFilter) && (
                <Button variant="ghost" size="sm" className="mt-4" onClick={() => {
                  setDifficultyFilter('')
                  setStatusFilter('listed')
                  setPackFilter('')
                }}>
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
            Error loading levels: {error}
            <Button variant="ghost" size="sm" className="ml-4" onClick={fetchLevels}>Retry</Button>
          </div>
        )}

        {filteredLevels.length === 0 ? (
          <Card className="text-center py-12">
            <Trophy className="mx-auto w-16 h-16 text-dark-600 mb-4" />
            <h3 className="text-lg font-medium text-dark-300 mb-2">No levels found</h3>
            <p className="text-dark-500 mb-4">Try adjusting your filters or search term</p>
            <Button asChild><Link to="/submit">Submit a Level</Link></Button>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredLevels.map((level, index) => (
              <LevelCard
                key={level.id}
                level={level}
                showRank={sortBy === 'rank' && sortOrder === 'asc'}
              />
            ))}
          </div>
        )}

        {filteredLevels.length > 0 && (
          <div className="mt-8 text-center text-dark-500 text-sm">
            Showing {filteredLevels.length} of {levels.length} levels
          </div>
        )}
      </div>

      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, level: null })}
        title="Delete Level"
        size="sm"
      >
        <p className="text-dark-300">
          Are you sure you want to delete <strong>{deleteModal.level?.name}</strong>?
          This action cannot be undone.
        </p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteModal({ open: false, level: null })}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  )
}