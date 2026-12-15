
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useCustomer } from '../context/CustomerContext'

function ProtectedRoute() {
  const { customer, authLoading } = useCustomer()
  const location = useLocation()

  if (authLoading) {
    return <div className="auth-loading">Loading your account...</div>
  }

  if (!customer) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

export default ProtectedRoute
