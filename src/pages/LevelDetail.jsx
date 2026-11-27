import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit, Trash2, Star, Flag, Users, Clock, Link as LinkIcon, Youtube, Video, CheckCircle, XCircle, AlertCircle, Loader2, ExternalLink } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Badge, DifficultyBadge, StatusBadge, RoleBadge } from '../components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Input, Textarea, Select } from '../components/ui/Input'
import { LoadingSpinner, Skeleton } from '../components/ui/LoadingSpinner'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { formatDate, formatRelativeTime, truncate } from '../lib/utils'

export function LevelDetail() {
  const { id } = useParams()
  const { user, isStaff, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [level, setLevel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editModal, setEditModal] = useState(false)
  const [deleteModal, setDeleteModal] = useState(false)
  const [verifications, setVerifications] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    creator: '',
    difficulty: 'medium',
    description: '',
    pack: '',
    country: '',
    tags: '',
    points: '',
    thumbnail: '',
    video: '',
    verificationLink: '',
    rawFootage: '',
    status: 'pending',
  })

  useEffect(() => {
    fetchLevel()
    fetchVerifications()
  }, [id])

  const fetchLevel = async () => {
    try {
      setLoading(true)
      const data = await api.get(`/api/levels/${id}`)
      setLevel(data.level)
      if (data.level) {
        setFormData({
          name: data.level.name || '',
          creator: data.level.creator || '',
          difficulty: data.level.difficulty || 'medium',
          description: data.level.description || '',
          pack: data.level.pack || '',
          country: data.level.country || '',
          tags: data.level.tags?.join(', ') || '',
          points: data.level.points || '',
          thumbnail: data.level.thumbnail || '',
          video: data.level.video || '',
          verificationLink: data.level.verificationLink || '',
          rawFootage: data.level.rawFootage || '',
          status: data.level.status || 'pending',
        })
      }
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchVerifications = async () => {
    try {
      const data = await api.get(`/api/levels/${id}/verifications`)
      setVerifications(data.verifications || [])
    } catch (err) {
      console.warn('Failed to fetch verifications:', err)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const data = {
        ...formData,
        tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
        points: parseInt(formData.points) || 0,
      }
      if (level) {
        await api.put(`/api/levels/${id}`, data)
      } else {
        await api.post('/api/levels', data)
      }
      setEditModal(false)
      fetchLevel()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this level?')) return
    try {
      await api.delete(`/api/levels/${id}`)
      navigate('/list')
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
  }

  const handleStatusChange = async (status) => {
    try {
      await api.patch(`/api/levels/${id}`, { status })
      fetchLevel()
    } catch (err) {
      alert('Failed to update status: ' + err.message)
    }
  }

  if (loading) {
    return (
      <div className="container-main section">
        <div className="grid lg:grid-cols-3 gap-8">
          <Skeleton className="lg:col-span-2 aspect-video rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <div className="flex gap-2"><Skeleton className="h-6 w-20" /><Skeleton className="h-6 w-24" /></div>
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !level) {
    return (
      <div className="container-main section text-center">
        <AlertCircle className="mx-auto w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-dark-100 mb-2">Level Not Found</h2>
        <p className="text-dark-400 mb-6">{error || 'This level does not exist'}</p>
        <Button asChild><Link to="/list">Back to List</Link></Button>
      </div>
    )
  }

  const canEdit = isStaff || (user && (level.submittedBy === user.id || level.creatorId === user.id))
  const verifier = verifications.find(v => v.status === 'verified')
  const pendingVerifications = verifications.filter(v => v.status === 'pending')

  return (
    <div className="min-h-screen">
      <div className="container-main section">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <StatusBadge status={level.status} />
            <DifficultyBadge difficulty={level.difficulty} />
            {level.pack && <Badge variant="info">{level.pack}</Badge>}
            {level.country && <Badge variant="outline">{level.country}</Badge>}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {level.thumbnail && (
              <Card className="p-0 overflow-hidden">
                <img
                  src={level.thumbnail}
                  alt={level.name}
                  className="w-full aspect-video object-cover"
                />
              </Card>
            )}

            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-2xl">{level.name}</CardTitle>
                    <CardDescription>by {level.creator} • ID: {level.id}</CardDescription>
                  </div>
                  {canEdit && (
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setEditModal(true)}>
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                      {isAdmin && (
                        <Button variant="ghost" size="sm" onClick={() => setDeleteModal(true)}>
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {level.description && (
                  <div className="prose prose-dark max-w-none mb-6">
                    <p className="text-dark-300 whitespace-pre-wrap">{level.description}</p>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4 mb-6 text-sm">
                  <div>
                    <span className="text-dark-500">Points:</span>
                    <span className="ml-2 font-medium text-primary-400">{level.points || 0}</span>
                  </div>
                  <div>
                    <span className="text-dark-500">Added:</span>
                    <span className="ml-2">{level.createdAt ? formatDate(level.createdAt) : 'Unknown'}</span>
                  </div>
                  {level.verifier && (
                    <div>
                      <span className="text-dark-500">Verified by:</span>
                      <span className="ml-2 font-medium">{level.verifier}</span>
                    </div>
                  )}
                  {level.verifiedAt && (
                    <div>
                      <span className="text-dark-500">Verified:</span>
                      <span className="ml-2">{formatDate(level.verifiedAt)}</span>
                    </div>
                  )}
                  {level.pack && (
                    <div>
                      <span className="text-dark-500">Pack:</span>
                      <span className="ml-2 font-medium">
                        <Link to={`/pack/${level.pack}`} className="text-primary-400 hover:underline">
                          {level.pack}
                        </Link>
                      </span>
                    </div>
                  )}
                  {level.country && (
                    <div>
                      <span className="text-dark-500">Country:</span>
                      <span className="ml-2 font-medium">
                        <Link to={`/country/${level.country}`} className="text-primary-400 hover:underline">
                          {level.country}
                        </Link>
                      </span>
                    </div>
                  )}
                </div>

                {level.tags?.length && (
                  <div className="mb-6">
                    <span className="text-dark-500 text-sm">Tags:</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {level.tags.map(tag => (
                        <Badge key={tag} variant="outline">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {(level.video || level.verificationLink || level.rawFootage) && (
                  <div className="border-t border-dark-800 pt-6">
                    <h4 className="font-medium text-dark-100 mb-4">Media & Links</h4>
                    <div className="flex flex-wrap gap-3">
                      {level.video && (
                        <Button variant="outline" asChild>
                          <Link to={level.video} target="_blank" rel="noopener noreferrer">
                            <Youtube className="w-4 h-4 mr-2" />
                            Gameplay Video
                          </Link>
                        </Button>
                      )}
                      {level.verificationLink && (
                        <Button variant="outline" asChild>
                          <Link to={level.verificationLink} target="_blank" rel="noopener noreferrer">
                            <Video className="w-4 h-4 mr-2" />
                            Verification Link
                          </Link>
                        </Button>
                      )}
                      {level.rawFootage && (
                        <Button variant="outline" asChild>
                          <Link to={level.rawFootage} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-4 h-4 mr-2" />
                            Raw Footage
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {isStaff && pendingVerifications.length > 0 && (
                  <div className="border-t border-dark-800 pt-6">
                    <h4 className="font-medium text-dark-100 mb-4">Pending Verifications ({pendingVerifications.length})</h4>
                    <div className="space-y-3">
                      {pendingVerifications.map(v => (
                        <Card key={v.id} className="p-4 bg-yellow-500/5 border-yellow-500/20">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <p className="font-medium text-dark-100">{v.verifierName || v.verifier}</p>
                              <p className="text-sm text-dark-400">Submitted {formatRelativeTime(v.createdAt)}</p>
                              {v.notes && <p className="text-sm text-dark-300 mt-1">{v.notes}</p>}
                              <div className="mt-2 flex flex-wrap gap-2">
                                {v.videoLink && (
                                  <Button variant="ghost" size="sm" asChild>
                                    <Link to={v.videoLink} target="_blank" rel="noopener noreferrer">
                                      <Video className="w-3 h-3 mr-1" />
                                      Video
                                    </Link>
                                  </Button>
                                )}
                                {v.rawFootageLink && (
                                  <Button variant="ghost" size="sm" asChild>
                                    <Link to={v.rawFootageLink} target="_blank" rel="noopener noreferrer">
                                      <ExternalLink className="w-3 h-3 mr-1" />
                                      Raw Footage
                                    </Link>
                                  </Button>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" variant="success" onClick={() => handleVerification(v.id, 'verified')}>
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Accept
                              </Button>
                              <Button size="sm" variant="danger" onClick={() => handleVerification(v.id, 'rejected')}>
                                <XCircle className="w-3 h-3 mr-1" />
                                Reject
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Level Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <InfoRow label="Rank" value={level.rank ? `#${level.rank}` : 'Unranked'} />
                <InfoRow label="Status" value={<StatusBadge status={level.status} />} />
                <InfoRow label="Difficulty" value={<DifficultyBadge difficulty={level.difficulty} />} />
                <InfoRow label="Creator" value={level.creator} />
                <InfoRow label="Verifier" value={level.verifier || 'Not verified'} />
                {level.points && <InfoRow label="Points" value={<span className="font-bold text-primary-400">{level.points}</span>} />}
                {level.clan && <InfoRow label="Clan" value={<Link to={`/clan/${level.clan}`} className="text-primary-400 hover:underline">{level.clan}</Link>} />}
              </CardContent>
            </Card>

            {verifications.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Verifications ({verifications.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {verifications.map(v => (
                      <VerificationItem key={v.id} verification={v} />
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {isStaff && (
              <Card className="border-primary-500/30 bg-primary-500/5">
                <CardHeader>
                  <CardTitle>Staff Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex gap-2">
                    <Button size="sm" variant={level.status === 'listed' ? 'secondary' : 'success'} className="flex-1" onClick={() => handleStatusChange('listed')}>
                      List
                    </Button>
                    <Button size="sm" variant={level.status === 'unlisted' ? 'secondary' : 'danger'} className="flex-1" onClick={() => handleStatusChange('unlisted')}>
                      Unlist
                    </Button>
                  </div>
                  <Button variant="outline" className="w-full" onClick={() => setEditModal(true)}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Level
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Level" size="xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Level Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            <Input label="Creator" value={formData.creator} onChange={e => setFormData({...formData, creator: e.target.value})} required />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Select label="Difficulty" value={formData.difficulty} onChange={e => setFormData({...formData, difficulty: e.target.value})} options={['easy', 'medium', 'hard', 'extreme', 'insane', 'impossible'].map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))} />
            <Select label="Status" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} options={[{ value: 'pending', label: 'Pending' }, { value: 'listed', label: 'Listed' }, { value: 'unlisted', label: 'Unlisted' }]} />
          </div>
          <Textarea label="Description" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={4} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Pack" value={formData.pack} onChange={e => setFormData({...formData, pack: e.target.value})} />
            <Input label="Country Code" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value.toUpperCase()})} placeholder="US, GB, DE, etc." />
          </div>
          <Input label="Tags (comma separated)" value={formData.tags} onChange={e => setFormData({...formData, tags: e.target.value})} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Points" type="number" value={formData.points} onChange={e => setFormData({...formData, points: e.target.value})} />
            <Input label="Thumbnail URL" value={formData.thumbnail} onChange={e => setFormData({...formData, thumbnail: e.target.value})} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Gameplay Video URL" value={formData.video} onChange={e => setFormData({...formData, video: e.target.value})} />
            <Input label="Verification Link" value={formData.verificationLink} onChange={e => setFormData({...formData, verificationLink: e.target.value})} />
          </div>
          <Input label="Raw Footage URL" value={formData.rawFootage} onChange={e => setFormData({...formData, rawFootage: e.target.value})} />
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => setEditModal(false)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deleteModal} onClose={() => setDeleteModal(false)} title="Delete Level" size="sm">
        <p className="text-dark-300">Are you sure you want to delete <strong>{level.name}</strong>? This cannot be undone.</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteModal(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-dark-800 last:border-0">
      <span className="text-sm text-dark-500">{label}</span>
      <span className="text-sm text-dark-100 text-right max-w-[70%]">{value}</span>
    </div>
  )
}

function VerificationItem({ verification }) {
  const statusColors = {
    verified: 'text-green-400',
    rejected: 'text-red-400',
    pending: 'text-yellow-400',
    disputed: 'text-orange-400',
  }

  return (
    <div className="p-3 bg-dark-800/50 rounded-lg border border-dark-700">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-dark-100">{verification.verifierName || verification.verifier}</span>
            <Badge variant="default" className={statusColors[verification.status]}>
              {verification.status}
            </Badge>
          </div>
          <p className="text-xs text-dark-500 mt-0.5">{formatRelativeTime(verification.createdAt)}</p>
          {verification.notes && <p className="text-xs text-dark-400 mt-1 line-clamp-1">{verification.notes}</p>}
          <div className="mt-2 flex gap-2">
            {verification.videoLink && (
              <a href={verification.videoLink} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-400 hover:underline flex items-center gap-1">
                <Video className="w-3 h-3" />
                Video
              </a>
            )}
            {verification.rawFootageLink && (
              <a href={verification.rawFootageLink} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-400 hover:underline flex items-center gap-1">
                <ExternalLink className="w-3 h-3" />
                Raw
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

async function handleVerification(verificationId, action) {
  try {
    await api.post(`/api/verifications/${verificationId}/${action}`)
    window.location.reload()
  } catch (err) {
    alert('Failed to ' + action + ': ' + err.message)
  }
}