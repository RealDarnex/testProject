import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle, HelpCircle, Video, ExternalLink, FileText, Youtube } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Input, Textarea, Select } from '../components/ui/Input'
import { Badge, DifficultyBadge, StatusBadge } from '../components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export function Verify() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { levelId } = useParams()
  const [level, setLevel] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [formData, setFormData] = useState({
    verifierName: '',
    videoLink: '',
    rawFootageLink: '',
    notes: '',
    levelId: levelId || '',
  })

  useEffect(() => {
    if (levelId) {
      fetchLevel()
      formData.levelId = levelId
    }
  }, [levelId])

  const fetchLevel = async () => {
    try {
      const data = await api.get(`/api/levels/${levelId}`)
      setLevel(data.level)
    } catch (err) {
      console.warn('Failed to fetch level:', err)
    }
  }

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.verifierName || (!formData.videoLink && !formData.rawFootageLink)) return

    setLoading(true)
    setError(null)

    try {
      const data = {
        ...formData,
        verifierId: user.id,
        verifierName: formData.verifierName || user.username,
        status: 'pending',
      }

      await api.post('/api/verifications', data)
      setSuccess(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="container-main section max-w-2xl mx-auto">
        <div className="text-center py-12">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h1 className="text-3xl font-bold text-dark-1 mb-4">Verification Submitted!</h1>
          <p className="text-dark-400 mb-8">
            Your verification for <strong>{level?.name || 'the level'}</strong> has been submitted.
            Staff will review it and update the level status accordingly.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button asChild>
              <Link to={`/level/${levelId}`}>View Level</Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link to="/list">Browse Levels</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container-main section max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
      </div>

      {level && (
        <Card className="mb-6 p-0 overflow-hidden">
          {level.thumbnail && (
            <img src={level.thumbnail} alt={level.name} className="w-full h-48 object-cover" />
          )}
          <CardContent className="p-4">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-xl font-bold text-dark-1">{level.name}</h2>
              <DifficultyBadge difficulty={level.difficulty} />
              <StatusBadge status={level.status} />
            </div>
            <p className="text-dark-400">by {level.creator} • ID: {level.id}</p>
            {level.verifier && (
              <p className="text-sm text-green-400 mt-1">Already verified by {level.verifier}</p>
            )}
          </CardContent>
        </Card>
      )}

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 mt-0.5" />
          <div>
            <p className="font-medium text-red-400">Error</p>
            <p className="text-sm text-dark-400">{error}</p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Submit Verification</CardTitle>
          <CardDescription>Provide proof of your completion. Staff will review and verify.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="Your Name (for display)"
            value={formData.verifierName}
            onChange={e => updateField('verifierName', e.target.value)}
            defaultValue={user.username}
            required
            placeholder="How you want to be credited"
          />

          <Input
            label="Verification Video Link"
            value={formData.videoLink}
            onChange={e => updateField('videoLink', e.target.value)}
            placeholder="YouTube, Twitch, Streamable, etc."
          />

          <Input
            label="Raw Footage Link (optional but recommended)"
            value={formData.rawFootageLink}
            onChange={e => updateField('rawFootageLink', e.target.value)}
            placeholder="Google Drive, Dropbox, etc. (unedited footage)"
          />

          <Textarea
            label="Notes (optional)"
            value={formData.notes}
            onChange={e => updateField('notes', e.target.value)}
            rows={3}
            placeholder="Any additional info: specific sections, strategies, etc."
          />

          <div className="p-4 bg-dark-800/50 rounded-lg border border-dark-700">
            <h4 className="font-medium text-dark-1 mb-2 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-primary-400" />
              Verification Requirements
            </h4>
            <ul className="text-sm text-dark-400 space-y-1">
              <li>• Video must show the full completion from start to finish</li>
              <li>• No cuts, edits, or splices in the verification video</li>
              <li>• Raw footage highly recommended for Extreme+ difficulties</li>
              <li>• Game audio should be audible (no copyright music over gameplay)</li>
              <li>• Staff may request additional proof if needed</li>
            </ul>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button variant="secondary" onClick={() => navigate(-1)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" onClick={handleSubmit} loading={loading}>
              {loading ? 'Submitting...' : 'Submit Verification'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}