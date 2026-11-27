import { useState, useEffect } from 'react'
import { Search, Edit, Trash2, Loader2, CheckCircle, XCircle, AlertCircle, Eye, FileText, Youtube, Video, ExternalLink } from 'lucide-react'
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

const STATUSES = ['pending', 'listed', 'unlisted', 'rejected']

export function AdminSubmissions() {
  const { isStaff } = useAuth()
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [detailModal, setDetailModal] = useState({ open: false, submission: null })
  const [actionLoading, setActionLoading] = useState(null)

  useEffect(() => {
    fetchSubmissions()
  }, [])

  const fetchSubmissions = async () => {
    try {
      setLoading(true)
      const data = await api.get('/admin/submissions')
      setSubmissions(data.submissions || [])
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (submissionId, action) => {
    setActionLoading(submissionId)
    try {
      await api.post(`/admin/submissions/${submissionId}/${action}`)
      fetchSubmissions()
      if (detailModal.submission?.id === submissionId) {
        setDetailModal({ open: false, submission: null })
      }
    } catch (err) {
      alert('Failed to ' + action + ': ' + err.message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (submissionId) => {
    if (!confirm('Delete this submission?')) return
    try {
      await api.delete(`/admin/submissions/${submissionId}`)
      fetchSubmissions()
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
  }

  const filteredSubmissions = submissions
    .filter(s => {
      if (search && !s.name.toLowerCase().includes(search.toLowerCase()) &&
          !s.creator.toLowerCase().includes(search.toLowerCase()) &&
          !s.submittedByName?.toLowerCase().includes(search.toLowerCase())) return false
      if (statusFilter && s.status !== statusFilter) return false
      return true
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  return (
    <div className="container-main section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark-1">Submission Review</h1>
          <p className="text-dark-400 mt-1">{filteredSubmissions.length} submissions</p>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search submissions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
                aria-label="Search submissions"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[{ value: '', label: 'All Statuses' }, ...STATUSES.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))]}
              placeholder="Status"
            />
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
          Error loading submissions: {error}
          <Button variant="ghost" size="sm" className="ml-4" onClick={fetchSubmissions}>Retry</Button>
        </div>
      )}

      <div className="space-y-4">
        {filteredSubmissions.map(submission => (
          <Card key={submission.id} className="card-hover">
            <CardContent className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div>
                      <h3 className="font-semibold text-dark-1 truncate">{submission.name}</h3>
                      <p className="text-sm text-dark-500">by {submission.creator} • Submitted by {submission.submittedByName || 'Unknown'}</p>
                    </div>
                    <StatusBadge status={submission.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-dark-400">
                    <span>Difficulty: <span className="font-medium text-dark-300">{submission.difficulty}</span></span>
                    <span>Points: <span className="font-medium text-primary-400">{submission.points || 0}</span></span>
                    {submission.pack && <span>Pack: <span className="font-medium">{submission.pack}</span></span>}
                    {submission.country && <span>Country: <span className="font-medium">{submission.country}</span></span>}
                    <span>{formatRelativeTime(submission.createdAt)}</span>
                  </div>
                  {submission.description && (
                    <p className="mt-2 text-sm text-dark-400 line-clamp-2">{submission.description}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:ml-4">
                  <Button variant="ghost" size="sm" onClick={() => setDetailModal({ open: true, submission })}>
                    <Eye className="w-4 h-4 mr-1" />
                    View
                  </Button>
                  {submission.status === 'pending' && (
                    <>
                      <Button size="sm" variant="success" onClick={() => handleAction(submission.id, 'approve')} loading={actionLoading === submission.id}>
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Approve
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => handleAction(submission.id, 'reject')} loading={actionLoading === submission.id}>
                        <XCircle className="w-3 h-3 mr-1" />
                        Reject
                      </Button>
                    </>
                  )}
                  {submission.status === 'listed' && (
                    <Button size="sm" variant="secondary" onClick={() => handleAction(submission.id, 'unlist')} loading={actionLoading === submission.id}>
                      Unlist
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(submission.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-dark-800 flex flex-wrap gap-3">
                {submission.video && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={submission.video} target="_blank" rel="noopener noreferrer">
                      <Youtube className="w-3 h-3 mr-1" />
                      Video
                    </Link>
                  </Button>
                )}
                {submission.verificationLink && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={submission.verificationLink} target="_blank" rel="noopener noreferrer">
                      <Video className="w-3 h-3 mr-1" />
                      Verification
                    </Link>
                  </Button>
                )}
                {submission.rawFootage && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={submission.rawFootage} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-3 h-3 mr-1" />
                      Raw Footage
                    </Link>
                  </Button>
                )}
                {submission.thumbnail && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={submission.thumbnail} target="_blank" rel="noopener noreferrer">
                      <FileText className="w-3 h-3 mr-1" />
                      Thumbnail
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredSubmissions.length === 0 && (
        <div className="text-center py-12">
          <p className="text-dark-500">No submissions found</p>
        </div>
      )}

      <Modal isOpen={detailModal.open} onClose={() => setDetailModal({ open: false, submission: null })} title="Submission Details" size="xl">
        {detailModal.submission && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><span className="text-dark-500">Name:</span> <span className="ml-2 font-medium">{detailModal.submission.name}</span></div>
              <div><span className="text-dark-500">Creator:</span> <span className="ml-2 font-medium">{detailModal.submission.creator}</span></div>
              <div><span className="text-dark-500">Difficulty:</span> <span className="ml-2 font-medium"><Badge variant="primary">{detailModal.submission.difficulty}</Badge></span></div>
              <div><span className="text-dark-500">Points:</span> <span className="ml-2 font-medium text-primary-400">{detailModal.submission.points || 0}</span></div>
              <div><span className="text-dark-500">Pack:</span> <span className="ml-2 font-medium">{detailModal.submission.pack || 'None'}</span></div>
              <div><span className="text-dark-500">Country:</span> <span className="ml-2 font-medium">{detailModal.submission.country || 'None'}</span></div>
              <div><span className="text-dark-500">Submitted by:</span> <span className="ml-2 font-medium">{detailModal.submission.submittedByName}</span></div>
              <div><span className="text-dark-500">Status:</span> <span className="ml-2"><StatusBadge status={detailModal.submission.status} /></span></div>
              <div className="sm:col-span-2"><span className="text-dark-500">Submitted:</span> <span className="ml-2">{formatDate(detailModal.submission.createdAt)}</span></div>
            </div>

            {detailModal.submission.description && (
              <div>
                <h4 className="font-medium text-dark-1 mb-2">Description</h4>
                <p className="text-dark-300 whitespace-pre-wrap">{detailModal.submission.description}</p>
              </div>
            )}

            {detailModal.submission.tags?.length && (
              <div>
                <h4 className="font-medium text-dark-1 mb-2">Tags</h4>
                <div className="flex flex-wrap gap-2">
                  {detailModal.submission.tags.map(tag => <Badge key={tag} variant="outline">{tag}</Badge>)}
                </div>
              </div>
            )}

            <div>
              <h4 className="font-medium text-dark-1 mb-2">Media Links</h4>
              <div className="flex flex-wrap gap-3">
                {detailModal.submission.thumbnail && <Button variant="outline" size="sm" asChild><Link to={detailModal.submission.thumbnail} target="_blank" rel="noopener noreferrer"><FileText className="w-3 h-3 mr-1" />Thumbnail</Link></Button>}
                {detailModal.submission.video && <Button variant="outline" size="sm" asChild><Link to={detailModal.submission.video} target="_blank" rel="noopener noreferrer"><Youtube className="w-3 h-3 mr-1" />Video</Link></Button>}
                {detailModal.submission.verificationLink && <Button variant="outline" size="sm" asChild><Link to={detailModal.submission.verificationLink} target="_blank" rel="noopener noreferrer"><Video className="w-3 h-3 mr-1" />Verification</Link></Button>}
                {detailModal.submission.rawFootage && <Button variant="outline" size="sm" asChild><Link to={detailModal.submission.rawFootage} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-3 h-3 mr-1" />Raw Footage</Link></Button>}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}