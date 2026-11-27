import { useState, useEffect } from 'react'
import { Search, UserPlus, Shield, MoreVertical, Edit, Trash2, Loader2, Mail, Lock, Unlock, Crown, Award } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Input'
import { Badge, RoleBadge } from '../../components/ui/Badge'
import { Card, CardContent } from '../../components/ui/Card'
import { Modal } from '../../components/ui/Modal'
import { LoadingSpinner, Skeleton } from '../../components/ui/LoadingSpinner'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { formatDate, formatRelativeTime } from '../../lib/utils'

const ROLES = ['user', 'verified', 'moderator', 'admin']

export function AdminUsers() {
  const { isAdmin, user } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [editModal, setEditModal] = useState(false)
  const [deleteModal, setDeleteModal] = useState({ open: false, user: null })
  const [editingUser, setEditingUser] = useState(null)
  const [formData, setFormData] = useState({})

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const data = await api.get('/admin/users')
      setUsers(data.users || [])
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (targetUser) => {
    setEditingUser(targetUser)
    setFormData({
      username: targetUser.username,
      email: targetUser.email || '',
      role: targetUser.role || 'user',
      bio: targetUser.bio || '',
      discord: targetUser.discord || '',
      country: targetUser.country || '',
      verified: targetUser.verified || false,
      banned: targetUser.banned || false,
    })
    setEditModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!editingUser) return
    try {
      await api.put(`/admin/users/${editingUser.id}`, formData)
      setEditModal(false)
      fetchUsers()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    }
  }

  const handleDelete = (targetUser) => {
    if (targetUser.id === user.id) return
    setDeleteModal({ open: true, user: targetUser })
  }

  const confirmDelete = async () => {
    if (!deleteModal.user) return
    try {
      await api.delete(`/admin/users/${deleteModal.user.id}`)
      setUsers(prev => prev.filter(u => u.id !== deleteModal.user.id))
      setDeleteModal({ open: false, user: null })
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
  }

  const handleRoleChange = async (targetUser, newRole) => {
    if (targetUser.id === user.id) return
    try {
      await api.patch(`/admin/users/${targetUser.id}`, { role: newRole })
      fetchUsers()
    } catch (err) {
      alert('Failed to change role: ' + err.message)
    }
  }

  const handleBan = async (targetUser) => {
    if (targetUser.id === user.id) return
    try {
      await api.patch(`/admin/users/${targetUser.id}`, { banned: !targetUser.banned })
      fetchUsers()
    } catch (err) {
      alert('Failed to update ban status: ' + err.message)
    }
  }

  const handleVerify = async (targetUser) => {
    try {
      await api.patch(`/admin/users/${targetUser.id}`, { verified: !targetUser.verified })
      fetchUsers()
    } catch (err) {
      alert('Failed to update verification: ' + err.message)
    }
  }

  const filteredUsers = users
    .filter(u => {
      if (search && !u.username.toLowerCase().includes(search.toLowerCase()) &&
          !u.email?.toLowerCase().includes(search.toLowerCase())) return false
      if (roleFilter && u.role !== roleFilter) return false
      return true
    })
    .sort((a, b) => {
      const aVal = a[sortBy] || ''
      const bVal = b[sortBy] || ''
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1
      return 0
    })

  return (
    <div className="container-main section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark-1">User Management</h1>
          <p className="text-dark-400 mt-1">{filteredUsers.length} users</p>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid sm:grid-cols-4 gap-4">
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search users..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
                aria-label="Search users"
              />
            </div>
            <Select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={[{ value: '', label: 'All Roles' }, ...ROLES.map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) }))]}
              placeholder="Role"
            />
            <Select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); setSortOrder('desc') }}
              options={[
                { value: 'username', label: 'Username' },
                { value: 'role', label: 'Role' },
                { value: 'createdAt', label: 'Date Joined' },
                { value: 'lastLogin', label: 'Last Login' },
              ]}
              placeholder="Sort By"
            />
            <Select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              options={[{ value: 'desc', label: 'Descending' }, { value: 'asc', label: 'Ascending' }]}
              placeholder="Order"
            />
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
          Error loading users: {error}
          <Button variant="ghost" size="sm" className="ml-4" onClick={fetchUsers}>Retry</Button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full" role="table">
          <thead>
            <tr className="border-b border-dark-800">
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">User</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Role</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Status</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Joined</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Last Login</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-dark-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(u => (
              <tr key={u.id} className={cn('border-b border-dark-800/50 hover:bg-dark-800/50', u.banned && 'opacity-50')}>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    {u.avatar ? (
                      <img src={u.avatar} alt={u.username} className="w-8 h-8 rounded-full" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 font-medium">
                        {u.username[0].toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-dark-1">{u.username}</p>
                      <p className="text-xs text-dark-500">{u.email || 'No email'}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <Select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u, e.target.value)}
                    options={ROLES.map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) }))}
                    className="w-32 py-1.5 text-xs"
                    disabled={u.id === user.id}
                  />
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    {u.verified && <Badge variant="success" size="sm"><Award className="w-3 h-3 mr-1" />Verified</Badge>}
                    {u.banned && <Badge variant="danger" size="sm"><Lock className="w-3 h-3 mr-1" />Banned</Badge>}
                    {!u.verified && !u.banned && <Badge variant="outline" size="sm">Active</Badge>}
                  </div>
                </td>
                <td className="py-3 px-4 text-sm text-dark-400">{u.createdAt ? formatDate(u.createdAt) : 'Unknown'}</td>
                <td className="py-3 px-4 text-sm text-dark-400">{u.lastLogin ? formatRelativeTime(u.lastLogin) : 'Never'}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(u)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleVerify(u)}>
                      {u.verified ? <Unlock className="w-4 h-4" /> : <Award className="w-4 h-4" />}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleBan(u)} className={u.banned ? 'text-green-400' : 'text-red-400'}>
                      {u.banned ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    </Button>
                    {(u.id !== user.id) && (
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(u)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-12">
          <p className="text-dark-500">No users found</p>
        </div>
      )}

      <Modal isOpen={editModal} onClose={() => { setEditModal(false); setEditingUser(null); }} title="Edit User" size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Username" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} required disabled />
          <Input label="Email" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
          <Select
            label="Role"
            value={formData.role}
            onChange={(e) => setFormData({...formData, role: e.target.value})}
            options={ROLES.map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) }))}
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={formData.verified} onChange={e => setFormData({...formData, verified: e.target.checked})} className="w-4 h-4 rounded border-dark-600 text-primary-500 focus:ring-primary-500" />
              <span className="text-sm text-dark-300">Verified</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={formData.banned} onChange={e => setFormData({...formData, banned: e.target.checked})} className="w-4 h-4 rounded border-dark-600 text-red-500 focus:ring-red-500" />
              <span className="text-sm text-dark-300">Banned</span>
            </label>
          </div>
          <Input label="Country" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value.toUpperCase()})} placeholder="US" maxLength={2} />
          <Input label="Discord" value={formData.discord} onChange={e => setFormData({...formData, discord: e.target.value})} placeholder="https://discord.gg/..." />
          <Textarea label="Bio" value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} rows={3} />
          <div className="flex justify-end gap-3 pt-4 border-t border-dark-800">
            <Button type="button" variant="secondary" onClick={() => { setEditModal(false); setEditingUser(null); }}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deleteModal.open} onClose={() => setDeleteModal({ open: false, user: null })} title="Delete User" size="sm">
        <p className="text-dark-300">Are you sure you want to delete <strong>{deleteModal.user?.username}</strong>? This cannot be undone.</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteModal({ open: false, user: null })}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}