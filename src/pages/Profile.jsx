import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, User, Trophy, Star, Award, Flag, Users, Settings, Edit, Loader2, BadgeCheck, Calendar, Target, TrendingUp } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Badge, RoleBadge, StatusBadge, DifficultyBadge } from '../components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Input, Textarea } from '../components/ui/Input'
import { LoadingSpinner, Skeleton } from '../components/ui/LoadingSpinner'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { formatDate, formatRelativeTime, getInitials } from '../lib/utils'

export function Profile() {
  const { username: paramUsername } = useParams()
  const { user, isOwner, isAdmin, fetchUser } = useAuth()
  const navigate = useNavigate()
  const isOwnProfile = !paramUsername || (user && paramUsername === user.username)
  const targetUsername = paramUsername || (user?.username)
  const [profile, setProfile] = useState(null)
  const [verifications, setVerifications] = useState([])
  const [levels, setLevels] = useState([])
  const [badges, setBadges] = useState([])
  const [clans, setClans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [editModal, setEditModal] = useState(false)
  const [formData, setFormData] = useState({
    bio: '',
    discord: '',
    youtube: '',
    twitch: '',
    twitter: '',
    country: '',
    favoriteDifficulty: '',
  })

  useEffect(() => {
    if (targetUsername) {
      fetchProfile()
    }
  }, [targetUsername])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      const [profileRes, verRes, levelRes, badgeRes, clanRes] = await Promise.all([
        api.get(`/api/users/${targetUsername}`),
        api.get(`/api/users/${targetUsername}/verifications`),
        api.get(`/api/users/${targetUsername}/levels`),
        api.get(`/api/users/${targetUsername}/badges`),
        api.get(`/api/users/${targetUsername}/clans`),
      ])
      setProfile(profileRes.user)
      setVerifications(verRes.verifications || [])
      setLevels(levelRes.levels || [])
      setBadges(badgeRes.badges || [])
      setClans(clanRes.clans || [])
      if (isOwnProfile && profileRes.user) {
        setFormData({
          bio: profileRes.user.bio || '',
          discord: profileRes.user.discord || '',
          youtube: profileRes.user.youtube || '',
          twitch: profileRes.user.twitch || '',
          twitter: profileRes.user.twitter || '',
          country: profileRes.user.country || '',
          favoriteDifficulty: profileRes.user.favoriteDifficulty || '',
        })
      }
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    try {
      await api.put(`/api/users/${targetUsername}`, formData)
      setEditModal(false)
      fetchProfile()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    }
  }

  if (loading) {
    return (
      <div className="container-main section">
        <Skeleton className="h-48 w-full rounded-xl mb-8" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="p-4"><Skeleton className="h-10 w-20" /><Skeleton className="h-6 w-16" /></Card>
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="container-main section text-center">
        <h2 className="text-2xl font-bold text-dark-100 mb-2">Profile Not Found</h2>
        <p className="text-dark-400 mb-6">{error || 'This user does not exist'}</p>
        <Button asChild><Link to="/list">Back to List</Link></Button>
      </div>
    )
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'verifications', label: 'Verifications', icon: BadgeCheck },
    { id: 'levels', label: 'Levels', icon: Trophy },
    { id: 'badges', label: 'Badges', icon: Award },
    { id: 'clans', label: 'Clans', icon: Users },
  ]

  const stats = {
    verifications: verifications.filter(v => v.status === 'verified').length,
    pendingVerifications: verifications.filter(v => v.status === 'pending').length,
    levelsCreated: levels.length,
    levelsVerified: levels.filter(l => l.verifier === profile.username).length,
    totalPoints: levels.reduce((sum, l) => sum + (l.points || 0), 0),
    badges: badges.length,
  }

  return (
    <div className="min-h-screen">
      <div className="relative h-48 bg-gradient-to-br from-primary-500/20 via-dark-900 to-dark-950">
        {profile.banner && (
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${profile.banner})` }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-transparent to-transparent" />
      </div>

      <div className="container-main -mt-20 relative z-10 pb-12">
        <div className="flex items-end gap-6 mb-8">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div className="relative">
            {profile.avatar ? (
              <img src={profile.avatar} alt={profile.username} className="w-32 h-32 rounded-full border-4 border-dark-900 object-cover" />
            ) : (
              <div className="w-32 h-32 rounded-full border-4 border-dark-900 bg-primary-500/20 flex items-center justify-center text-4xl font-bold text-primary-400">
                {getInitials(profile.username)}
              </div>
            )}
            {profile.verified && (
              <span className="absolute bottom-2 right-2 w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                <BadgeCheck className="w-4 h-4 text-green-50" />
              </span>
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-baseline gap-3 mb-2">
              <h1 className="text-4xl font-bold text-dark-1">{profile.username}</h1>
              <RoleBadge role={profile.role} />
              {isOwnProfile && (
                <Button variant="ghost" size="sm" onClick={() => setEditModal(true)}>
                  <Edit className="w-4 h-4 mr-1" />
                  Edit Profile
                </Button>
              )}
            </div>
            <p className="text-dark-400">Member since {profile.createdAt ? formatDate(profile.createdAt) : 'Unknown'}</p>
            {profile.country && (
              <p className="text-dark-500 mt-1 flex items-center gap-1">
                <Flag className="w-4 h-4" />
                {profile.country}
              </p>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
          <StatCard icon={BadgeCheck} label="Verifications" value={stats.verifications} color="green" />
          <StatCard icon={Trophy} label="Levels Created" value={stats.levelsCreated} color="blue" />
          <StatCard icon={Star} label="Levels Verified" value={stats.levelsVerified} color="yellow" />
          <StatCard icon={TrendingUp} label="Total Points" value={stats.totalPoints} color="primary" />
          <StatCard icon={Award} label="Badges" value={stats.badges} color="purple" />
          <StatCard icon={Users} label="Clans" value={clans.length} color="pink" />
        </div>

        <div className="flex flex-wrap gap-2 mb-6 border-b border-dark-800">
          {tabs.map(tab => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab(tab.id)}
              className="gap-2"
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {(tab.id === 'verifications' && stats.pendingVerifications > 0) && (
                <span className="w-5 h-5 rounded-full bg-red-500 text-xs font-medium text-white flex items-center justify-center">
                  {stats.pendingVerifications}
                </span>
              )}
            </Button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {profile.bio && (
                <Card>
                  <CardHeader>
                    <CardTitle>About</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-dark-300 whitespace-pre-wrap">{profile.bio}</p>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>Links</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  {profile.discord && <Button variant="outline" asChild><Link to={profile.discord} target="_blank" rel="noopener noreferrer"><svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.083.083 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.007-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.645.745 1.255 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.418-4.535-.364-9.03-3.254-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>Discord</Link></Button>}
                  {profile.youtube && <Button variant="outline" asChild><Link to={profile.youtube} target="_blank" rel="noopener noreferrer"><Youtube className="w-4 h-4 mr-2" />YouTube</Link></Button>}
                  {profile.twitch && <Button variant="outline" asChild><Link to={profile.twitch} target="_blank" rel="noopener noreferrer"><svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24"><path d="M21.56 1.947a.9.9 0 0 1 .373.148 7.54 7.54 0 0 1 1.307.431c.386.148.69.35.78.527.178.35-.08.87-.58 1.2a13.24 13.24 0 0 1-2.17.65 11.26 11.26 0 0 1-.917 0 15.4 15.4 0 0 1-.957-.125c-.47-.186-.93-.23-1.48-.23v.476a7.41 7.41 0 0 1-3.094 0v2.309a7.41 7.41 0 0 1 3.094 0v.477c-.565 0-1.02.052-1.49.238a15.28 15.28 0 0 1-.942.117c-.4.105-.87.123-1.35.06-.56-.076-.83-.51-.58-1.176a7.71 7.71 0 0 1 .68-1.13c.254-.118.545-.32.784-.512.357-.283.82-.657 1.315-.439a7.44 7.44 0 0 1 1.282.375.77.77 0 0 1 .292.497c-.024.213-.146.53-.512.664a10.28 10.28 0 0 1-2.017-.13 13.4 13.4 0 0 1-2.6-.655c-.777-.333-1.292-.916-1.248-1.825.05-.91.72-1.64 1.58-1.826a13.2 13.2 0 0 1 2.17-.655c.52 0 .98.044 1.48.237v-.476a7.41 7.41 0 0 1 3.094 0V5.6a7.41 7.41 0 0 1-3.094 0v-.477c.565 0 1.02-.052 1.49-.238a15.28 15.28 0 0 1 .942-.117c.4-.105.87-.123 1.35-.06.56.076.83.51.58 1.176a7.71 7.71 0 0 1-.68 1.13c-.254.118-.545.32-.784.512-.357.283-.82.657-1.315.439a7.44 7.44 0 0 1-1.282-.375.77.77 0 0 1-.292-.497c.024-.213.146-.53.512-.664a10.28 10.28 0 0 1 2.017.13 13.4 13.4 0 0 1 2.6.655c.777.333 1.292.916 1.248 1.825-.05.91-.72 1.64-1.58 1.826a13.2 13.2 0 0 1-2.17.655c-.52 0-.98-.044-1.48-.237v.476a7.41 7.41 0 0 1-3.094 0v-2.309a7.41 7.41 0 0 1 3.094 0v-.477c-.565 0-1.02-.052-1.49-.238a15.28 15.28 0 0 1-.942-.117c-.4-.105-.87-.123-1.35-.06-.56-.076-.83-.51-.58-1.176a7.71 7.71 0 0 1 .68-1.13c.254-.118.545-.32.784-.512.357-.283.82-.657 1.315-.439a7.44 7.44 0 0 1 1.282-.375.77.77 0 0 1 .292-.497c-.024-.213-.146-.53-.512-.664a10.28 10.28 0 0 1-2.017-.13 13.4 13.4 0 0 1-2.6-.655c-.777-.333-1.292-.916-1.248-1.825-.05-.91-.72-1.64-1.58-1.826a13.2 13.2 0 0 1-2.17-.655c-.52 0-.98-.044-1.48-.237v-.476a7.41 7.41 0 0 1-3.094 0v-2.309a7.41 7.41 0 0 1 3.094 0v-.477c.565 0 1.02-.052 1.49-.238a15.28 15.28 0 0 1 .942-.117c.4-.105.87-.123 1.35-.06.56.076.83.51.58 1.176a7.71 7.71 0 0 1-.68 1.13c-.254.118-.545.32-.784.512-.357.283-.82.657-1.315.439a7.44 7.44 0 0 1-1.282-.375.77.77 0 0 1-.292-.497c.024-.213.146-.53.512-.664a10.28 10.28 0 0 1 2.017.13 13.4 13.4 0 0 1 2.6.655c.777.333 1.292.916 1.248 1.825-.05.91-.72 1.64-1.58 1.826a13.2 13.2 0 0 1 2.17.655c.52 0 .98.044 1.48.237v.476a7.41 7.41 0 0 1-3.094 0v2.309a7.41 7.41 0 0 1 3.094 0v.477c-.565 0-1.02.052-1.49.238a15.28 15.28 0 0 1-.942.117c-.4.105-.87.123-1.35.06-.56.076-.83.51-.58 1.176a7.71 7.71 0 0 1 .68 1.13c.254.118.545.32.784.512.357.283.82.657 1.315.439a7.44 7.44 0 0 1-1.282.375.77.77 0 0 1-.292.497c-.024.213-.146.53-.512.664a10.28 10.28 0 0 1-2.017-.13 13.4 13.4 0 0 1-2.6-.655c-.777-.333-1.292-.916-1.248-1.825-.05-.91-.72-1.64-1.58-1.826a13.2 13.2 0 0 1-2.17-.655c-.52 0-.98-.044-1.48-.237v-.476a7.41 7.41 0 0 1-3.094 0v-2.309a7.41 7.41 0 0 1 3.094 0v-.477c.565 0 1.02-.052 1.49-.238a15.28 15.28 0 0 1 .942-.117c.4-.105.87-.123 1.35-.06.56.076.83.51.58 1.176a7.71 7.71 0 0 1-.68 1.13c-.254-.118-.545-.32-.784-.512-.357-.283-.82-.657-1.315-.439a7.44 7.44 0 0 1-1.282-.375.77.77 0 0 1-.292-.497c.024-.213-.146-.53.512-.664a10.28 10.28 0 0 1-2.017-.13 13.4 13.4 0 0 1-2.6-.655c-.777-.333-1.292-.916-1.248-1.825-.05-.91-.72-1.64-1.58-1.826a13.2 13.2 0 0 1-2.17-.655c-.52 0-.98-.044-1.48-.237v-.476a7.41 7.41 0 0 1-3.094 0V1.947z"/></svg>Twitch</Link></Button>}
                  {profile.twitter && <Button variant="outline" asChild><Link to={profile.twitter} target="_blank" rel="noopener noreferrer"><svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 9.24-3.308.875L12 17.027l-4.594 5.238-3.308-.875 8.502-9.24-7.227-8.26h3.308l4.594 5.238z"/></svg>Twitter</Link></Button>}
                  {!profile.discord && !profile.youtube && !profile.twitch && !profile.twitter && (
                    <span className="text-dark-500 text-sm">No links added</span>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Verifications</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {verifications.slice(0, 5).map(v => (
                      <div key={v.id} className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-lg">
                        <Link to={`/level/${v.levelId}`} className="font-medium text-dark-100 hover:text-primary-400 flex-1">
                          {v.levelName || 'Unknown Level'}
                        </Link>
                        <StatusBadge status={v.status} size="sm" />
                        <span className="text-sm text-dark-500">{formatRelativeTime(v.createdAt)}</span>
                      </div>
                    ))}
                    {verifications.length === 0 && (
                      <p className="text-center text-dark-500 py-8">No verifications yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Badges</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {badges.map(badge => (
                      <Badge key={badge.id} variant={badge.variant || 'primary'} className="gap-1">
                        <badge.icon className="w-3 h-3" />
                        {badge.name}
                      </Badge>
                    ))}
                    {badges.length === 0 && (
                      <p className="text-dark-500 text-sm">No badges earned yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Clans</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {clans.map(clan => (
                      <Link key={clan.id} to={`/clan/${clan.id}`} className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-lg hover:bg-dark-800 transition-colors">
                        {clan.logo && <img src={clan.logo} alt={clan.name} className="w-8 h-8 rounded-full object-cover" />}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-dark-100 truncate">{clan.name}</p>
                          <p className="text-sm text-dark-500">[{clan.tag}]</p>
                        </div>
                        <RoleBadge role={clan.role} size="sm" />
                      </Link>
                    ))}
                    {clans.length === 0 && (
                      <p className="text-center text-dark-500 py-8">Not in any clans</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === 'verifications' && (
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead>
                <tr className="border-b border-dark-800">
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Level</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Submitted</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Reviewed</th>
                </tr>
              </thead>
              <tbody>
                {verifications.map(v => (
                  <tr key={v.id} className="border-b border-dark-800/50 hover:bg-dark-800/50">
                    <td className="py-3 px-4">
                      <Link to={`/level/${v.levelId}`} className="font-medium text-dark-100 hover:text-primary-400">
                        {v.levelName || 'Unknown'}
                      </Link>
                    </td>
                    <td className="py-3 px-4"><StatusBadge status={v.status} /></td>
                    <td className="py-3 px-4 text-sm text-dark-400">{formatRelativeTime(v.createdAt)}</td>
                    <td className="py-3 px-4 text-sm text-dark-400">{v.reviewedAt ? formatRelativeTime(v.reviewedAt) : '—'}</td>
                  </tr>
                ))}
                {verifications.length === 0 && (
                  <tr><td colSpan={4} className="py-12 text-center text-dark-500">No verifications</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'levels' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {levels.map(level => (
              <Card key={level.id} className="card-hover p-0 overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-dark-100 truncate">{level.name}</h3>
                    <span className="text-sm font-mono text-dark-500">#{level.rank || '?'}</span>
                  </div>
                  <p className="text-sm text-dark-500 mb-2">by {level.creator}</p>
                  <div className="flex flex-wrap gap-2">
                    <DifficultyBadge difficulty={level.difficulty} size="sm" />
                    <StatusBadge status={level.status} size="sm" />
                    {level.points && <Badge variant="primary" size="sm">{level.points} pts</Badge>}
                  </div>
                  <Button variant="ghost" className="w-full mt-3 justify-start" asChild>
                    <Link to={`/level/${level.id}`}>View Details</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
            {levels.length === 0 && (
              <div className="col-span-full text-center py-12">
                <Trophy className="mx-auto w-16 h-16 text-dark-600 mb-4" />
                <p className="text-dark-500">No levels created yet</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'badges' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {getAllBadges().map(badge => {
              const earned = badges.find(b => b.id === badge.id)
              return (
                <Card key={badge.id} className={cn('text-center p-6 transition-all', earned ? '' : 'opacity-40')}>
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ backgroundColor: earned ? badge.color : 'transparent', border: earned ? 'none' : '2px dashed', borderColor: 'currentColor' }}>
                    {earned ? <badge.icon className="w-8 h-8 text-white" /> : <badge.icon className="w-8 h-8 text-dark-500" />}
                  </div>
                  <h4 className="font-medium text-dark-1">{badge.name}</h4>
                  <p className="text-sm text-dark-500 mt-1">{badge.description}</p>
                  {earned && <Badge variant="success" className="mt-2">Earned</Badge>}
                </Card>
              )
            })}
          </div>
        )}

        {activeTab === 'clans' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {clans.map(clan => (
              <Card key={clan.id} className="card-hover">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-dark-100">{clan.name}</h3>
                      <p className="text-sm text-dark-500">[{clan.tag}]</p>
                    </div>
                    {clan.verified && <Badge variant="success" size="sm">Verified</Badge>}
                  </div>
                  <p className="text-sm text-dark-400 mb-3 line-clamp-2">{clan.description || 'No description'}</p>
                  <div className="flex flex-wrap gap-2 text-sm mb-4">
                    <Badge variant="outline">{clan.members?.length || 0} members</Badge>
                    <Badge variant="info">{clan.points || 0} pts</Badge>
                    <RoleBadge role={clan.role} size="sm" />
                  </div>
                  <Button variant="ghost" className="w-full justify-start" asChild>
                    <Link to={`/clan/${clan.id}`}>View Clan</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
            {clans.length === 0 && (
              <div className="col-span-full text-center py-12">
                <Users className="mx-auto w-16 h-16 text-dark-600 mb-4" />
                <p className="text-dark-500">Not in any clans</p>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Profile" size="lg">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <Textarea label="Bio" value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} rows={4} placeholder="Tell us about yourself..." />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Country Code" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value.toUpperCase()})} placeholder="US" maxLength={2} />
            <Select label="Favorite Difficulty" value={formData.favoriteDifficulty} onChange={e => setFormData({...formData, favoriteDifficulty: e.target.value})} options={['easy', 'medium', 'hard', 'extreme', 'insane', 'impossible'].map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))} />
          </div>
          <Input label="Discord" value={formData.discord} onChange={e => setFormData({...formData, discord: e.target.value})} placeholder="https://discord.gg/..." />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="YouTube" value={formData.youtube} onChange={e => setFormData({...formData, youtube: e.target.value})} placeholder="https://youtube.com/..." />
            <Input label="Twitch" value={formData.twitch} onChange={e => setFormData({...formData, twitch: e.target.value})} placeholder="https://twitch.tv/..." />
          </div>
          <Input label="Twitter/X" value={formData.twitter} onChange={e => setFormData({...formData, twitter: e.target.value})} placeholder="https://twitter.com/..." />
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => setEditModal(false)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    green: 'text-green-400',
    blue: 'text-blue-400',
    yellow: 'text-yellow-400',
    primary: 'text-primary-400',
    purple: 'text-purple-400',
    pink: 'text-pink-400',
  }
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <Icon className={cn('w-8 h-8', colors[color])} />
        <div>
          <p className="text-2xl font-bold text-dark-1">{value}</p>
          <p className="text-sm text-dark-500">{label}</p>
        </div>
      </div>
    </Card>
  )
}

function getAllBadges() {
  return [
    { id: 'first_verification', name: 'First Blood', description: 'Submit your first verification', icon: BadgeCheck, color: 'bg-red-500', variant: 'danger' },
    { id: 'verifier_10', name: 'Verifier', description: 'Complete 10 verifications', icon: BadgeCheck, color: 'bg-blue-500', variant: 'info' },
    { id: 'verifier_50', name: 'Verification Master', description: 'Complete 50 verifications', icon: BadgeCheck, color: 'bg-purple-500', variant: 'primary' },
    { id: 'verifier_100', name: 'Centurion', description: 'Complete 100 verifications', icon: BadgeCheck, color: 'bg-yellow-500', variant: 'warning' },
    { id: 'creator_1', name: 'Level Creator', description: 'Create your first level', icon: Trophy, color: 'bg-green-500', variant: 'success' },
    { id: 'creator_10', name: 'Prolific Creator', description: 'Create 10 levels', icon: Trophy, color: 'bg-blue-500', variant: 'info' },
    { id: 'pack_creator', name: 'Pack Architect', description: 'Create a challenge pack', icon: Award, color: 'bg-purple-500', variant: 'primary' },
    { id: 'clan_founder', name: 'Clan Founder', description: 'Found a clan', icon: Users, color: 'bg-pink-500', variant: 'danger' },
    { id: 'clan_leader', name: 'Clan Leader', description: 'Lead a clan to 10+ members', icon: Users, color: 'bg-pink-500', variant: 'danger' },
    { id: 'country_top1', name: 'National Hero', description: 'Rank #1 in your country', icon: Flag, color: 'bg-yellow-500', variant: 'warning' },
    { id: 'staff', name: 'Staff Member', description: 'Moderator or Admin', icon: BadgeCheck, color: 'bg-red-500', variant: 'danger' },
  ]
}