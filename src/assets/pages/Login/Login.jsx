
import { useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import './Login.css'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useCustomer } from '../../../context/CustomerContext'


function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { checkSession } = useCustomer()
  const navigate = useNavigate()

  const location = useLocation()
const redirectTo = location.state?.from?.pathname || '/account'

  // Regular email/password login
  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/customer/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, password }),
        }
      )

      const data = await response.json()

      if (!response.ok) throw new Error(data.message || 'Login failed')
        

      await checkSession()
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Google login
  const handleGoogleSuccess = async (credentialResponse) => {
    setError('')
    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/customer/auth/google',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            credential: credentialResponse.credential,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) throw new Error(data.message || 'Google login failed')

      await checkSession()
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-container">
        <p className="auth-eyebrow">WELCOME BACK</p>
        <h1>Good to see you again.</h1>
        <p className="auth-description">
          Sign in to revisit your little collection of stories.
        </p>

        <form onSubmit={handleLogin}>
          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          <div className="auth-forgot">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>

          {error && <p role="alert">{error}</p>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="google-login-section">
          <p>OR</p>

          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Google sign-in was unsuccessful. Please try again.')}
            text="continue_with"
            shape="rectangular"
            width="100%"
          />
        </div>

        <p className="auth-switch">
          New to inkandriya? <Link to="/signup">Create an account</Link>
        </p>
      </div>
    </main>
  )
}

export default Login
