import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Globe, Trophy, Users, Star, Flag, Search, ChevronDown, Loader2, Plus, Edit, Trash2 } from 'lucide-react'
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

const COUNTRIES = [
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'RU', name: 'Russia', flag: '🇷🇺' },
  { code: 'CN', name: 'China', flag: '🇨🇳' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪' },
  { code: 'NO', name: 'Norway', flag: '🇳🇴' },
  { code: 'DK', name: 'Denmark', flag: '🇩🇰' },
  { code: 'FI', name: 'Finland', flag: '🇫🇮' },
  { code: 'PL', name: 'Poland', flag: '🇵🇱' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
]

export function Countries() {
  const { isAdmin } = useAuth()
  const [countryStats, setCountryStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('verifications')
  const [sortOrder, setSortOrder] = useState('desc')
  const [createModal, setCreateModal] = useState(false)
  const [editModal, setEditModal] = useState(false)
  const [editingCountry, setEditingCountry] = useState(null)
  const [formData, setFormData] = useState({ code: '', name: '', flag: '' })

  useEffect(() => {
    fetchCountryStats()
  }, [])

  const fetchCountryStats = async () => {
    try {
      setLoading(true)
      const data = await api.get('/api/countries/stats')
      setCountryStats(data.stats || {})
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
      const data = { ...formData, code: formData.code.toUpperCase() }
      if (editingCountry) {
        await api.put(`/api/countries/${editingCountry.code}`, data)
      } else {
        await api.post('/api/countries', data)
      }
      setCreateModal(false)
      setEditModal(false)
      setEditingCountry(null)
      setFormData({ code: '', name: '', flag: '' })
      fetchCountryStats()
    } catch (err) {
      alert('Failed to save country: ' + err.message)
    }
  }

  const handleEdit = (country) => {
    setEditingCountry(country)
    setFormData({ code: country.code, name: country.name, flag: country.flag })
    setEditModal(true)
  }

  const handleDelete = async (code) => {
    if (!confirm('Are you sure you want to delete this country?')) return
    try {
      await api.delete(`/api/countries/${code}`)
      fetchCountryStats()
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
  }

  const countryList = useMemo(() => {
    return COUNTRIES.map(c => ({
      ...c,
      ...countryStats[c.code],
      verifications: countryStats[c.code]?.verifications || 0,
      creators: countryStats[c.code]?.creators || 0,
      points: countryStats[c.code]?.points || 0,
      topPlayer: countryStats[c.code]?.topPlayer || null,
    })).filter(c => 
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase())
    ).sort((a, b) => {
      const aVal = a[sortBy] || 0
      const bVal = b[sortBy] || 0
      return sortOrder === 'desc' ? bVal - aVal : aVal - bVal
    })
  }, [countryStats, search, sortBy, sortOrder])

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('desc')
    }
  }

  if (loading) {
    return (
      <div className="container-main section">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-dark-1">Countries</h1>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(12)].map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-10 w-20 mb-2" />
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-6 w-16" />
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
          <h1 className="text-3xl font-bold text-dark-1">Country Leaderboards</h1>
          <p className="text-dark-400 mt-1">{countryList.filter(c => c.verifications > 0).length} active countries</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative max-w-xs w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search countries..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
              aria-label="Search countries"
            />
          </div>
          {isAdmin && (
            <Button onClick={() => { setFormData({ code: '', name: '', flag: '' }); setCreateModal(true); }}>
              <Plus className="w-4 h-4 mr-2" />
              Add Country
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
          Error loading countries: {error}
          <Button variant="ghost" size="sm" className="ml-4" onClick={fetchCountryStats}>Retry</Button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full" role="table">
          <thead>
            <tr className="border-b border-dark-800">
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Rank</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">
                <Button variant="ghost" size="sm" className="p-0 h-auto" onClick={() => toggleSort('verifications')}>
                  Country <ChevronDown className="w-4 h-4 ml-1" />
                </Button>
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">
                <Button variant="ghost" size="sm" className="p-0 h-auto" onClick={() => toggleSort('verifications')}>
                  Verifications <ChevronDown className="w-4 h-4 ml-1" />
                </Button>
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">
                <Button variant="ghost" size="sm" className="p-0 h-auto" onClick={() => toggleSort('creators')}>
                  Creators <ChevronDown className="w-4 h-4 ml-1" />
                </Button>
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">
                <Button variant="ghost" size="sm" className="p-0 h-auto" onClick={() => toggleSort('points')}>
                  Total Points <ChevronDown className="w-4 h-4 ml-1" />
                </Button>
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Top Player</th>
              {isAdmin && (
                <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Actions</th>
              )}
            </tr>
          </thead>
          <tbody>
            {countryList.map((country, index) => (
              <tr key={country.code} className="border-b border-dark-800/50 hover:bg-dark-800/50 transition-colors">
                <td className="py-3 px-4 text-sm font-medium text-dark-100">#{index + 1}</td>
                <td className="py-3 px-4">
                  <Link to={`/country/${country.code}`} className="flex items-center gap-3">
                    <span className="text-2xl">{country.flag}</span>
                    <span className="font-medium text-dark-100">{country.name}</span>
                    <Badge variant="outline" size="sm">{country.code}</Badge>
                  </Link>
                </td>
                <td className="py-3 px-4 text-sm text-dark-300">{formatNumber(country.verifications)}</td>
                <td className="py-3 px-4 text-sm text-dark-300">{formatNumber(country.creators)}</td>
                <td className="py-3 px-4 text-sm font-medium text-primary-400">{formatNumber(country.points)}</td>
                <td className="py-3 px-4 text-sm text-dark-400">
                  {country.topPlayer ? (
                    <Link to={`/profile/${country.topPlayer}`} className="hover:text-primary-400">
                      {country.topPlayer}
                    </Link>
                  ) : (
                    <span className="text-dark-600">—</span>
                  )}
                </td>
                {isAdmin && (
                  <td className="py-3 px-4">
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(country)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(country.code)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {countryList.filter(c => c.verifications === 0).length > 0 && (
        <details className="mt-8 group">
          <summary className="flex items-center gap-2 text-dark-400 hover:text-dark-200 cursor-pointer">
            <ChevronDown className="w-5 h-5 transition-transform group-open:rotate-180" />
            <span className="font-medium">Show {countryList.filter(c => c.verifications === 0).length} inactive countries</span>
          </summary>
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {countryList.filter(c => c.verifications === 0).map(country => (
              <Card key={country.code} className="p-4 opacity-50">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{country.flag}</span>
                  <div>
                    <p className="font-medium text-dark-100">{country.name}</p>
                    <p className="text-sm text-dark-500">{country.code}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </details>
      )}

      <Modal isOpen={createModal || editModal} onClose={() => { setCreateModal(false); setEditModal(false); setEditingCountry(null); setFormData({ code: '', name: '', flag: '' }); }} title={editingCountry ? 'Edit Country' : 'Add Country'} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Country Code" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value.toUpperCase()})} required placeholder="US" maxLength={2} disabled={editingCountry} />
            <Input label="Flag Emoji" value={formData.flag} onChange={e => setFormData({...formData, flag: e.target.value})} required placeholder="🇺🇸" maxLength={2} />
          </div>
          <Input label="Country Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required placeholder="United States" />
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => { setCreateModal(false); setEditModal(false); setEditingCountry(null); setFormData({ code: '', name: '', flag: '' }); }}>Cancel</Button>
            <Button type="submit">{editingCountry ? 'Save Changes' : 'Add Country'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}