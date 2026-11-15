import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../store/auth'
import { Spinner } from './ui'

export default function ProtectedRoute({ role, children }) {
  const { token, user, ready } = useAuth()
  const loc = useLocation()
  if (!ready) return <div className="p-8"><Spinner /></div>
  if (!token || !user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  if (role && user.role !== role) return <Navigate to={`/${user.role}`} replace />
  return children
}
