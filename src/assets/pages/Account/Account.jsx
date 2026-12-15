
import { Link, useNavigate } from 'react-router-dom'
import { useCustomer } from '../../../context/CustomerContext'
import './Account.css'

function Account() {
  const { customer, authLoading, logout } = useCustomer()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/')
    } catch {
      alert('Could not log out. Please try again.')
    }
  }

  if (authLoading) {
    return <main className="account-page">Loading account...</main>
  }

  const customerName =
    customer?.name ||
    customer?.full_name ||
    customer?.customer_name ||
    'there'

  return (
    <main className="account-page">
      <p className="account-eyebrow">YOUR ACCOUNT</p>
      <h1>My Account</h1>

      <section className="account-welcome">
        <h2>Hello, {customerName}.</h2>
        <p>Manage your account, orders and saved items here.</p>
      </section>

      <div className="account-grid">
        

        <Link to="/orders" className="account-card">
          <h3>My Orders</h3>
          <p>View your purchases and track deliveries.</p>
        </Link>

        <Link to="/wishlist" className="account-card">
          <h3>My Wishlist</h3>
          <p>Revisit the things you've saved.</p>
        </Link>

        <Link to="/cart" className="account-card">
          <h3>Shopping Bag</h3>
          <p>Continue with your saved cart items.</p>
        </Link>
      </div>

      <button className="account-logout" onClick={handleLogout}>
        Sign Out
      </button>
    </main>
  )
}

export default Account
