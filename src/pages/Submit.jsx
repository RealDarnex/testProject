import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle, HelpCircle, FileText, Youtube, Video, ExternalLink } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Input, Textarea, Select } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

const DIFFICULTIES = ['easy', 'medium', 'hard', 'extreme', 'insane', 'impossible']
const POINTS_BY_DIFFICULTY = { easy: 10, medium: 25, hard: 50, extreme: 100, insane: 200, impossible: 500 }

export function Submit() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [submissionId, setSubmissionId] = useState(null)

  const [formData, setFormData] = useState({
    // Step 1: Basic Info
    name: '',
    creator: '',
    difficulty: 'medium',
    description: '',
    // Step 2: Links & Media
    thumbnail: '',
    video: '',
    verificationLink: '',
    rawFootage: '',
    // Step 3: Classification
    pack: '',
    country: '',
    tags: '',
    points: '',
    // Step 4: Rules
    rulesAccepted: false,
  })

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (field === 'difficulty' && !formData.points) {
      setFormData(prev => ({ ...prev, points: POINTS_BY_DIFFICULTY[value] || 50 }))
    }
  }

  const validateStep = (stepNum) => {
    switch (stepNum) {
      case 1:
        return formData.name && formData.creator && formData.difficulty
      case 2:
        return formData.video || formData.verificationLink || formData.rawFootage
      case 3:
        return true
      case 4:
        return formData.rulesAccepted
      default:
        return true
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateStep(step)) return

    setLoading(true)
    setError(null)

    try {
      const data = {
        ...formData,
        tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
        points: parseInt(formData.points) || POINTS_BY_DIFFICULTY[formData.difficulty] || 50,
        submittedBy: user.id,
        submittedByName: user.username,
        status: 'pending',
      }

      const res = await api.post('/api/submissions', data)
      setSubmissionId(res.submission?.id)
      setSuccess(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const goToStep = (newStep) => {
    if (newStep > step && !validateStep(step)) return
    setStep(newStep)
  }

  const nextStep = () => {
    if (validateStep(step)) {
      setStep(step + 1)
    }
  }

  const prevStep = () => {
    setStep(step - 1)
  }

  if (success) {
    return (
      <div className="container-main section max-w-2xl mx-auto">
        <div className="text-center py-12">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h1 className="text-3xl font-bold text-dark-1 mb-4">Submission Sent!</h1>
          <p className="text-dark-400 mb-8">
            Your level <strong>{formData.name}</strong> has been submitted for review.
            Staff will review it and get back to you soon.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button asChild>
              <Link to={`/submissions/${submissionId}`}>View Submission</Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link to="/list">Browse Levels</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const steps = [
    { num: 1, title: 'Basic Info', desc: 'Level name, creator, difficulty' },
    { num: 2, title: 'Media & Links', desc: 'Video, verification, footage' },
    { num: 3, title: 'Classification', desc: 'Pack, country, tags, points' },
    { num: 4, title: 'Rules & Submit', desc: 'Accept rules and submit' },
  ]

  return (
    <div className="container-main section max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
      </div>

      <div className="mb-8">
        <div className="flex items-center justify-between">
          {steps.map((s, i) => (
            <div key={s.num} className="flex flex-col items-center flex-1 relative">
              <div className={cn(
                'w-10 h-10 rounded-full flex items-center justify-center font-medium text-sm transition-all',
                i < step - 1 ? 'bg-green-500 text-white' :
                i === step - 1 ? 'bg-primary-500 text-white ring-4 ring-primary-500/20' :
                'bg-dark-800 text-dark-500'
              )}>
                {i < step - 1 ? <CheckCircle className="w-5 h-5" /> : s.num}
              </div>
              <div className="mt-2 text-center">
                <p className={cn('font-medium', i <= step - 1 ? 'text-dark-1' : 'text-dark-500')}>{s.title}</p>
                <p className="text-xs text-dark-500">{s.desc}</p>
              </div>
              {i < steps.length - 1 && (
                <div className={cn(
                  'absolute top-5 left-1/2 w-full h-1 -translate-x-1/2',
                  i < step - 1 ? 'bg-green-500' : 'bg-dark-800'
                )} />
              )}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 mt-0.5" />
          <div>
            <p className="font-medium text-red-400">Error</p>
            <p className="text-sm text-dark-400">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Basic Info */}
        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>Enter the basic details about the level</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Level Name"
                value={formData.name}
                onChange={e => updateField('name', e.target.value)}
                required
                placeholder="e.g., The Ultimate Challenge"
              />
              <Input
                label="Creator"
                value={formData.creator}
                onChange={e => updateField('creator', e.target.value)}
                required
                placeholder="Level creator's name"
              />
              <Select
                label="Difficulty"
                value={formData.difficulty}
                onChange={e => updateField('difficulty', e.target.value)}
                options={DIFFICULTIES.map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))}
                required
              />
              <Textarea
                label="Description"
                value={formData.description}
                onChange={e => updateField('description', e.target.value)}
                rows={4}
                placeholder="Describe the level, its history, notable features..."
              />
            </CardContent>
          </Card>
        )}

        {/* Step 2: Media & Links */}
        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Media & Verification Links</CardTitle>
              <CardDescription>Provide links to gameplay, verification, and raw footage (YouTube, Twitch, Google Drive, etc.)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Thumbnail URL"
                value={formData.thumbnail}
                onChange={e => updateField('thumbnail', e.target.value)}
                placeholder="https://... (optional)"
              />
              <Input
                label="Gameplay Video URL"
                value={formData.video}
                onChange={e => updateField('video', e.target.value)}
                placeholder="YouTube, Twitch, etc."
              />
              <Input
                label="Verification Link"
                value={formData.verificationLink}
                onChange={e => updateField('verificationLink', e.target.value)}
                placeholder="Link to verification video/proof"
              />
              <Input
                label="Raw Footage Link"
                value={formData.rawFootage}
                onChange={e => updateField('rawFootage', e.target.value)}
                placeholder="Unedited raw footage (Google Drive, etc.)"
              />
              <div className="p-4 bg-dark-800/50 rounded-lg border border-dark-700">
                <p className="text-sm text-dark-400">
                  <strong>Note:</strong> At least one of Gameplay Video, Verification Link, or Raw Footage is required.
                  All links must be publicly accessible.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Classification */}
        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Classification</CardTitle>
              <CardDescription>Organize your level with packs, countries, and tags</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Pack"
                  value={formData.pack}
                  onChange={e => updateField('pack', e.target.value)}
                  placeholder="Pack ID (optional)"
                />
                <Input
                  label="Country Code"
                  value={formData.country}
                  onChange={e => updateField('country', e.target.value.toUpperCase())}
                  placeholder="US, GB, DE, etc."
                  maxLength={2}
                />
              </div>
              <Input
                label="Tags (comma separated)"
                value={formData.tags}
                onChange={e => updateField('tags', e.target.value)}
                placeholder="e.g., extreme, timing, nerf, buff"
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Points"
                  type="number"
                  value={formData.points}
                  onChange={e => updateField('points', e.target.value)}
                  min={1}
                  max={10000}
                />
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => updateField('points', POINTS_BY_DIFFICULTY[formData.difficulty])}
                  >
                    Auto-calculate from difficulty
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Rules & Submit */}
        {step === 4 && (
          <>
            <Card className="border-yellow-500/30 bg-yellow-500/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-400" />
                  Submission Rules
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-sm text-dark-300">
                  <li className="flex items-start gap-2"><CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" /> Level must be a ship challenge (Geometry Dash style)</li>
                  <li className="flex items-start gap-2"><CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" /> Verification must be legitimate and unedited (or clearly marked)</li>
                  <li className="flex items-start gap-2"><CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" /> Raw footage must be provided for extreme/insane/impossible difficulties</li>
                  <li className="flex items-start gap-2"><CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" /> No hacked, copied, or stolen levels</li>
                  <li className="flex items-start gap-2"><CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" /> Creator must be credited correctly</li>
                  <li className="flex items-start gap-2"><CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" /> Staff reserves the right to reject or request changes</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Final Confirmation</CardTitle>
                <CardDescription>Review your submission before sending</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4 text-sm">
                  <div><span className="text-dark-500">Name:</span> <span className="ml-2 font-medium">{formData.name}</span></div>
                  <div><span className="text-dark-500">Creator:</span> <span className="ml-2 font-medium">{formData.creator}</span></div>
                  <div><span className="text-dark-500">Difficulty:</span> <span className="ml-2 font-medium"><Badge variant="primary">{formData.difficulty}</Badge></span></div>
                  <div><span className="text-dark-500">Points:</span> <span className="ml-2 font-medium text-primary-400">{formData.points || POINTS_BY_DIFFICULTY[formData.difficulty]}</span></div>
                  <div><span className="text-dark-500">Pack:</span> <span className="ml-2 font-medium">{formData.pack || 'None'}</span></div>
                  <div><span className="text-dark-500">Country:</span> <span className="ml-2 font-medium">{formData.country || 'None'}</span></div>
                  <div className="sm:col-span-2"><span className="text-dark-500">Tags:</span> <span className="ml-2 font-medium">{formData.tags || 'None'}</span></div>
                  <div className="sm:col-span-2"><span className="text-dark-500">Video:</span> <span className="ml-2 font-medium text-primary-400">{formData.video ? 'Provided' : 'None'}</span></div>
                  <div className="sm:col-span-2"><span className="text-dark-500">Verification:</span> <span className="ml-2 font-medium text-primary-400">{formData.verificationLink ? 'Provided' : 'None'}</span></div>
                  <div className="sm:col-span-2"><span className="text-dark-500">Raw Footage:</span> <span className="ml-2 font-medium text-primary-400">{formData.rawFootage ? 'Provided' : 'None'}</span></div>
                </div>

                <label className="flex items-start gap-3 p-4 bg-dark-800/50 rounded-lg border border-dark-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.rulesAccepted}
                    onChange={e => updateField('rulesAccepted', e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-dark-600 text-primary-500 focus:ring-primary-500"
                    required
                  />
                  <div className="text-sm text-dark-300">
                    <p className="font-medium">I have read and accept the <span className="text-primary-400">Submission Rules</span> above</p>
                    <p className="text-dark-500 mt-1">I confirm this submission is legitimate and all information is accurate.</p>
                  </div>
                </label>

                <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
                  <Button type="button" variant="secondary" onClick={prevStep} disabled={loading}>
                    Previous
                  </Button>
                  <Button type="submit" loading={loading}>
                    {loading ? 'Submitting...' : 'Submit for Review'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        <div className="flex justify-between">
          <Button type="button" variant="secondary" onClick={prevStep} disabled={step === 1 || loading}>
            Previous
          </Button>
          <Button type="button" onClick={nextStep} disabled={step === 4 || loading} className="ml-auto">
            {step === 4 ? 'Submit' : 'Next'}
          </Button>
        </div>
      </form>
    </div>
  )
}