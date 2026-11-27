import { useState, useEffect } from 'react'
import { Search, Edit, Trash2, Loader2, CheckCircle, XCircle, AlertCircle, Eye, Video, ExternalLink, FileText, Youtube, Flag, User, Calendar } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Input'
import { Badge, StatusBadge } from '../../components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card'
import { Modal } from '../../components/ui/Modal'
import { LoadingSpinner, Skeleton } from '../../components/ui/LoadingSpinner'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { formatDate, formatRelativeTime, truncate } from '../../lib/utils'

const STATUSES = ['pending', 'verified', 'rejected', 'disputed']

export function AdminVerifications() {
  const { isStaff } = useAuth()
  const [verifications, setVerifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [detailModal, setDetailModal] = useState({ open: false, verification: null })
  const [actionLoading, setActionLoading] = useState(null)
  const [levels, setLevels] = useState([])
  const [placeRank, setPlaceRank] = useState('')

  useEffect(() => {
    fetchVerifications()
    fetchLevels()
  }, [])

  const fetchVerifications = async () => {
    try {
      setLoading(true)
      const data = await api.get('/admin/verifications')
      setVerifications(data.verifications || [])
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchLevels = async () => {
    try {
      const data = await api.get('/api/levels')
      setLevels(data.levels || [])
    } catch (err) {
      console.warn('Failed to fetch levels:', err)
    }
  }

  const handleAction = async (verificationId, action) => {
    setActionLoading(verificationId)
    try {
      await api.post(`/admin/verifications/${verificationId}/${action}`)
      fetchVerifications()
      if (detailModal.verification?.id === verificationId) {
        setDetailModal({ open: false, verification: null })
      }
    } catch (err) {
      alert('Failed to ' + action + ': ' + err.message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (verificationId) => {
    if (!confirm('Delete this verification?')) return
    try {
      await api.delete(`/admin/verifications/${verificationId}`)
      fetchVerifications()
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
  }

  const handleAutoPlace = async (verification, rank) => {
    if (!rank || rank < 1) return alert('Please enter a valid rank')
    setActionLoading(verification.id)
    try {
      await api.post(`/admin/verifications/${verification.id}/place`, { rank: parseInt(rank) })
      fetchVerifications()
      if (detailModal.verification?.id === verification.id) {
        setDetailModal({ open: false, verification: null })
      }
    } catch (err) {
      alert('Failed to place level: ' + err.message)
    } finally {
      setActionLoading(null)
    }
  }

  const filteredVerifications = verifications
    .filter(v => {
      if (search && !v.verifierName?.toLowerCase().includes(search.toLowerCase()) &&
          !v.levelName?.toLowerCase().includes(search.toLowerCase())) return false
      if (statusFilter && v.status !== statusFilter) return false
      if (levelFilter && v.levelId !== levelFilter) return false
      return true
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  return (
    <div className="container-main section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark-1">Verification Review</h1>
          <p className="text-dark-400 mt-1">{filteredVerifications.length} verifications</p>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid sm:grid-cols-4 gap-4">
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search verifications..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
                aria-label="Search verifications"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[{ value: '', label: 'All Statuses' }, ...STATUSES.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))]}
              placeholder="Status"
            />
            <Select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              options={[{ value: '', label: 'All Levels' }, ...levels.map(l => ({ value: l.id, label: l.name }))]}
              placeholder="Level"
            />
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
          Error loading verifications: {error}
          <Button variant="ghost" size="sm" className="ml-4" onClick={fetchVerifications}>Retry</Button>
        </div>
      )}

      <div className="space-y-4">
        {filteredVerifications.map(verification => (
          <Card key={verification.id} className="card-hover">
            <CardContent className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div>
                      <h3 className="font-semibold text-dark-1">{verification.levelName || 'Unknown Level'}</h3>
                      <p className="text-sm text-dark-500">Verified by {verification.verifierName || 'Unknown'}</p>
                    </div>
                    <StatusBadge status={verification.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-dark-400">
                    <span>{formatRelativeTime(verification.createdAt)}</span>
                    {verification.rank && <span>Placed at: <span className="font-medium text-primary-400">#{verification.rank}</span></span>}
                  </div>
                  {verification.notes && (
                    <p className="mt-2 text-sm text-dark-400 line-clamp-2">{verification.notes}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:ml-4">
                  <Button variant="ghost" size="sm" onClick={() => setDetailModal({ open: true, verification })}>
                    <Eye className="w-4 h-4 mr-1" />
                    View
                  </Button>
                  {verification.status === 'pending' && (
                    <>
                      <Button size="sm" variant="success" onClick={() => handleAction(verification.id, 'approve')} loading={actionLoading === verification.id}>
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Accept
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => handleAction(verification.id, 'reject')} loading={actionLoading === verification.id}>
                        <XCircle className="w-3 h-3 mr-1" />
                        Reject
                      </Button>
                    </>
                  )}
                  {verification.status === 'verified' && (
                    <Button size="sm" variant="secondary" onClick={() => handleAction(verification.id, 'unverify')} loading={actionLoading === verification.id}>
                      Unverify
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(verification.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-dark-800 flex flex-wrap gap-3">
                {verification.videoLink && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={verification.videoLink} target="_blank" rel="noopener noreferrer">
                      <Video className="w-3 h-3 mr-1" />
                      Video
                    </Link>
                  </Button>
                )}
                {verification.rawFootageLink && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={verification.rawFootageLink} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-3 h-3 mr-1" />
                      Raw Footage
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredVerifications.length === 0 && (
        <div className="text-center py-12">
          <p className="text-dark-500">No verifications found</p>
        </div>
      )}

      <Modal isOpen={detailModal.open} onClose={() => setDetailModal({ open: false, verification: null })} title="Verification Details" size="xl">
        {detailModal.verification && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><span className="text-dark-500">Level:</span> <span className="ml-2 font-medium">{detailModal.verification.levelName || 'Unknown'}</span></div>
              <div><span className="text-dark-500">Verifier:</span> <span className="ml-2 font-medium">{detailModal.verification.verifierName || 'Unknown'}</span></div>
              <div><span className="text-dark-500">Status:</span> <span className="ml-2"><StatusBadge status={detailModal.verification.status} /></span></div>
              <div><span className="text-dark-500">Rank:</span> <span className="ml-2 font-medium text-primary-400">{detailModal.verification.rank ? '#' + detailModal.verification.rank : 'Not placed'}</span></div>
              <div className="sm:col-span-2"><span className="text-dark-500">Submitted:</span> <span className="ml-2">{formatDate(detailModal.verification.createdAt)}</span></div>
              {detailModal.verification.reviewedAt && (
                <div className="sm:col-span-2"><span className="text-dark-500">Reviewed:</span> <span className="ml-2">{formatDate(detailModal.verification.reviewedAt)}</span></div>
              )}
              {detailModal.verification.reviewedBy && (
                <div className="sm:col-span-2"><span className="text-dark-500">Reviewed by:</span> <span className="ml-2">{detailModal.verification.reviewedBy}</span></div>
              )}
            </div>

            {detailModal.verification.notes && (
              <div>
                <h4 className="font-medium text-dark-1 mb-2">Notes</h4>
                <p className="text-dark-300 whitespace-pre-wrap">{detailModal.verification.notes}</p>
              </div>
            )}

            <div>
              <h4 className="font-medium text-dark-1 mb-2">Media Links</h4>
              <div className="flex flex-wrap gap-3">
                {detailModal.verification.videoLink && <Button variant="outline" size="sm" asChild><Link to={detailModal.verification.videoLink} target="_blank" rel="noopener noreferrer"><Video className="w-3 h-3 mr-1" />Video</Link></Button>}
                {detailModal.verification.rawFootageLink && <Button variant="outline" size="sm" asChild><Link to={detailModal.verification.rawFootageLink} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-3 h-3 mr-1" />Raw Footage</Link></Button>}
              </div>
            </div>

            {detailModal.verification.status === 'verified' && (
              <div className="p-4 bg-primary-500/10 border border-primary-500/30 rounded-lg">
                <h4 className="font-medium text-primary-300 mb-3">Auto-Place Level</h4>
                <p className="text-sm text-dark-400 mb-3">Enter the rank position to place this level on the list. Other levels will be shifted accordingly.</p>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    value={placeRank}
                    onChange={e => setPlaceRank(e.target.value)}
                    min={1}
                    placeholder="e.g., 1"
                    className="input w-24"
                  />
                  <Button size="sm" onClick={() => handleAutoPlace(detailModal.verification, placeRank)}>Place at Rank</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}