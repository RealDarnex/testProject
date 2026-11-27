import { Link } from 'react-router-dom'
import { ArrowRight, Trophy, Package, Globe, Users, Shield, Sparkles, ArrowUpRight } from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Card, CardContent } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../context/AuthContext'

const features = [
  {
    icon: Trophy,
    title: 'Challenge List',
    description: 'Curated list of the most difficult ship challenges with rankings, verifications, and detailed information.',
    href: '/list',
  },
  {
    icon: Package,
    title: 'Custom Packs',
    description: 'Browse and create custom challenge packs. Packs are fully editable via YAML configuration.',
    href: '/packs',
  },
  {
    icon: Globe,
    title: 'Country Leaderboards',
    description: 'Track which countries have the best verifiers and creators. National pride on the line.',
    href: '/countries',
  },
  {
    icon: Users,
    title: 'Clan System',
    description: 'Join or create clans. Compete in clan wars, share strategies, and climb the clan leaderboards.',
    href: '/clans',
  },
  {
    icon: Shield,
    title: 'Staff Verification',
    description: 'Moderators review submissions, admins verify completions. Automatic placement on approval.',
    href: '/submit',
  },
  {
    icon: Sparkles,
    title: 'Badges & Rewards',
    description: 'Earn badges for achievements: first verification, pack creator, country top 1, and more.',
    href: '/profile',
  },
]

const stats = [
  { label: 'Levels Listed', value: '0', icon: Trophy },
  { label: 'Verifications', value: '0', icon: Shield },
  { label: 'Countries', value: '0', icon: Globe },
  { label: 'Active Clans', value: '0', icon: Users },
]

export function Home() {
  const { user, isStaff } = useAuth()

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden section pt-20 lg:pt-32">
        <div className="container-main">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="primary" className="mb-6 animate-in stagger-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-500" />
              </span>
              Now in Open Beta
            </Badge>
            <h1 className="mb-6 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight animate-in stagger-2">
              Ship Challenge List
              <br />
              <span className="text-gradient">Extreme Challenges</span>
            </h1>
            <p className="mb-8 text-lg sm:text-xl text-dark-400 max-w-2xl mx-auto animate-in stagger-3">
              The definitive platform for tracking, submitting, and verifying the most extreme ship challenges.
              Built by the community, for the community.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-in stagger-4">
              <Button size="lg" asChild>
                <Link to="/list">
                  View Challenge List
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
              <Button size="lg" variant="secondary" asChild>
                <Link to="/submit">
                  Submit a Level
                </Link>
              </Button>
              {!user && (
                <Button size="lg" variant="outline" asChild>
                  <Link to="/login">
                    Login with Discord
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
        </div>
      </section>

      <section className="section border-y border-dark-800">
        <div className="container-main">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((stat, i) => (
              <Card key={stat.label} className="text-center animate-in stagger-1">
                <CardContent className="py-6">
                  <stat.icon className="mx-auto w-8 h-8 text-primary-400 mb-3" aria-hidden="true" />
                  <div className="text-3xl font-bold text-dark-100">{stat.value}</div>
                  <div className="text-sm text-dark-500">{stat.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-main">
          <div className="text-center mb-12 animate-in">
            <h2 className="text-3xl font-bold text-dark-100 mb-3">Features</h2>
            <p className="text-dark-400 max-w-2xl mx-auto">Everything you need to manage and track extreme ship challenges</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <Card key={feature.title} className="card-hover group animate-in stagger-1">
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <feature.icon className="w-6 h-6 text-primary-400" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-semibold text-dark-100 mb-2">{feature.title}</h3>
                  <p className="text-dark-400 mb-4">{feature.description}</p>
                  <Button variant="ghost" asChild className="w-full justify-start">
                    <Link to={feature.href}>
                      Learn more
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {isStaff && (
        <section className="section bg-primary-500/5 border-y border-dark-800">
          <div className="container-main text-center">
            <h2 className="text-2xl font-bold text-dark-100 mb-3">Staff Dashboard</h2>
            <p className="text-dark-400 mb-6 max-w-xl mx-auto">Quick access to moderation tools and administration</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild><Link to="/admin/submissions">Review Submissions</Link></Button>
              <Button asChild variant="secondary"><Link to="/admin/verifications">Verify Completions</Link></Button>
              <Button asChild variant="outline"><Link to="/admin/dashboard">Full Dashboard</Link></Button>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container-main text-center">
          <h2 className="text-2xl font-bold text-dark-100 mb-3">Ready to climb the ranks?</h2>
          <p className="text-dark-400 mb-6 max-w-xl mx-auto">Join the community of elite verifiers and creators. Submit your first challenge today.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link to="/login">Get Started</Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/list">Browse Levels</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}