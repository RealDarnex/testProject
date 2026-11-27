import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Trophy, Star, Users, Globe, Award, Loader2, Flag } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { LoadingSpinner, Skeleton } from '../components/ui/LoadingSpinner'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { formatNumber, formatRelativeTime } from '../lib/utils'

const COUNTRIES = {
  US: { name: 'United States', flag: '🇺🇸' },
  GB: { name: 'United Kingdom', flag: '🇬🇧' },
  DE: { name: 'Germany', flag: '🇩🇪' },
  FR: { name: 'France', flag: '🇫🇷' },
  CA: { name: 'Canada', flag: '🇨🇦' },
  AU: { name: 'Australia', flag: '🇦🇺' },
  JP: { name: 'Japan', flag: '🇯🇵' },
  KR: { name: 'South Korea', flag: '🇰🇷' },
  BR: { name: 'Brazil', flag: '🇧🇷' },
  RU: { name: 'Russia', flag: '🇷🇺' },
  CN: { name: 'China', flag: '🇨🇳' },
  IN: { name: 'India', flag: '🇮🇳' },
  NL: { name: 'Netherlands', flag: '🇳🇱' },
  SE: { name: 'Sweden', flag: '🇸🇪' },
  NO: { name: 'Norway', flag: '🇳🇴' },
  DK: { name: 'Denmark', flag: '🇩🇰' },
  FI: { name: 'Finland', flag: '🇫🇮' },
  PL: { name: 'Poland', flag: '🇵🇱' },
  ES: { name: 'Spain', flag: '🇪🇸' },
  IT: { name: 'Italy', flag: '🇮🇹' },
}

