import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { List } from './pages/List'
import { LevelDetail } from './pages/LevelDetail'
import { Packs } from './pages/Packs'
import { PackDetail } from './pages/PackDetail'
import { Countries } from './pages/Countries'
import { CountryDetail } from './pages/CountryDetail'
import { Clans } from './pages/Clans'
import { ClanDetail } from './pages/ClanDetail'
import { Submit } from './pages/Submit'
import { Verify } from './pages/Verify'
import { Profile } from './pages/Profile'
import { AdminPanel } from './pages/admin/AdminPanel'
import { AdminUsers } from './pages/admin/AdminUsers'
import { AdminLevels } from './pages/admin/AdminLevels'
import { AdminSubmissions } from './pages/admin/AdminSubmissions'
import { AdminVerifications } from './pages/admin/AdminVerifications'
import { AdminPacks } from './pages/admin/AdminPacks'
import { AdminCountries } from './pages/admin/AdminCountries'
import { AdminClans } from './pages/admin/AdminClans'
import { AdminBadges } from './pages/admin/AdminBadges'
import { AdminSettings } from './pages/admin/AdminSettings'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { NotFound } from './pages/NotFound'
import { LoadingSpinner } from './components/ui/LoadingSpinner'

function PrivateRoute({ children, requiredRole }) {
  const { user, loading, isAdmin, isModerator, isStaff } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole === 'admin' && !isAdmin) {
    return <Navigate to="/" replace />
  }

  if (requiredRole === 'moderator' && !isStaff) {
    return <Navigate to="/" replace />
  }

  return children
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="list" element={<List />} />
        <Route path="level/:id" element={<LevelDetail />} />
        <Route path="packs" element={<Packs />} />
        <Route path="pack/:id" element={<PackDetail />} />
        <Route path="countries" element={<Countries />} />
        <Route path="country/:code" element={<CountryDetail />} />
        <Route path="clans" element={<Clans />} />
        <Route path="clan/:id" element={<ClanDetail />} />
        <Route path="submit" element={<PrivateRoute><Submit /></PrivateRoute>} />
        <Route path="verify" element={<PrivateRoute><Verify /></PrivateRoute>} />
        <Route path="profile/:username?" element={<Profile />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="admin" element={<PrivateRoute requiredRole="admin"><AdminPanel /></PrivateRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminPanel />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="levels" element={<AdminLevels />} />
          <Route path="submissions" element={<AdminSubmissions />} />
          <Route path="verifications" element={<AdminVerifications />} />
          <Route path="packs" element={<AdminPacks />} />
          <Route path="countries" element={<AdminCountries />} />
          <Route path="clans" element={<AdminClans />} />
          <Route path="badges" element={<AdminBadges />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App