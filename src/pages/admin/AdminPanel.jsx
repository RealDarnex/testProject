import { Link } from 'react-router-dom'
import { Users, List, Package, Globe, Award, Shield, Settings, BadgePercent, TrendingUp, Loader2, Trophy } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card'
import { Badge, RoleBadge } from '../../components/ui/Badge'
import { LoadingSpinner, Skeleton } from '../../components/ui/LoadingSpinner'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useState, useEffect } from 'react'
import { formatNumber } from '../../lib/utils'

const adminSections = [
  { href: '/admin/submissions', label: 'Submissions', icon: List, desc: 'Review level submissions', color: 'blue' },
  { href: '/admin/verifications', label: 'Verifications', icon: BadgePercent, desc: 'Verify completions', color: 'green' },
  { href: '/admin/levels', label: 'Levels', icon: Trophy, desc: 'Manage listed levels', color: 'yellow' },
  { href: '/admin/users', label: 'Users', icon: Users, desc: 'Manage users & roles', color: 'purple' },
  { href: '/admin/packs', label: 'Packs', icon: Package, desc: 'Manage challenge packs', color: 'pink' },
  { href: '/admin/countries', label: 'Countries', icon: Globe, desc: 'Country leaderboards', color: 'cyan' },
  { href: '/admin/clans', label: 'Clans', icon: Award, desc: 'Manage clans', color: 'orange' },
  { href: '/admin/badges', label: 'Badges', icon: Shield, desc: 'Badge system', color: 'red' },
  { href: '/admin/settings', label: 'Settings', icon: Settings, desc: 'Site configuration', color: 'gray' },
]

const colors = {
  blue: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  green: 'bg-green-500/20 text-green-400 border-green-500/30',
  yellow: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  purple: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  pink: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
  cyan: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  orange: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  red: 'bg-red-500/20 text-red-400 border-red-500/30',
  gray: 'bg-dark-700 text-dark-400 border-dark-600',
}

export function AdminPanel() {
  const { isAdmin, user } = useAuth()
  const [stats, setStats] = useState({})
  const [recentActivity, setRecentActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
    fetchRecentActivity()
  }, [])

  const fetchStats = async () => {
    try {
      const data = await api.get('/admin/stats')
      setStats(data.stats || {})
    } catch (err) {
      console.warn('Failed to fetch admin stats:', err)
    }
  }

  const fetchRecentActivity = async () => {
    try {
      const data = await api.get('/admin/activity')
      setRecentActivity(data.activity || [])
    } catch (err) {
      console.warn('Failed to fetch recent activity:', err)
    }
  }

  if (!isAdmin) {
    return (
      <div className="container-main section text-center">
        <Shield className="mx-auto w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-dark-1 mb-2">Access Denied</h2>
        <p className="text-dark-400 mb-6">You don't have permission to access the admin panel.</p>
        <Button asChild><Link to="/">Go Home</Link></Button>
      </div>
    )
  }

  return (
    <div className="container-main section">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark-1">Admin Panel</h1>
          <p className="text-dark-400 mt-1">Manage the Ship Challenge List</p>
        </div>
        <div className="flex items-center gap-3">
          <RoleBadge role={user?.role || 'admin'} />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Users" value={formatNumber(stats.totalUsers || 0)} icon={Users} color="blue" />
        <StatCard label="Pending Submissions" value={formatNumber(stats.pendingSubmissions || 0)} icon={List} color="yellow" />
        <StatCard label="Pending Verifications" value={formatNumber(stats.pendingVerifications || 0)} icon={BadgePercent} color="green" />
        <StatCard label="Listed Levels" value={formatNumber(stats.listedLevels || 0)} icon={Trophy} color="purple" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {adminSections.map(section => (
                <Button key={section.href} variant="outline" asChild className="h-auto p-4 text-left gap-3">
                  <Link to={section.href}>
                    <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', colors[section.color])}>
                      <section.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-dark-1">{section.label}</p>
                      <p className="text-sm text-dark-500">{section.desc}</p>
                    </div>
                  </Link>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {recentActivity.length === 0 ? (
                <p className="text-center text-dark-500 py-8">No recent activity</p>
              ) : (
                recentActivity.map((activity, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-dark-800/50 rounded-lg">
                    <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 text-xs font-medium">
                      {activity.type?.charAt(0) || '!'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-dark-300">{activity.message}</p>
                      <p className="text-xs text-dark-500">{activity.user} • {activity.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <OverviewCard title="Levels" stats={[
              { label: 'Total', value: stats.totalLevels || 0 },
              { label: 'Listed', value: stats.listedLevels || 0 },
              { label: 'Pending', value: stats.pendingLevels || 0 },
              { label: 'Unlisted', value: stats.unlistedLevels || 0 },
            ]} />
            <OverviewCard title="Users" stats={[
              { label: 'Total', value: stats.totalUsers || 0 },
              { label: 'Admins', value: stats.adminUsers || 0 },
              { label: 'Moderators', value: stats.modUsers || 0 },
              { label: 'Verified', value: stats.verifiedUsers || 0 },
            ]} />
            <OverviewCard title="Packs" stats={[
              { label: 'Total', value: stats.totalPacks || 0 },
              { label: 'Active', value: stats.activePacks || 0 },
            ]} />
            <OverviewCard title="Clans" stats={[
              { label: 'Total', value: stats.totalClans || 0 },
              { label: 'Verified', value: stats.verifiedClans || 0 },
            ]} />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({ label, value, icon: Icon, color }) {
  const colorClasses = {
    blue: 'text-blue-400',
    green: 'text-green-400',
    yellow: 'text-yellow-400',
    purple: 'text-purple-400',
    pink: 'text-pink-400',
    cyan: 'text-cyan-400',
    orange: 'text-orange-400',
    red: 'text-red-400',
  }
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <Icon className={cn('w-8 h-8', colorClasses[color])} />
        <div>
          <p className="text-2xl font-bold text-dark-1">{value}</p>
          <p className="text-sm text-dark-500">{label}</p>
        </div>
      </div>
    </Card>
  )
}

function OverviewCard({ title, stats }) {
  return (
    <div className="p-4 bg-dark-800/50 rounded-xl border border-dark-700">
      <h4 className="font-medium text-dark-400 mb-3">{title}</h4>
      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat, i) => (
          <div key={i} className="text-center">
            <p className="text-2xl font-bold text-dark-1">{stat.value}</p>
            <p className="text-xs text-dark-500">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}