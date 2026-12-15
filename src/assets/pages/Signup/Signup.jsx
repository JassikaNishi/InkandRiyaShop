
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import './Signup.css'
import { useCustomer } from '../../../context/CustomerContext'

function Signup() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()
  const { checkSession } = useCustomer()
const location = useLocation()
const redirectTo = location.state?.from?.pathname || '/account'
  const updateField = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/customer/auth/register',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            full_name: form.name,
            email: form.email,
            password: form.password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Account creation failed.')
      }

      await checkSession()
navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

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

      if (!response.ok) {
        throw new Error(data.message || 'Google sign-up failed.')
      }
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
        <p className="auth-eyebrow">A LITTLE SPACE OF YOUR OWN</p>

        <h1>Create an account.</h1>

        <p className="auth-description">
          Save your favourites and keep your orders close.
        </p>

        <form onSubmit={handleSignup}>
          <label>Full Name</label>
          <input
            name="name"
            value={form.name}
            onChange={updateField}
            placeholder="Your name"
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={updateField}
            placeholder="Your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={updateField}
            placeholder="Create a password"
            minLength={12}
            required
          />

          <label>Confirm Password</label>
          <input
            type="password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={updateField}
            placeholder="Confirm your password"
            minLength={12}
            required
          />

          {error && <p role="alert">{error}</p>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="google-login-section">
          <p>OR</p>

          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() =>
              setError('Google sign-up was unsuccessful. Please try again.')
            }
            text="signup_with"
            shape="rectangular"
            width="100%"
          />
        </div>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </main>
  )
}

export default Signup