export function CountryDetail() {
  const { code } = useParams()
  const countryCode = code.toUpperCase()
  const countryInfo = COUNTRIES[countryCode] || { name: countryCode, flag: '🏳️' }
  const navigate = useNavigate()
  const [stats, setStats] = useState({})
  const [levels, setLevels] = useState([])
  const [players, setPlayers] = useState([])
  const [clans, setClans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    fetchData()
  }, [countryCode])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [statsRes, levelsRes, playersRes, clansRes] = await Promise.all([
        api.get(`/api/countries/${countryCode}/stats`),
        api.get(`/api/levels?country=${countryCode}`),
        api.get(`/api/countries/${countryCode}/players`),
        api.get(`/api/clans?country=${countryCode}`),
      ])
      setStats(statsRes.stats || {})
      setLevels(levelsRes.levels || [])
      setPlayers(playersRes.players || [])
      setClans(clansRes.clans || [])
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container-main section">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="p-4"><Skeleton className="h-10 w-20" /><Skeleton className="h-6 w-16" /></Card>
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="container-main section text-center">
        <h2 className="text-2xl font-bold text-dark-100 mb-2">Country Not Found</h2>
        <p className="text-dark-400 mb-6">{error}</p>
        <Button asChild><Link to="/countries">Back to Countries</Link></Button>
      </div>
    )
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Globe },
    { id: 'levels', label: 'Levels', icon: Trophy },
    { id: 'players', label: 'Players', icon: Users },
    { id: 'clans', label: 'Clans', icon: Award },
  ]

  return (
    <div className="min-h-screen">
      <div className="container-main section">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div className="flex items-center gap-3">
            <span className="text-4xl">{countryInfo.flag}</span>
            <div>
              <h1 className="text-3xl font-bold text-dark-1">{countryInfo.name}</h1>
              <p className="text-dark-400">{countryCode}</p>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Trophy className="w-8 h-8 text-yellow-400" />
              <div>
                <p className="text-2xl font-bold text-dark-1">{formatNumber(stats.verifications || 0)}</p>
                <p className="text-sm text-dark-500">Verifications</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Star className="w-8 h-8 text-primary-400" />
              <div>
                <p className="text-2xl font-bold text-dark-1">{formatNumber(stats.points || 0)}</p>
                <p className="text-sm text-dark-500">Total Points</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Users className="w-8 h-8 text-green-400" />
              <div>
                <p className="text-2xl font-bold text-dark-1">{formatNumber(stats.creators || 0)}</p>
                <p className="text-sm text-dark-500">Creators</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Award className="w-8 h-8 text-purple-400" />
              <div>
                <p className="text-2xl font-bold text-dark-1">{formatNumber(stats.clans || 0)}</p>
                <p className="text-sm text-dark-500">Clans</p>
              </div>
            </div>
          </Card>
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
            </Button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Top Verifiers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {players.slice(0, 10).map((player, i) => (
                      <div key={player.username} className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-lg">
                        <span className="w-8 text-center font-bold text-dark-500">{i + 1}</span>
                        <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 font-medium">
                          {player.username[0].toUpperCase()}
                        </div>
                        <Link to={`/profile/${player.username}`} className="font-medium text-dark-100 hover:text-primary-400">
                          {player.username}
                        </Link>
                        <span className="ml-auto text-sm text-primary-400 font-medium">
                          {player.verifications} verifications
                        </span>
                      </div>
                    ))}
                    {players.length === 0 && (
                      <p className="text-center text-dark-500 py-8">No verifiers yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top Creators</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {getTopCreators(levels).slice(0, 10).map((creator, i) => (
                      <div key={creator.name} className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-lg">
                        <span className="w-8 text-center font-bold text-dark-500">{i + 1}</span>
                        <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 font-medium">
                          {creator.name[0].toUpperCase()}
                        </div>
                        <span className="font-medium text-dark-100">{creator.name}</span>
                        <span className="ml-auto text-sm text-green-400 font-medium">
                          {creator.count} levels
                        </span>
                      </div>
                    ))}
                    {levels.length === 0 && (
                      <p className="text-center text-dark-500 py-8">No creators yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Country Badges</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {getCountryBadges(stats).map(badge => (
                      <Badge key={badge.label} variant={badge.variant} className="gap-1">
                        <badge.icon className="w-3 h-3" />
                        {badge.label}
                      </Badge>
                    ))}
                    {getCountryBadges(stats).length === 0 && (
                      <p className="text-dark-500 text-sm">No badges earned yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Quick Links</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="ghost" className="w-full justify-start" asChild>
                    <Link to={`/list?country=${countryCode}`}>View All Levels</Link>
                  </Button>
                  <Button variant="ghost" className="w-full justify-start" asChild>
                    <Link to={`/clans?country=${countryCode}`}>View All Clans</Link>
                  </Button>
                  <Button variant="ghost" className="w-full justify-start" asChild>
                    <Link to={`/packs?country=${countryCode}`}>View Packs</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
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
                    <Badge variant="outline" size="sm">{level.difficulty}</Badge>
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
                <p className="text-dark-500">No levels from this country yet</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'players' && (
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead>
                <tr className="border-b border-dark-800">
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Rank</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Player</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Verifications</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Points</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Levels Created</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Clan</th>
                </tr>
              </thead>
              <tbody>
                {players.map((player, i) => (
                  <tr key={player.username} className="border-b border-dark-800/50 hover:bg-dark-800/50">
                    <td className="py-3 px-4 text-sm font-medium text-dark-100">#{i + 1}</td>
                    <td className="py-3 px-4">
                      <Link to={`/profile/${player.username}`} className="font-medium text-dark-100 hover:text-primary-400">
                        {player.username}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-sm text-dark-300">{player.verifications || 0}</td>
                    <td className="py-3 px-4 text-sm font-medium text-primary-400">{player.points || 0}</td>
                    <td className="py-3 px-4 text-sm text-dark-300">{player.levelsCreated || 0}</td>
                    <td className="py-3 px-4 text-sm text-dark-400">
                      {player.clan ? (
                        <Link to={`/clan/${player.clan}`} className="text-primary-400 hover:underline">
                          {player.clan}
                        </Link>
                      ) : (
                        <span className="text-dark-600">—</span>
                      )}
                    </td>
                  </tr>
                ))}
                {players.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-dark-500">No players from this country</td>
                  </tr>
                )}
              </tbody>
            </table>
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
                      <p className="text-sm text-dark-500">{clan.tag}</p>
                    </div>
                    {clan.verified && <Badge variant="success" size="sm">Verified</Badge>}
                  </div>
                  <p className="text-sm text-dark-400 mb-3 line-clamp-2">{clan.description || 'No description'}</p>
                  <div className="flex flex-wrap gap-2 text-sm mb-4">
                    <Badge variant="outline">{clan.members?.length || 0} members</Badge>
                    <Badge variant="info">{clan.points || 0} pts</Badge>
                  </div>
                  <Button variant="ghost" className="w-full justify-start" asChild>
                    <Link to={`/clan/${clan.id}`}>View Clan</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
            {clans.length === 0 && (
              <div className="col-span-full text-center py-12">
                <Award className="mx-auto w-16 h-16 text-dark-600 mb-4" />
                <p className="text-dark-500">No clans from this country yet</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function getTopCreators(levels) {
  const creatorCounts = {}
  levels.forEach(l => {
    if (l.creator) {
      creatorCounts[l.creator] = (creatorCounts[l.creator] || 0) + 1
    }
  })
  return Object.entries(creatorCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
}

function getCountryBadges(stats) {
  const badges = []
  if ((stats.verifications || 0) >= 100) badges.push({ label: 'Centurion', variant: 'success', icon: Award })
  else if ((stats.verifications || 0) >= 50) badges.push({ label: 'Half Century', variant: 'info', icon: Award })
  else if ((stats.verifications || 0) >= 10) badges.push({ label: 'Rising Nation', variant: 'primary', icon: Award })
  
  if ((stats.points || 0) >= 10000) badges.push({ label: 'Point Master', variant: 'success', icon: Star })
  else if ((stats.points || 0) >= 5000) badges.push({ label: 'Point Collector', variant: 'info', icon: Star })
  else if ((stats.points || 0) >= 1000) badges.push({ label: 'Point Beginner', variant: 'primary', icon: Star })
  
  if ((stats.clans || 0) >= 10) badges.push({ label: 'Clan Hub', variant: 'success', icon: Users })
  else if ((stats.clans || 0) >= 5) badges.push({ label: 'Clan Center', variant: 'info', icon: Users })
  else if ((stats.clans || 0) >= 1) badges.push({ label: 'Clan Starter', variant: 'primary', icon: Users })
  
  return badges
}